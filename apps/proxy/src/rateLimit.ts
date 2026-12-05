/**
 * Sliding-window rate limits (ARCHITECTURE §8). The counting is a pure
 * function; a Durable Object keeps the timestamps per device (or per IP for
 * sign-up attempts), so limits hold across Worker instances.
 */

export interface Limit {
  windowMs: number;
  max: number;
}

/** ⚠️ Guess: generous for one person, tight enough to cap a leaked token's cost. */
export const LIMITS = {
  ai: [
    { windowMs: 60_000, max: 10 },
    { windowMs: 86_400_000, max: 150 },
  ],
  device: [{ windowMs: 3_600_000, max: 10 }],
  // Voice: a session is up to ~10 lines; the cache means each line is synthesised once.
  speak: [
    { windowMs: 60_000, max: 30 },
    { windowMs: 86_400_000, max: 200 },
  ],
  clone: [{ windowMs: 86_400_000, max: 5 }],
} satisfies Record<string, Limit[]>;
export type LimitKind = keyof typeof LIMITS;

export function slidingWindow(hits: number[], now: number, limits: Limit[]): { allowed: boolean; hits: number[] } {
  const longest = Math.max(...limits.map((l) => l.windowMs));
  const recent = hits.filter((t) => now - t < longest);
  const allowed = limits.every((l) => recent.filter((t) => now - t < l.windowMs).length < l.max);
  return { allowed, hits: allowed ? [...recent, now] : recent };
}

export interface RateLimiter {
  /** Records a hit and returns false if over the limit. */
  hit(kind: LimitKind, key: string): Promise<boolean>;
}

/** Durable Object: one instance per (kind, key). */
export class RateLimiterObject {
  constructor(private state: DurableObjectState) {}

  async fetch(req: Request): Promise<Response> {
    const kind = new URL(req.url).searchParams.get('kind') as LimitKind | null;
    if (!kind || !(kind in LIMITS)) return new Response('bad kind', { status: 400 });
    const hits = ((await this.state.storage.get<number[]>('hits')) ?? []) as number[];
    const r = slidingWindow(hits, Date.now(), LIMITS[kind]);
    await this.state.storage.put('hits', r.hits);
    return Response.json({ allowed: r.allowed });
  }
}

export function durableLimiter(ns: DurableObjectNamespace): RateLimiter {
  return {
    async hit(kind, key) {
      const stub = ns.get(ns.idFromName(`${kind}:${key}`));
      const res = await stub.fetch(`https://limiter/?kind=${kind}`);
      const body = (await res.json()) as { allowed: boolean };
      return body.allowed;
    },
  };
}

/** In-memory limiter for tests and `wrangler dev`. */
export function memoryLimiter(): RateLimiter {
  const store = new Map<string, number[]>();
  return {
    async hit(kind, key) {
      const k = `${kind}:${key}`;
      const r = slidingWindow(store.get(k) ?? [], Date.now(), LIMITS[kind]);
      store.set(k, r.hits);
      return r.allowed;
    },
  };
}
