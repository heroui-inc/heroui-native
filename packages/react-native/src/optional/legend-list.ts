import type { ComponentType, ReactElement, Ref } from 'react';
import type { ScrollViewProps } from 'react-native';

/**
 * The slice of `@legendapp/list` that `Tabs.ScrollView` uses. Mirrored by
 * hand because the package is an optional peer dependency: the published
 * types must not import it.
 */

/** Live list state (`ref.getState()`), read outside React. */
export type LegendListStateLike = {
  /** Current scroll offset along the scroll axis. */
  scroll: number;
  /** Length of the viewport along the scroll axis. */
  scrollLength: number;
  /** Content offset of an item along the scroll axis, by key. */
  positionByKey: (key: string) => number | undefined;
  /** Measured size of each item along the scroll axis, by key. */
  sizes: Map<string, number>;
  /** Calls `callback` with the item's new offset whenever it moves. */
  listenToPosition: (
    key: string,
    callback: (position: number) => void
  ) => () => void;
  /** Subscribes to a list-level value (`totalSize`, `otherAxisSize`, ...). */
  listen: (type: string, callback: (value: number) => void) => () => void;
};

export type LegendListRefLike = {
  getState: () => LegendListStateLike;
  scrollToKey: (params: {
    key: string;
    animated?: boolean;
    viewOffset?: number;
    viewPosition?: number;
  }) => Promise<void>;
};

export type LegendListPropsLike<T> = {
  ref?: Ref<LegendListRefLike>;
  data: readonly T[];
  renderItem: (info: { item: T; index: number }) => ReactElement | null;
  keyExtractor: (item: T, index: number) => string;
  horizontal?: boolean;
  /** Lays horizontal items out right-to-left (defaults to `I18nManager`). */
  rtl?: boolean;
  recycleItems?: boolean;
  maintainVisibleContentPosition?: boolean;
  estimatedItemSize?: number;
  initialScrollIndex?: number | { index: number; viewPosition?: number };
  onItemSizeChanged?: (info: {
    size: number;
    previous: number;
    index: number;
    itemKey: string;
  }) => void;
  onLoad?: () => void;
  /** Re-renders every mounted item when it changes. */
  extraData?: unknown;
  /** Rendered when `data` is empty. */
  ListEmptyComponent?: ReactElement | null;
  /** Spacing between items (`gap` along the scroll axis). */
  columnWrapperStyle?: { gap?: number; columnGap?: number; rowGap?: number };
  renderScrollComponent?: (props: ScrollViewProps) => ReactElement;
} & Omit<ScrollViewProps, 'children' | 'maintainVisibleContentPosition'>;

export type LegendListModule = {
  LegendList: ComponentType<LegendListPropsLike<any>>;
};

let LegendListPackage: LegendListModule | undefined;

try {
  LegendListPackage = require('@legendapp/list/react-native');
} catch (_error) {
  /* @legendapp/list is an optional peer dependency (Tabs.ScrollView) */
}

export default LegendListPackage;
