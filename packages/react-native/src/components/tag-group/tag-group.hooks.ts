import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import {
  useItemContext,
  useRootState as useTagGroup,
  type RootRef as TagGroupRootRef,
  type TagGroupSubscribeOptions,
} from '../../primitives/tag-group';

import type {
  TagGroupItemContextValue,
  TagGroupStyleConfig,
} from './tag-group.types';

export function useTagGroupItemStyleConfig() {
  return useItemContext().config.extra as TagGroupStyleConfig;
}

export function useTagGroupItem(): TagGroupItemContextValue {
  const { value, nativeID, isSelected, isDisabled, config } = useItemContext();
  const { allowsRemoving } = config;
  const { size, variant } = config.extra as TagGroupStyleConfig;

  return useMemo(
    () => ({
      value,
      nativeID,
      isSelected,
      isDisabled,
      allowsRemoving,
      size,
      variant,
    }),
    [value, nativeID, isSelected, isDisabled, allowsRemoving, size, variant]
  );
}

/** Observe accepted changes without subscribing the caller to renders. */
function useTagGroupSubscription(
  ref: RefObject<TagGroupRootRef | null>,
  options: TagGroupSubscribeOptions
): void {
  const { callback, signal } = options;
  const latest = useRef(callback);

  useLayoutEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(
    () =>
      ref.current?.subscribe({
        signal,
        callback: (next, previous) => latest.current(next, previous),
      }),
    [ref, signal]
  );
}

export { useTagGroup, useTagGroupSubscription };
