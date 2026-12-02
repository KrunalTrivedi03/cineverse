import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Shared state between the scrolling screens and the floating tab bar.
 * `compact` is 0 at full size and 1 when it has shrunk; it lives on the UI thread so
 * scrolling never has to wake the JS thread. `inset` is the bottom padding a scroll view needs so its
 * last item can clear the bar.
 */
export type Chrome = { compact: SharedValue<number>; inset: number };

export const TAB_BAR_HEIGHT = 64;

export const ChromeContext = createContext<Chrome | null>(null);

export function useChrome() {
  return useContext(ChromeContext);
}
