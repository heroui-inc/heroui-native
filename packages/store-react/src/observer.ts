import { createRenderTracker } from '@heroui-native/store-core/tracking';
import { memo, useRef, useSyncExternalStore, type ReactNode } from 'react';

/**
 * Experimental: track direct signal reads in one synchronous function component.
 * Read signals on every render, not inside a memoized callback that can skip
 * execution. Use useTracked instead when equality of a selection matters.
 */
export function observer<P extends object>(render: (props: P) => ReactNode) {
  function Observed(props: P) {
    const ref = useRef<ReturnType<typeof createRenderTracker> | null>(null);
    const track = (ref.current ??= createRenderTracker());
    const { value, subscribe, getSnapshot } = track(render, props);
    useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return value;
  }
  Observed.displayName = `observer(${render.name || 'Component'})`;
  return memo(Observed);
}
