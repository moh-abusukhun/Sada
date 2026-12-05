/** Device tokens: `<random id>.<HMAC-SHA256(id)>`, base64url. Nothing is stored server-side. */

const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array | null {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

export async function issueToken(secret: string): Promise<string> {
  const id = b64url(crypto.getRandomValues(new Uint8Array(16)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(id));
  return `${id}.${b64url(sig)}`;
}

/** Returns the device id if the token is genuine (constant-time check), else null. */
export async function verifyToken(token: string | undefined, secret: string): Promise<string | null> {
  if (!token) return null;
  const [id, sig, extra] = token.split('.');
  if (!id || !sig || extra !== undefined || id.length > 64) return null;
  const sigBytes = fromB64url(sig);
  if (!sigBytes) return null;
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), sigBytes, enc.encode(id));
  return ok ? id : null;
}

/** Compares the invite code without leaking its length or content through timing. */
export async function inviteMatches(given: string, expected: string, secret: string): Promise<boolean> {
  if (!expected) return false;
  const key = await hmacKey(secret);
  const a = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(given)));
  const b = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(expected)));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Short, non-reversible id for logs. */
export async function hashForLog(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return b64url(d).slice(0, 10);
}
