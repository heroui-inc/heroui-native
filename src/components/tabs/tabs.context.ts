import { useMemo } from 'react';
import {
  keyedSignal,
  signal,
  useSignal,
  useSignals,
  type KeyedSignal,
  type Signal,
} from '../../helpers/internal/store';
import type { ViewRef } from '../../helpers/internal/types';
import type { LegendListRefLike } from '../../optional/legend-list';
import * as TabsPrimitives from '../../primitives/tabs';
import type { TabsValue } from '../../primitives/tabs/tabs.types';
import type {
  ItemMeasurements,
  MeasurementsContextValue,
  TabsTriggerContextValue,
  TabsVariant,
} from './tabs.types';
import { getScrollViewPosition, type TabsScrollAlign } from './tabs.utils';

// --------------------------------------------------

/**
 * Layout state of one Tabs, kept outside React: writing a trigger's
 * measurements wakes only the parts that read that trigger (the indicator
 * while it is the selected tab), not the whole tree.
 */
type TabsLayoutStore = {
  /** Measurements of each trigger, keyed by tab value */
  measurements: KeyedSignal<TabsValue, ItemMeasurements | undefined>;
  /**
   * Every measurement as one record, for the deprecated
   * `useTabsMeasurements` only. Nothing in the library subscribes to it.
   */
  measurementsRecord: Signal<Record<string, ItemMeasurements>>;
  /**
   * Width the indicator re-bases against under app-wide RTL: the tab strip
   * for a fixed list, the scroll content for `Tabs.ScrollView`.
   */
  listWidth: Signal<number>;
  /**
   * Whether the triggers live in `Tabs.ScrollView`. Set by the scroll view
   * itself on mount (no inspection of the list's children).
   */
  isScrollView: Signal<boolean>;
  /**
   * The `Tabs.List` host view: triggers of a fixed list measure themselves
   * against it. Not a signal: nothing renders from it.
   */
  listNode: { current: ViewRef | null };
  /**
   * Host views of the triggers of a fixed list, by tab value. Triggers in
   * `Tabs.ScrollView` do not register: the list positions them.
   */
  triggerNodes: Map<string, ViewRef>;
  /**
   * Measures one registered trigger against the list, synchronously on the
   * New Architecture (`measureLayout`): exact even when the trigger is
   * wrapped in other views.
   */
  measureTrigger: (key: string) => void;
  /** Measures every registered trigger (first placement, list resize). */
  measureTriggers: () => void;
  /** Stores a trigger's measurements; equal measurements notify nobody */
  setMeasurements: (key: string, measurements: ItemMeasurements) => void;
};

function createTabsLayoutStore(): TabsLayoutStore {
  const measurements = keyedSignal<TabsValue, ItemMeasurements | undefined>(
    () => undefined
  );
  const measurementsRecord = signal<Record<string, ItemMeasurements>>({});
  const listNode: { current: ViewRef | null } = { current: null };
  const triggerNodes = new Map<string, ViewRef>();

  const setMeasurements = (key: string, next: ItemMeasurements) => {
    const previous = measurements.get(key);
    if (
      previous !== undefined &&
      previous.width === next.width &&
      previous.height === next.height &&
      previous.x === next.x
    ) {
      return;
    }
    measurements.set(key, next);
    measurementsRecord.set({ ...measurementsRecord.get(), [key]: next });
  };

  const measureTrigger = (key: string) => {
    const node = triggerNodes.get(key);
    const list = listNode.current;
    if (!node || !list) {
      return;
    }
    node.measureLayout(
      list,
      (x, _y, width, height) => setMeasurements(key, { x, width, height }),
      noop
    );
  };

  return {
    measurements,
    measurementsRecord,
    listWidth: signal(0),
    isScrollView: signal(false),
    listNode,
    triggerNodes,
    setMeasurements,
    measureTrigger,
    measureTriggers: () => {
      for (const key of triggerNodes.keys()) {
        measureTrigger(key);
      }
    },
  };
}

const noop = () => {};

/**
 * Calls `callback` with the selected tab's measurements now, whenever the
 * selected tab changes, and whenever that tab is re-measured; never for
 * other tabs. Outside React: callers react without re-rendering.
 *
 * @returns The unsubscribe function
 */
function subscribeSelectedMeasurement(
  value: { get: () => TabsValue; subscribe: (cb: () => void) => () => void },
  layout: TabsLayoutStore,
  callback: (
    measurements: ItemMeasurements | undefined,
    selected: TabsValue
  ) => void
): () => void {
  const notify = () => {
    const selected = value.get();
    callback(layout.measurements.get(selected), selected);
  };

  let unsubscribeMeasurement = layout.measurements.subscribe(
    value.get(),
    notify
  );
  const unsubscribeValue = value.subscribe(() => {
    unsubscribeMeasurement();
    unsubscribeMeasurement = layout.measurements.subscribe(value.get(), notify);
    notify();
  });

  notify();

  return () => {
    unsubscribeValue();
    unsubscribeMeasurement();
  };
}

/**
 * Feeds the layout store from LegendList's own layout, for
 * `Tabs.ScrollView`: the selected tab's position (it moves when items
 * before it resize), the item sizes and the cross-axis height. Nothing is
 * measured on the React side and nothing re-renders.
 *
 * @param options.offsetX - Leading padding of the scroll content: items
 *   sit after it, the indicator is positioned from the padding edge
 * @param options.gap - Space between items, carried by LegendList as each
 *   item's trailing padding (excluded from the indicator width)
 * @param options.isRTL - The list lays items out right-to-left (LegendList's
 *   `rtl`): its positions are logical, from the right edge
 * @param options.isLeftRightSwapped - App-wide RTL: React Native also swaps
 *   `left`/`right`, so LegendList's physical offset is from the right
 * @returns `sync(key)` for item size events, and `disconnect`
 */
function connectLegendListGeometry(
  list: LegendListRefLike,
  value: { get: () => TabsValue; subscribe: (cb: () => void) => () => void },
  layout: TabsLayoutStore,
  options: {
    offsetX: number;
    gap: number;
    isRTL?: boolean;
    isLeftRightSwapped?: boolean;
  }
): { sync: (key: string) => void; disconnect: () => void } {
  const { offsetX, gap, isRTL = false, isLeftRightSwapped = false } = options;
  let height = 0;
  let total = 0;

  const sync = (key: TabsValue) => {
    if (key === undefined || height === 0) return;
    const state = list.getState();
    const position = state.positionByKey(key);
    const size = state.sizes.get(key);
    if (position === undefined || size === undefined) return;
    if ((isRTL || isLeftRightSwapped) && total === 0) return;
    // LegendList's physical offset (what it sets as the item's `left`),
    // then where that lands from the left edge once React Native has
    // swapped `left`/`right` under app-wide RTL.
    const physical = isRTL ? total - position - size : position;
    const fromLeft = isLeftRightSwapped ? total - physical - size : physical;
    layout.setMeasurements(key, {
      x: offsetX + fromLeft,
      width: size - gap,
      height,
    });
  };

  const state = list.getState();
  const unsubscribeHeight = state.listen('otherAxisSize', (next) => {
    height = next;
    sync(value.get());
  });
  const unsubscribeTotal = state.listen('totalSize', (next) => {
    total = next;
    layout.listWidth.set(next + offsetX * 2);
    sync(value.get());
  });

  // Follow the selected tab's position; switch keys on a tab change.
  let unsubscribePosition = noop;
  const follow = () => {
    unsubscribePosition();
    unsubscribePosition = noop;
    const key = value.get();
    if (key === undefined) return;
    unsubscribePosition = list
      .getState()
      .listenToPosition(key, () => sync(key));
    sync(key);
  };
  follow();
  const unsubscribeValue = value.subscribe(follow);

  return {
    sync,
    disconnect: () => {
      unsubscribeHeight();
      unsubscribeTotal();
      unsubscribePosition();
      unsubscribeValue();
    },
  };
}

/**
 * Settings of the styled layer, stored as the primitive's `extra`: every
 * trigger reads them through its single subscription.
 */
type TabsStyleConfig = {
  variant: TabsVariant;
  layout: TabsLayoutStore;
};

const selectExtra = (config: { extra: unknown }) =>
  config.extra as TabsStyleConfig;

/**
 * The styled settings of the enclosing Tabs, for parts outside a trigger
 * (list, scroll view, indicator, separator). Re-renders only when a root
 * setting changes.
 */
function useTabsStyleConfig(): TabsStyleConfig {
  const store = TabsPrimitives.useRootStore();
  return useSignal(store.config, selectExtra);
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
  const { variant, layout } = useTabsStyleConfig();
  const [measurements, listWidth, isScrollView] = useSignals([
    layout.measurementsRecord,
    layout.listWidth,
    layout.isScrollView,
  ]);

  return useMemo(
    () => ({
      measurements,
      setMeasurements: layout.setMeasurements,
      listWidth,
      setListWidth: layout.listWidth.set,
      variant,
      isScrollView,
      setIsScrollView: layout.isScrollView.set,
    }),
    [measurements, listWidth, isScrollView, layout, variant]
  );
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

/** Resolves after the next frame, when new item measurements have landed. */
const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Corrections after the first scroll; each one is a non-animated jump. */
const MAX_SCROLL_CORRECTIONS = 3;

/**
 * Scrolls the list so the tab `key` sits at `viewPosition`, and keeps it
 * there once the tabs on the way are measured.
 *
 * LegendList aims at a tab it has not measured from estimated sizes, so a
 * far tab lands off by the estimation error. When the tab moved or
 * resized during the scroll, the scroll is repeated without animation
 * against the measured layout.
 */
async function scrollToKeyAligned(
  list: LegendListRefLike,
  key: string,
  viewPosition: number,
  animated: boolean
): Promise<void> {
  const snapshot = () => {
    const state = list.getState();
    return `${state.positionByKey(key)}:${state.sizes.get(key)}`;
  };

  let aimedAt = snapshot();
  await list.scrollToKey({ key, animated, viewPosition });

  for (let i = 0; i < MAX_SCROLL_CORRECTIONS; i++) {
    await nextFrame();
    const now = snapshot();
    if (now === aimedAt) return;
    aimedAt = now;
    await list.scrollToKey({ key, animated: false, viewPosition });
  }
}

/**
 * Scrolls a `Tabs.ScrollView`'s list to the tab with `value`, without
 * selecting it (`TabsScrollViewRef.scrollToTab`). Resolves once the scroll
 * ends, or right away when no scroll is needed or the tab is unknown.
 */
function scrollListToTab(
  list: LegendListRefLike | null,
  value: string,
  align: TabsScrollAlign,
  animated: boolean
): Promise<void> {
  if (!list) return Promise.resolve();
  const state = list.getState();
  const position = state.positionByKey(value);
  if (position === undefined) return Promise.resolve();

  const size = state.sizes.get(value);
  const viewPosition = getScrollViewPosition(
    align,
    size === undefined ? undefined : { position, size },
    { scroll: state.scroll, length: state.scrollLength }
  );
  if (viewPosition === undefined) return Promise.resolve();

  return scrollToKeyAligned(list, value, viewPosition, animated);
}

export {
  connectLegendListGeometry,
  createTabsLayoutStore,
  scrollListToTab,
  scrollToKeyAligned,
  subscribeSelectedMeasurement,
  useTabsMeasurements,
  useTabsStyleConfig,
  useTabsTrigger,
};
export type { TabsLayoutStore, TabsStyleConfig };
