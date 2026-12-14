import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

/**
 * Pure layout helpers of the styled Tabs. Kept free of Reanimated and
 * uniwind imports, so unit tests load them directly; the worklets run on
 * the UI thread inside `useTabsIndicatorAnimation`.
 */

/**
 * Whether the indicator's physical `left: 0` anchor has moved to the right
 * edge.
 *
 * React Native swaps `left` and `right` only under app-wide RTL
 * (`I18nManager.forceRTL` + `doLeftAndRightSwapInRTL`). A soft direction
 * (`HeroUINativeProvider` `config.isRTL` or a `direction: 'rtl'` style)
 * lays the triggers out right-to-left but leaves the anchor on the left,
 * and `onLayout` reports `x` from the left edge in every case. So the
 * indicator re-bases its offset only when the anchor itself is mirrored,
 * never because of the direction the tabs are rendered in.
 */
export function getIsIndicatorAnchorMirrored(
  isRTL: boolean,
  doLeftAndRightSwapInRTL: boolean
): boolean {
  return isRTL && doLeftAndRightSwapInRTL;
}

/**
 * Converts a trigger's measured left-origin `x` into the indicator's
 * `translateX`.
 *
 * @param options.isAnchorMirrored - Whether the indicator's `left: 0` has
 *   been re-anchored to the right edge by app-wide RTL
 * @param options.listWidth - Measured width of the tab strip
 * @param options.tabWidth - Measured width of the active trigger
 * @param options.tabX - Measured left-origin offset of the active trigger
 *   within the tab strip
 * @returns Offset to apply to the indicator
 */
export function getIndicatorTranslateX({
  isAnchorMirrored,
  listWidth,
  tabWidth,
  tabX,
}: {
  isAnchorMirrored: boolean;
  listWidth: number;
  tabWidth: number;
  tabX: number;
}): number {
  'worklet';
  if (!(isAnchorMirrored && listWidth > 0)) {
    return tabX;
  }

  // Re-base the left-origin offset against the right-anchored starting point.
  return tabX - (listWidth - tabWidth);
}

/**
 * Whether the indicator must stay hidden on its first placement: with a
 * mirrored anchor its offset depends on the list width, so placing it
 * before the list is measured would flash it at the wrong edge.
 */
export function isIndicatorWaitingForListWidth(
  isAnchorMirrored: boolean,
  listWidth: number
): boolean {
  'worklet';
  return isAnchorMirrored && listWidth === 0;
}

/** One child of `Tabs.ScrollView`, keyed by its tab value. */
export type ScrollItem = { key: string; element: ReactElement };

/**
 * Splits `Tabs.ScrollView` children into list data: the indicator is drawn
 * inside the scroll content instead of being a list item; every other
 * child (triggers, possibly wrapped) becomes an item keyed by its `value`
 * prop, so selection, scrolling and recycling follow the tab value.
 */
export function getScrollItems(
  children: ReactNode,
  isIndicator: (element: ReactElement) => boolean
): { indicator: ReactElement | null; items: ScrollItem[] } {
  let indicator: ReactElement | null = null;
  const items: ScrollItem[] = [];
  Children.toArray(children).forEach((child, index) => {
    if (!isValidElement(child)) return;
    if (isIndicator(child)) {
      indicator = child;
      return;
    }
    const value = (child.props as { value?: unknown }).value;
    items.push({
      key: typeof value === 'string' ? value : String(child.key ?? index),
      element: child,
    });
  });
  return { indicator, items };
}

/** Where `scrollToTab` puts a tab in the viewport. */
export type TabsScrollAlign = 'start' | 'center' | 'end' | 'nearest';

/** `start` / `center` / `end` as a LegendList `viewPosition`. */
const VIEW_POSITION = { start: 0, center: 0.5, end: 1 } as const;

/**
 * The LegendList `viewPosition` that brings a tab into view with `align`,
 * or `undefined` when no scroll is needed.
 *
 * `nearest` scrolls only when the tab is cut off, and only as far as
 * needed: a tab past the leading edge aligns to the start, one past the
 * trailing edge to the end. An unmeasured tab is centered.
 *
 * Offsets are logical (along the list), so this holds in RTL too:
 * LegendList lays out and scrolls an `rtl` list in the same logical space.
 */
export function getScrollViewPosition(
  align: TabsScrollAlign,
  tab: { position: number; size: number } | undefined,
  viewport: { scroll: number; length: number }
): number | undefined {
  if (align !== 'nearest') return VIEW_POSITION[align];
  if (!tab || viewport.length <= 0) return VIEW_POSITION.center;

  const start = tab.position;
  const end = tab.position + tab.size;
  const viewStart = viewport.scroll;
  const viewEnd = viewport.scroll + viewport.length;

  // Wider than the viewport: show its start.
  if (tab.size >= viewport.length) {
    return start === viewStart ? undefined : VIEW_POSITION.start;
  }
  if (start < viewStart) return VIEW_POSITION.start;
  if (end > viewEnd) return VIEW_POSITION.end;
  return undefined;
}
