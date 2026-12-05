import { I18nManager } from 'react-native';

/**
 * The physical side that starts a line of Arabic text. React Native swaps
 * 'left' and 'right' when the native RTL flag is on, so the value to pass for
 * "right" depends on whether Expo Go has applied the flag yet.
 */
export function textAlignStart(): 'left' | 'right' {
  return I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL ? 'left' : 'right';
}
