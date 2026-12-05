import type { Phase } from '../domain/time';

/**
 * Colour tokens from the prototype's CSS variables (DESIGN.md §4). Surfaces are
 * shared; only the phase accent changes.
 */
export interface Palette {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  /**
   * Input borders: 3:1 non-text contrast on bg and surface (WCAG 1.4.11), checked by
   * ui/__tests__/contrast.test.ts. Phase 7 darkened the earlier guesses (1.9–2.8:1).
   */
  inputLine: string;
  on: string;
  good: string;
  bad: string;
  phase: Record<Phase, string>;
  /**
   * Accent for small text. Light amber #A85D0C is 4.35:1 on bg, under AA, so
   * small amber text uses #9A5A12 (DESIGN.md §4, issue 1). The others pass as is.
   */
  phaseText: Record<Phase, string>;
}

export const light: Palette = {
  bg: '#EDF1EE',
  surface: '#FAFCFA',
  ink: '#13313A',
  muted: '#557078',
  line: '#D0DBD6',
  inputLine: '#758C85',
  on: '#FFFFFF',
  good: '#2C7A4B',
  bad: '#A8432A',
  phase: { morning: '#A85D0C', day: '#1F6F6B', evening: '#2B4A63' },
  phaseText: { morning: '#9A5A12', day: '#1F6F6B', evening: '#2B4A63' },
};

export const dark: Palette = {
  bg: '#0C191E',
  surface: '#13262D',
  ink: '#E3ECE8',
  muted: '#8FA6AA',
  line: '#234049',
  inputLine: '#4E7684',
  on: '#1B1203',
  good: '#6CC08B',
  bad: '#E58B6E',
  phase: { morning: '#EBA94A', day: '#63BDB4', evening: '#8FB0D6' },
  phaseText: { morning: '#EBA94A', day: '#63BDB4', evening: '#8FB0D6' },
};

/** Font family names as registered by `useFonts` in the root layout. */
export const fonts = {
  display: 'ReemKufi_700Bold',
  displayMedium: 'ReemKufi_500Medium',
  body: 'IBMPlexSansArabic_400Regular',
  bodyMedium: 'IBMPlexSansArabic_500Medium',
  bodySemiBold: 'IBMPlexSansArabic_600SemiBold',
} as const;

export const radius = { card: 8, control: 6, chip: 99 } as const;
export const space = { cardPadding: 16, cardGap: 14, page: 16 } as const;
export const maxContentWidth = 600;
/** Minimum touch target (pt); visuals may be smaller with hit slop. */
export const minTouch = 44;

export const type = {
  wordmark: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40 },
  pageTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32 },
  hello: { fontFamily: fonts.displayMedium, fontSize: 20, lineHeight: 28 },
  cardTitle: { fontFamily: fonts.display, fontSize: 19, lineHeight: 26 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 28 },
  why: { fontFamily: fonts.body, fontSize: 14, lineHeight: 23 },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
} as const;
