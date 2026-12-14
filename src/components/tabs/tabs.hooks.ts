import { useScopeEffect, useTracked } from '@heroui-native/store-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { I18nManager, type LayoutChangeEvent } from 'react-native';
import { useMergedRefs } from '../../helpers/internal/hooks/use-merged-refs';
import type {
  PressableRef,
  ScrollViewRef,
  ViewRef,
} from '../../helpers/internal/types';
import type { LegendListRefLike } from '../../optional/legend-list';
import * as TabsPrimitives from '../../primitives/tabs';
import {
  connectLegendListGeometry,
  scrollListToTab,
  scrollToKeyAligned,
  type TabsLayoutStore,
  type TabsStyleConfig,
} from './tabs.context';
import type {
  MeasurementsContextValue,
  TabsRootRef,
  TabsScrollToTabOptions,
  TabsScrollViewProps,
  TabsScrollViewRef,
  TabsSubscribeOptions,
  TabsTriggerContextValue,
  TabsTriggerProps,
} from './tabs.types';
import {
  getIsIndicatorAnchorMirrored,
  type ScrollItem,
  type TabsScrollAlign,
} from './tabs.utils';

const useTabs = TabsPrimitives.useRootState;

const selectExtra = (config: { extra: unknown }) =>
  config.extra as TabsStyleConfig;

function useTabsStyleConfig(): TabsStyleConfig {
  const store = TabsPrimitives.useStore();

  return useTracked(() => selectExtra(store.config.get()));
}

function useIndicatorState(isAnchorMirrored: boolean, followPager = false) {
  const store = TabsPrimitives.useStore();

  const readIndicator = useCallback(() => {
    const { variant, layout } = selectExtra(store.config.get());
    const strip = layout.strip.get();
    const pager = followPager ? strip.pager : undefined;

    return {
      pager,
      variant,
      isScrollView: strip.isScrollView,
      activeMeasurements: pager
        ? undefined
        : layout.measurements.get(store.value.get()),
      listWidth: isAnchorMirrored ? layout.listWidth.get() : 0,
    };
  }, [store, isAnchorMirrored, followPager]);

  return useTracked(readIndicator);
}

/**
 * Hook to access tab measurements.
 *
 * @deprecated Re-renders on every tab change and every trigger
 * measurement. Tabs parts read the store directly; for the selected tab
 * use `useTabs`, and for listening without re-rendering use
 * `useTabsSubscription`.
 * @throws Error if used outside of Tabs component
 */
function useTabsMeasurements(): MeasurementsContextValue {
  const store = TabsPrimitives.useStore();

  const readMeasurements = useCallback((): MeasurementsContextValue => {
    const { variant, layout } = selectExtra(store.config.get());

    return {
      measurements: layout.measurementsRecord.get(),
      setMeasurements: layout.setMeasurements,
      listWidth: layout.listWidth.get(),
      setListWidth: (width: number) => layout.listWidth.set(width),
      variant,
      isScrollView: layout.strip.get().isScrollView,
      setIsScrollView: (scroll: boolean) =>
        layout.strip.set((state) => ({ ...state, isScrollView: scroll })),
    };
  }, [store]);

  return useTracked(readMeasurements);
}

/**
 * State of the enclosing trigger (`useTabsTrigger`). Returns plain values
 * only: the store settings the parts read (`config`) stay internal.
 */
function useTabsTrigger(): TabsTriggerContextValue {
  const { value, nativeID, isSelected, isDisabled, config } =
    TabsPrimitives.useTriggerContext();
  const { variant } = selectExtra(config);

  return useMemo(
    () => ({ value, nativeID, isSelected, isDisabled, variant }),
    [value, nativeID, isSelected, isDisabled, variant]
  );
}

const TabsScrollContext = createContext(false);

function useTriggerLayout({
  layout,
  ref,
  value,
  onLayout,
  isDisabled,
}: Pick<TabsTriggerProps, 'ref' | 'value' | 'onLayout' | 'isDisabled'> & {
  layout: TabsLayoutStore;
}) {
  const isInScrollView = useContext(TabsScrollContext);

  const nodeRef = useRef<PressableRef | null>(null);
  const registerNode = useCallback(
    (node: PressableRef | null) => {
      const previous = nodeRef.current;
      nodeRef.current = node;
      if (isInScrollView) return;
      if (node) {
        layout.triggerNodes.set(value, node as unknown as ViewRef);
      } else if (
        previous &&
        layout.triggerNodes.get(value) === (previous as unknown as ViewRef)
      ) {
        layout.triggerNodes.delete(value);
      }
    },
    [layout, value, isInScrollView]
  );
  const triggerRef = useMergedRefs<PressableRef>(ref, registerNode);

  // A trigger mounted after the list (a tab added later) places itself
  // before paint; on the first mount the list measures every trigger.
  useLayoutEffect(() => {
    if (!isInScrollView) layout.measureTrigger(value);
    if (!isDisabled) return;

    const disabledValues = (layout.disabledValues ??= new Set());
    disabledValues.add(value);
    return () => {
      disabledValues.delete(value);
    };
  }, [layout, value, isInScrollView, isDisabled]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      if (!isInScrollView) layout.measureTrigger(value);
    },
    [value, layout, onLayout, isInScrollView]
  );

  return { triggerRef, handleLayout };
}

/** `scrollAlign` → LegendList `viewPosition` (0 start, 0.5 center, 1 end). */
const SCROLL_VIEW_POSITION = { start: 0, center: 0.5, end: 1 } as const;

function useTabsScroll({
  ref,
  layout,
  items,
  offsetX,
  gap,
  isRTL,
  scrollAlign,
  onLayout: onLayoutProp,
}: Pick<TabsScrollViewProps, 'ref' | 'onLayout'> & {
  layout: TabsLayoutStore;
  items: readonly ScrollItem[];
  offsetX: number;
  gap: number;
  isRTL: boolean;
  scrollAlign: NonNullable<TabsScrollViewProps['scrollAlign']>;
}) {
  const store = TabsPrimitives.useStore();
  const listRef = useRef<LegendListRefLike>(null);

  useLayoutEffect(() => {
    layout.strip.set((state) => ({ ...state, isScrollView: true }));
    return () =>
      layout.strip.set((state) => ({ ...state, isScrollView: false }));
  }, [layout]);

  const { handleItemSizeChanged, geometry } = useLegendListGeometry({
    listRef,
    store,
    layout,
    offsetX,
    gap,
    isRTL,
  });

  const viewPosition =
    scrollAlign === 'none' ? undefined : SCROLL_VIEW_POSITION[scrollAlign];
  const scrollToSelected = useCallback(
    (animated: boolean) => {
      const selected = store.value.get();
      const list = listRef.current;
      if (!list || viewPosition === undefined || selected === undefined) return;
      scrollToKeyAligned(list, selected, viewPosition, animated);
    },
    [store, viewPosition]
  );

  useScopeEffect(
    useCallback(
      (listen) => {
        listen(store.value, () => scrollToSelected(true));
      },
      [store, scrollToSelected]
    )
  );

  // Rotation or a resized container changes the viewport natively: keep
  // the selected tab aligned, without animating the jump.
  const viewportWidthRef = useRef(0);
  const handleLayout = (event: LayoutChangeEvent) => {
    onLayoutProp?.(event);
    const { width } = event.nativeEvent.layout;
    geometry.current?.resize(width);
    if (viewportWidthRef.current !== 0 && viewportWidthRef.current !== width) {
      scrollToSelected(false);
    }
    viewportWidthRef.current = width;
  };

  const initialScrollIndex = useState(() => {
    const index = items.findIndex((item) => item.key === store.value.get());
    return index > 0 && viewPosition !== undefined
      ? { index, viewPosition }
      : undefined;
  })[0];

  const defaultAlignRef = useRef<TabsScrollAlign>('center');
  defaultAlignRef.current = scrollAlign === 'none' ? 'center' : scrollAlign;
  useImperativeHandle(ref, () => {
    const node = (
      listRef.current as unknown as {
        getNativeScrollRef: () => ScrollViewRef;
      } | null
    )?.getNativeScrollRef();
    const methods = {
      scrollToTab: (value: string, options: TabsScrollToTabOptions = {}) =>
        scrollListToTab(
          listRef.current,
          value,
          options.align ?? defaultAlignRef.current,
          options.animated ?? true
        ),
    };
    return (node ? Object.assign(node, methods) : methods) as TabsScrollViewRef;
  }, []);

  return { listRef, initialScrollIndex, handleItemSizeChanged, handleLayout };
}

function useLegendListGeometry({
  listRef,
  store,
  layout,
  offsetX,
  gap,
  isRTL,
}: {
  listRef: RefObject<LegendListRefLike | null>;
  store: TabsPrimitives.TabsStore;
  layout: TabsLayoutStore;
  offsetX: number;
  gap: number;
  isRTL: boolean;
}) {
  const geometry = useRef<ReturnType<typeof connectLegendListGeometry> | null>(
    null
  );
  // LegendList listeners don't replay dimensions when direction or spacing changes.
  const dimensions = useRef({ height: 0, total: 0, viewport: 0 });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const connection = connectLegendListGeometry(
      list,
      store.value,
      layout,
      {
        offsetX,
        gap,
        isRTL,
        isLeftRightSwapped: getIsIndicatorAnchorMirrored(
          I18nManager.isRTL,
          I18nManager.doLeftAndRightSwapInRTL
        ),
      },
      dimensions.current
    );
    geometry.current = connection;
    return () => {
      geometry.current = null;
      connection.disconnect();
    };
  }, [listRef, store, layout, offsetX, gap, isRTL]);

  // A tab can change size without moving (its label changed): LegendList
  // reports it here, not as a position change.
  const handleItemSizeChanged = useCallback(
    (info: { itemKey: string }) => geometry.current?.sync(info.itemKey),
    []
  );

  return { handleItemSizeChanged, geometry };
}

/**
 * Listens to the selected tab of a Tabs through its ref, without
 * re-rendering the calling component. Subscribes after mount and
 * unsubscribes on unmount; an inline `callback` does not resubscribe.
 *
 * @example
 * const ref = useRef<TabsRootRef>(null);
 * useTabsSubscription(ref, {
 *   callback: (value, previousValue) => analytics.track(value),
 * });
 * return <Tabs ref={ref} defaultValue="general">…</Tabs>;
 */
function useTabsSubscription(
  ref: RefObject<TabsRootRef | null>,
  options: TabsSubscribeOptions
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

export {
  TabsScrollContext,
  useIndicatorState,
  useTabs,
  useTabsMeasurements,
  useTabsScroll,
  useTabsStyleConfig,
  useTabsSubscription,
  useTabsTrigger,
  useTriggerLayout,
};
