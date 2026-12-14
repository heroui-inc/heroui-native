import {
  batch,
  computed,
  signal,
  type Cell,
  type Source,
} from '@heroui-native/store-core';
import type { SharedValue } from 'react-native-reanimated';
import type { ViewRef } from '../../helpers/internal/types';
import type { LegendListRefLike } from '../../optional/legend-list';
import type { TabsValue } from '../../primitives/tabs';
import type { ItemMeasurements, TabsVariant } from './tabs.types';
import { getScrollViewPosition, type TabsScrollAlign } from './tabs.utils';

// --------------------------------------------------

type PagerGeometry = {
  keys: readonly string[];
  mirror: boolean;
  progress: SharedValue<number>;
};

type TabsLayoutStore = {
  strip: Cell<{ isScrollView: boolean; pager?: PagerGeometry }>;
  disabledValues?: Set<string>;
  refreshPages?: () => void;
  measurements: {
    get(key: TabsValue): ItemMeasurements | undefined;
    at(key: TabsValue): Source<ItemMeasurements | undefined>;
  };
  /**
   * Every measurement as one record, for the deprecated
   * `useTabsMeasurements` only. Nothing in the library subscribes to it.
   */
  measurementsRecord: Source<Record<string, ItemMeasurements>>;
  /**
   * Width the indicator re-bases against under app-wide RTL: the tab strip
   * for a fixed list, the scroll content for `Tabs.ScrollView`.
   */
  listWidth: Cell<number>;
  listNode: { current: ViewRef | null };
  triggerNodes: Map<string, ViewRef>;
  /**
   * Measures one registered trigger against the list, synchronously on the
   * New Architecture (`measureLayout`): exact even when the trigger is
   * wrapped in other views.
   */
  measureTrigger: (key: string) => void;
  measureTriggers: () => void;
  setMeasurements: (key: string, measurements: ItemMeasurements) => void;
};

function createTabsLayoutStore(): TabsLayoutStore {
  const cells = new Map<TabsValue, Cell<ItemMeasurements | undefined>>();
  const at = (key: TabsValue) => {
    let cell = cells.get(key);
    if (!cell) {
      cell = signal<ItemMeasurements | undefined>(undefined);
      cells.set(key, cell);
    }
    return cell;
  };
  const measurements = { at, get: (key: TabsValue) => at(key).get() };
  // Only the deprecated hook needs a snapshot of the whole strip. Keep
  // individual writes constant-time while nobody reads that snapshot.
  const measurementVersion = signal(0);
  const measurementsRecord = computed(() => {
    measurementVersion.get();
    const entries: [string, ItemMeasurements][] = [];
    for (const [key, cell] of cells) {
      const measurement = cell.peek();
      if (key !== undefined && measurement) entries.push([key, measurement]);
    }
    return Object.fromEntries(entries);
  });
  const listNode: { current: ViewRef | null } = { current: null };
  const triggerNodes = new Map<string, ViewRef>();

  const setMeasurements = (key: string, next: ItemMeasurements) => {
    const cell = at(key);
    const previous = cell.peek();
    if (
      previous !== undefined &&
      previous.width === next.width &&
      previous.height === next.height &&
      previous.x === next.x
    ) {
      return;
    }
    batch(() => {
      cell.set(next);
      measurementVersion.set(measurementVersion.peek() + 1);
    });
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
    strip: signal<{ isScrollView: boolean; pager?: PagerGeometry }>({
      isScrollView: false,
    }),
    measurements,
    measurementsRecord,
    listWidth: signal(0),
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
  value: Source<TabsValue>,
  layout: TabsLayoutStore,
  options: {
    offsetX: number;
    gap: number;
    isRTL?: boolean;
    isLeftRightSwapped?: boolean;
  },
  dimensions = { height: 0, total: 0, viewport: 0 }
) {
  const { offsetX, gap, isRTL = false, isLeftRightSwapped = false } = options;

  const sync = (key: TabsValue) => {
    const { height, total, viewport } = dimensions;
    const width = Math.max(total + offsetX * 2, viewport);
    if (total > 0) layout.listWidth.set(width);
    if (key === undefined || height === 0) return;
    const state = list.getState();
    const position = state.positionByKey(key);
    const size = state.sizes.get(key);
    if (position === undefined || size === undefined) return;
    if ((isRTL || isLeftRightSwapped) && total === 0) return;
    // LegendList's physical offset (what it sets as the item's `left`),
    // then where that lands from the left edge once React Native has
    // swapped `left`/`right` under app-wide RTL.
    const strip = width - offsetX * 2;
    const triggerWidth = size - gap;
    const physical = isRTL ? strip - position - triggerWidth : position;
    const fromLeft = isLeftRightSwapped
      ? strip - physical - triggerWidth
      : physical;
    layout.setMeasurements(key, {
      x: offsetX + fromLeft,
      width: triggerWidth,
      height,
    });
  };

  const state = list.getState();
  const refresh = () => {
    const pager = layout.strip.peek().pager;
    if (!pager) return sync(value.get());
    batch(() => pager.keys.forEach(sync));
  };
  layout.refreshPages = refresh;
  const unsubscribeHeight = state.listen('otherAxisSize', (next) => {
    dimensions.height = next;
    refresh();
  });
  const unsubscribeTotal = state.listen('totalSize', (next) => {
    dimensions.total = next;
    refresh();
  });

  let unsubscribePosition = noop;
  const follow = () => {
    unsubscribePosition();
    unsubscribePosition = noop;
    const key = value.get();
    if (key !== undefined) {
      unsubscribePosition = list
        .getState()
        .listenToPosition(key, () => sync(key));
    }
    sync(key);
  };
  follow();
  if (layout.strip.peek().pager) refresh();
  const selection = value.subscribe(follow);

  return {
    sync,
    resize(width: number) {
      dimensions.viewport = width;
      refresh();
    },
    disconnect: () => {
      unsubscribeHeight();
      unsubscribeTotal();
      unsubscribePosition();
      selection.dispose();
      if (layout.refreshPages === refresh) layout.refreshPages = undefined;
    },
  };
}

type TabsStyleConfig = {
  variant: TabsVariant;
  layout: TabsLayoutStore;
};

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
};
export type { PagerGeometry, TabsLayoutStore, TabsStyleConfig };
