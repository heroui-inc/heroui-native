import type { DetentInfoEventPayload } from 'heroui-nitro-sheet';
import type { SheetAnimatedValue, UseBottomSheetAnimationReturn } from './bottom-sheet.types';

/**
 * The live values behind `useBottomSheetAnimation`, fed by the sheet's `onPositionChange`.
 *
 * heroui-native reads them from Reanimated shared values. NitroUI runs JavaScript on the UI
 * thread, so here they are plain values with listeners: the native sheet calls back every frame
 * it moves, and a listener sets native view properties directly in that same frame.
 */
export interface SheetAnimationStore extends UseBottomSheetAnimationReturn {
  update(info: Pick<DetentInfoEventPayload, 'index' | 'position' | 'detent'>): void;
}

/** `onActiveChange` reports whether anything listens, so the sheet only sends per-frame events then. */
export function createSheetAnimationStore(onActiveChange: (active: boolean) => void): SheetAnimationStore {
  const state = { position: 0, index: -1, detent: 0 };
  const listeners = new Set<() => void>();

  const value = (read: () => number): SheetAnimatedValue => ({
    get: read,
    addListener(listener) {
      const notify = () => listener(read());
      listeners.add(notify);
      if (listeners.size === 1) onActiveChange(true);
      return () => {
        listeners.delete(notify);
        if (listeners.size === 0) onActiveChange(false);
      };
    },
  });

  return {
    animatedPosition: value(() => state.position),
    animatedIndex: value(() => state.index),
    animatedDetent: value(() => state.detent),
    // heroui-native: `interpolate(animatedIndex, [-1, 0], [0, 1], CLAMP)`.
    progress: value(() => Math.min(Math.max(state.index + 1, 0), 1)),
    update(info) {
      state.position = info.position;
      state.index = info.index;
      state.detent = info.detent;
      listeners.forEach((notify) => notify());
    },
  };
}
