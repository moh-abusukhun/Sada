import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { Phase } from '../domain/time';
import { dark, light, type Palette } from './theme';

interface ThemeValue {
  colors: Palette;
  scheme: 'light' | 'dark';
  /** The phase whose accent is shown right now. */
  phase: Phase;
  accent: string;
  accentText: string;
  setPhase: (p: Phase) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

/**
 * Light/dark follows the system. The active accent is set by the focused
 * screen: Today uses its segment, the other tabs use the clock phase
 * (DESIGN.md §4, "Which accent is active").
 */
export function ThemeProvider({ initialPhase, children }: { initialPhase: Phase; children: ReactNode }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [phase, setPhase] = useState<Phase>(initialPhase);
  const value = useMemo<ThemeValue>(() => {
    const colors = scheme === 'dark' ? dark : light;
    return { colors, scheme, phase, accent: colors.phase[phase], accentText: colors.phaseText[phase], setPhase };
  }, [scheme, phase]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}
