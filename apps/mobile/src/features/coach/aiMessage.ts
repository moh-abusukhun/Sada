import { ar } from '../../copy/ar';
import { CoachError } from '../../providers/coach';

/** PROTOTYPE `aiErr`: what to tell you when the coach could not answer. */
export function aiMessage(e: unknown): string {
  const code = e instanceof CoachError ? e.code : 'upstream';
  return ar.coach.errors[code] ?? ar.coach.errors.upstream;
}
