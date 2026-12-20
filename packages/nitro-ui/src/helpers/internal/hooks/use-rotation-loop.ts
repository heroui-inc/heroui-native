import { useEffect, type RefObject } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';

/**
 * Turns a view clockwise without end, one turn every `duration` ms at a constant speed, like
 * Reanimated's `withRepeat(withTiming(360, { easing: linear }), -1)`.
 *
 * NitroUI runs JavaScript on the UI thread, so a frame callback that sets the native rotation
 * is the same work a Reanimated worklet does: one direct call per frame, no bridge, no React
 * render. The angle comes from the frame timestamp, so a late frame doesn't slow the spinner.
 */
export function useRotationLoop(
  ref: RefObject<ViewRef | null>,
  { duration, enabled }: { duration: number; enabled: boolean }
) {
  useEffect(() => {
    const view = ref.current;
    if (!enabled || !view || !(duration > 0)) return;
    let start: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      view.setRotation((((now - start) % duration) / duration) * 360);
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      view.setRotation(0);
    };
  }, [ref, duration, enabled]);
}
