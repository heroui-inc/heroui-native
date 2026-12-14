import { batch, signal } from '@heroui-native/store-core';
import { useTracked } from '@heroui-native/store-react';
import {
  Children,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Platform, type NativeSyntheticEvent } from 'react-native';
import type PagerView from 'react-native-pager-view';
import { useEvent, useSharedValue } from 'react-native-reanimated';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import { useIsRTL } from '../../helpers/internal/hooks';
import { usePager, useStore } from '../../primitives/tabs';
import { TabsContent } from './tabs.content';
import { useTabsStyleConfig } from './tabs.hooks';
import type { TabsContentProps } from './tabs.types';

export function usePageState(
  keys: readonly string[],
  position: number,
  radius: number,
  discard: boolean
) {
  const store = useStore();
  const key = keys[position]!;
  const [retained] = useState(() => signal<string | undefined>(undefined));

  const state = useTracked(() => {
    if (store.selected.get(key)) return 'selected';
    if (!discard && retained.get() === key) return 'loaded';
    if (radius >= keys.length - 1) return 'loaded';

    const first = Math.max(0, position - radius);
    const last = Math.min(keys.length - 1, position + radius);

    for (let index = first; index <= last; index++) {
      if (index !== position && store.selected.get(keys[index]!))
        return 'loaded';
    }

    return null;
  });

  useLayoutEffect(() => {
    retained.set(state && !discard ? key : undefined);
  }, [state, discard, key, retained]);

  return state;
}

function collectPages(children: ReactNode) {
  const pages: ReactElement<TabsContentProps>[] = [];
  const values = new Set<string>();

  Children.forEach(children, (child) => {
    if (child == null) return;

    if (
      !isValidElement<TabsContentProps>(child) ||
      child.type !== TabsContent ||
      typeof child.props.value !== 'string' ||
      values.has(child.props.value)
    ) {
      throw new Error(
        'Tabs.Pager requires direct Tabs.Content children with unique string values.'
      );
    }

    values.add(child.props.value);
    pages.push(child);
  });

  return { pages, keys: [...values] };
}

export function useTabsPager(children: ReactNode) {
  const store = useStore();
  const { layout } = useTabsStyleConfig();
  const rtl = useIsRTL();
  const animated = !useAnimationSettings()?.isAllAnimationsDisabled;

  const { pages, keys } = useMemo(() => collectPages(children), [children]);
  const isDisabled = useCallback(
    (key: string) => layout.disabledValues?.has(key) ?? false,
    [layout]
  );

  const {
    ref,
    initialPage,
    dragging,
    onPageSelected,
    onPageScrollStateChanged,
  } = usePager(keys, animated, isDisabled);

  const attach = useCallback(
    (node: PagerView | null) => {
      ref.current = node;
    },
    [ref]
  );

  const mirror = Platform.OS === 'ios' && rtl;
  const progress = useSharedValue(
    mirror ? keys.length - 1 - initialPage : initialPage
  );

  const onPageScroll = useEvent<
    NativeSyntheticEvent<{ position: number; offset: number }>
  >(
    (event) => {
      'worklet';

      progress.set(event.position + event.offset);
    },
    ['onPageScroll']
  );

  const active = initialPage >= 0;

  useLayoutEffect(() => {
    if (!active) return;

    const previous = layout.strip.peek().pager;

    if (
      previous?.progress === progress &&
      previous.mirror === mirror &&
      previous.keys.length === keys.length &&
      keys.every((key, index) => key === previous.keys[index])
    )
      return;

    const value = store.value.peek();
    const index = value === undefined ? -1 : keys.indexOf(value);

    if (index >= 0) progress.set(mirror ? keys.length - 1 - index : index);

    batch(() => {
      layout.strip.set((state) => ({
        ...state,
        pager: { keys, progress, mirror },
      }));
      layout.refreshPages?.();
    });
  }, [active, layout, keys, progress, mirror, store]);

  useLayoutEffect(() => {
    if (!active) return;

    return () => {
      layout.strip.set((state) => ({ ...state, pager: undefined }));
    };
  }, [active, layout]);

  return {
    pages,
    keys,
    initialPage,
    dragging,
    rtl,
    attach,
    onPageScroll,
    onPageSelected,
    onPageScrollStateChanged,
  };
}
