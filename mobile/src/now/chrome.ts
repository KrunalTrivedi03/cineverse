import { useSyncExternalStore } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/**
 * Shared "is the user scrolling down?" flag that drives the floating pill tab bar.
 * Screens report scroll through `reportScroll`; only the tab bar subscribes, so scrolling never re-renders
 * a screen. Listeners are notified only when the flag actually flips.
 */
let compact = false;
let lastY = 0;
const listeners = new Set<() => void>();

function setCompact(next: boolean) {
  if (next === compact) return;
  compact = next;
  listeners.forEach((listener) => listener());
}

const DELTA = 10; // ignore tiny jitters

export function reportScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
  const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
  const y = Math.max(0, contentOffset.y);
  const maxY = contentSize.height - layoutMeasurement.height;
  const dy = y - lastY;
  if (y < 24) setCompact(false);
  else if (dy > DELTA) setCompact(true);
  else if (dy < -DELTA && y < maxY - 8) setCompact(false); // ignore the bounce at the very bottom
  if (Math.abs(dy) > DELTA || y < 24) lastY = y;
}

/** Called when the active tab changes so a stale "compact" state never carries over. */
export function resetChrome() {
  lastY = 0;
  setCompact(false);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function useCompactChrome() {
  return useSyncExternalStore(subscribe, () => compact, () => false);
}
