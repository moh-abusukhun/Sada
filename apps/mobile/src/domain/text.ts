/** Words split on whitespace, as the prototype counts them (F-10). */
export function wordCount(text: string | null | undefined): number {
  return (text ?? '').trim().split(/\s+/).filter(Boolean).length;
}

export const isBlank = (s: string | null | undefined) => !(s ?? '').trim();
