import { memo, useRef, type ReactElement, type RefObject } from 'react';
import type { TagGroupRenderItemInfo } from './tag-group.types';

/**
 * The `items` API of TagGroup.List: memoized rows. Depends on React only.
 */

type RenderItem<T> = (info: TagGroupRenderItemInfo<T>) => ReactElement | null;

type RowProps<T> = {
  item: T;
  index: number;
  renderItemRef: RefObject<RenderItem<T> | undefined>;
  /** Not read: a change re-renders the row (compared by `memo`). */
  extraData: unknown;
};

/**
 * One row of the `items` API. Memoized: when the TagGroup's parent
 * re-renders (e.g. a controlled `value`), unchanged rows are skipped.
 * `renderItem` is read through a ref, so an inline function does not defeat
 * the memo; `extraData` re-renders rows that depend on other state.
 */
function TagGroupRowView<T>({ item, index, renderItemRef }: RowProps<T>) {
  return renderItemRef.current?.({ item, index }) ?? null;
}

// `memo` drops type parameters: restore the generic signature.
const TagGroupRow = memo(TagGroupRowView) as typeof TagGroupRowView;

/** `item.key`, then `item.id`, then the index (like `FlatList`). */
export function defaultKeyExtractor(item: unknown, index: number): string {
  if (item !== null && typeof item === 'object') {
    const record = item as { key?: unknown; id?: unknown };
    if (typeof record.key === 'string' || typeof record.key === 'number') {
      return String(record.key);
    }
    if (typeof record.id === 'string' || typeof record.id === 'number') {
      return String(record.id);
    }
  }
  return String(index);
}

type UseTagGroupItemsOptions<T> = {
  items: readonly T[];
  keyExtractor: ((item: T, index: number) => string) | undefined;
  renderItem: RenderItem<T> | undefined;
  extraData: unknown;
};

/** The rows of `items`, each memoized by item, index and `extraData`. */
export function useTagGroupItems<T>({
  items,
  keyExtractor = defaultKeyExtractor,
  renderItem,
  extraData,
}: UseTagGroupItemsOptions<T>): ReactElement[] {
  // Latest `renderItem` for the rows, read during this render.
  const renderItemRef = useRef<RenderItem<T> | undefined>(renderItem);
  renderItemRef.current = renderItem;

  return items.map((item, index) => (
    <TagGroupRow
      key={keyExtractor(item, index)}
      item={item}
      index={index}
      renderItemRef={renderItemRef}
      extraData={extraData}
    />
  ));
}
