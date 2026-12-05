import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import type { Phase } from '../domain/time';
import { useTheme } from '../ui/ThemeContext';

/** Makes `phase` the active accent while the calling screen is focused. */
export function useAccentPhase(phase: Phase) {
  const { setPhase } = useTheme();
  useFocusEffect(
    useCallback(() => {
      setPhase(phase);
    }, [phase, setPhase]),
  );
}
