import { PHASES } from '../../domain/time';
import { dark, light, type Palette } from '../theme';

/** WCAG 2.x relative luminance and contrast ratio. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe.each([
  ['light', light],
  ['dark', dark],
] as [string, Palette][])('%s palette (WCAG 2.1 AA)', (_name, p) => {
  const grounds = { bg: p.bg, surface: p.surface };

  it.each(Object.entries(grounds))('text on %s is at least 4.5:1', (_g, ground) => {
    for (const fg of [p.ink, p.muted, p.good, p.bad, ...PHASES.map((ph) => p.phaseText[ph])]) {
      expect([fg, contrast(fg, ground)]).toEqual([fg, expect.any(Number)]);
      expect(contrast(fg, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('button text on every phase colour is at least 4.5:1', () => {
    for (const ph of PHASES) expect(contrast(p.on, p.phase[ph])).toBeGreaterThanOrEqual(4.5);
  });

  it('input borders and accents (switches, sliders, selected segments) are at least 3:1', () => {
    for (const ground of Object.values(grounds)) {
      expect(contrast(p.inputLine, ground)).toBeGreaterThanOrEqual(3);
      for (const ph of PHASES) expect(contrast(p.phase[ph], ground)).toBeGreaterThanOrEqual(3);
    }
  });
});
