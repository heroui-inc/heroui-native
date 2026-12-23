/**
 * Tabs in right-to-left layouts.
 *
 * Two RTL modes behave differently for the indicator:
 * - soft RTL (`HeroUINativeProvider` `config.isRTL`, a `direction: 'rtl'`
 *   style): triggers are laid out right-to-left, the indicator's `left: 0`
 *   anchor stays on the left;
 * - app-wide RTL (`I18nManager.forceRTL`): React Native also swaps
 *   `left`/`right`, so the anchor moves to the right edge.
 * `onLayout` reports `x` from the left edge in both.
 *
 * The direction only matters to the indicator's geometry: the primitive has
 * no direction-dependent code, and the test renderer does no layout, so
 * replaying primitive tests under RTL would prove nothing. The indicator
 * math is tested on the pure helpers (Jest cannot load the styled layer);
 * the rendered result is checked on a device in both modes.
 */
import {
  getIndicatorTranslateX,
  getIsIndicatorAnchorMirrored,
  isIndicatorWaitingForListWidth,
} from '../tabs.utils';

// --------------------------------------------------
// Indicator anchor and offset
// --------------------------------------------------

describe('Tabs RTL: indicator anchor', () => {
  it.each([
    ['LTR', false, false, true],
    ['soft RTL (provider isRTL / direction style)', false, false, true],
    ['app-wide RTL (forceRTL)', true, true, true],
    ['app-wide RTL without left/right swap', false, true, false],
  ])(
    '%s → mirrored anchor: %s',
    (_mode, expected, isRTL, doLeftAndRightSwapInRTL) => {
      expect(getIsIndicatorAnchorMirrored(isRTL, doLeftAndRightSwapInRTL)).toBe(
        expected
      );
    }
  );
});

/**
 * A 300 pt strip of three triggers. In RTL the first tab is the rightmost
 * one; `x` is measured from the left edge either way.
 */
const LIST_WIDTH = 300;
const RTL_TABS = [
  { name: 'first (rightmost)', x: 200, width: 100 },
  { name: 'middle', x: 80, width: 120 },
  { name: 'last (leftmost)', x: 0, width: 80 },
];

/** Where the indicator's left edge lands, given its anchor and offset. */
function indicatorLeft(
  isAnchorMirrored: boolean,
  tab: { x: number; width: number }
) {
  const anchorLeft = isAnchorMirrored ? LIST_WIDTH - tab.width : 0;
  return (
    anchorLeft +
    getIndicatorTranslateX({
      isAnchorMirrored,
      listWidth: LIST_WIDTH,
      tabWidth: tab.width,
      tabX: tab.x,
    })
  );
}

describe('Tabs RTL: indicator offset', () => {
  it('uses the measured x as is while the anchor stays on the left', () => {
    for (const tab of RTL_TABS) {
      expect(
        getIndicatorTranslateX({
          isAnchorMirrored: false,
          listWidth: LIST_WIDTH,
          tabWidth: tab.width,
          tabX: tab.x,
        })
      ).toBe(tab.x);
    }
  });

  it('re-bases the offset against the right edge under app-wide RTL', () => {
    // First tab sits flush with the right anchor: no offset.
    expect(
      getIndicatorTranslateX({
        isAnchorMirrored: true,
        listWidth: LIST_WIDTH,
        tabWidth: 100,
        tabX: 200,
      })
    ).toBe(0);
    // Last tab moves all the way to the left.
    expect(
      getIndicatorTranslateX({
        isAnchorMirrored: true,
        listWidth: LIST_WIDTH,
        tabWidth: 80,
        tabX: 0,
      })
    ).toBe(-220);
  });

  it.each(RTL_TABS)(
    'covers the $name trigger in soft and app-wide RTL',
    (tab) => {
      // Whatever the anchor, the indicator's left edge is the trigger's.
      expect(indicatorLeft(false, tab)).toBe(tab.x);
      expect(indicatorLeft(true, tab)).toBe(tab.x);
    }
  );

  it('falls back to the measured x until the list width is known', () => {
    expect(
      getIndicatorTranslateX({
        isAnchorMirrored: true,
        listWidth: 0,
        tabWidth: 100,
        tabX: 200,
      })
    ).toBe(200);
  });

  it('keeps the indicator hidden on its first placement until the list is measured, only under app-wide RTL', () => {
    expect(isIndicatorWaitingForListWidth(true, 0)).toBe(true);
    expect(isIndicatorWaitingForListWidth(true, LIST_WIDTH)).toBe(false);
    expect(isIndicatorWaitingForListWidth(false, 0)).toBe(false);
  });
});
