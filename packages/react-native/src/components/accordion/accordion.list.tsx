import {
  Children,
  createContext,
  memo,
  useContext,
  useRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import type { AccordionRenderItemInfo } from './accordion.types';

/**
 * How the Accordion lays out its items: children or `items` rows, each told
 * whether it is the last one. Items draw their own separator (all but the
 * last), so no separator views sit between them and nothing has to walk the
 * children per child. Depends on React only.
 */

/**
 * Whether the item is the last one of its Accordion: the last item draws no
 * separator. Outside the Accordion's list (e.g. inside a custom wrapper
 * component), an item counts as last.
 */
const ItemPositionContext = createContext(true);

/** Whether the calling item is the last one of its Accordion. */
export function useIsLastItem(): boolean {
  return useContext(ItemPositionContext);
}

type RenderItem<T> = (info: AccordionRenderItemInfo<T>) => ReactElement | null;

type RowProps<T> = {
  item: T;
  index: number;
  isLast: boolean;
  renderItemRef: RefObject<RenderItem<T> | undefined>;
  /** Not read: a change re-renders the row (compared by `memo`). */
  extraData: unknown;
};

/**
 * One row of the `items` API. Memoized: when the Accordion's parent
 * re-renders (e.g. a controlled `value`), unchanged rows are skipped.
 * `renderItem` is read through a ref, so an inline function does not defeat
 * the memo; `extraData` re-renders rows that depend on other state.
 */
function AccordionRowView<T>({
  item,
  index,
  isLast,
  renderItemRef,
}: RowProps<T>) {
  return (
    <ItemPositionContext.Provider value={isLast}>
      {renderItemRef.current?.({ item, index }) ?? null}
    </ItemPositionContext.Provider>
  );
}

// `memo` drops type parameters: restore the generic signature.
const AccordionRow = memo(AccordionRowView) as typeof AccordionRowView;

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

type UseAccordionListOptions<T> = {
  children: ReactNode;
  items: readonly T[] | undefined;
  keyExtractor: ((item: T, index: number) => string) | undefined;
  renderItem: RenderItem<T> | undefined;
  extraData: unknown;
};

/**
 * The Accordion's items with their positions: `items` rendered as memoized
 * rows when given, `children` otherwise (walked once, O(n)).
 */
export function useAccordionList<T>({
  children,
  items,
  keyExtractor = defaultKeyExtractor,
  renderItem,
  extraData,
}: UseAccordionListOptions<T>): ReactNode {
  // Latest `renderItem` for the rows, read during this render.
  const renderItemRef = useRef<RenderItem<T> | undefined>(renderItem);
  renderItemRef.current = renderItem;

  if (items !== undefined) {
    const lastIndex = items.length - 1;
    return items.map((item, index) => (
      <AccordionRow
        key={keyExtractor(item, index)}
        item={item}
        index={index}
        isLast={index === lastIndex}
        renderItemRef={renderItemRef}
        extraData={extraData}
      />
    ));
  }

  // Counted once: counting inside the map walks the children per child (O(n²)).
  const lastIndex = Children.count(children) - 1;
  return Children.map(children, (child, index) => (
    <ItemPositionContext.Provider value={index === lastIndex}>
      {child}
    </ItemPositionContext.Provider>
  ));
}
