import {
  computePopupPosition,
  getPopupBoundary,
  type PopupPositionInput,
} from '../popup.position';

/** A 400 x 800 layer with 12 px insets */
const BOUNDARY = { x: 12, y: 12, width: 376, height: 776 };

function position(overrides: Partial<PopupPositionInput>) {
  return computePopupPosition({
    anchor: { x: 150, y: 300, width: 100, height: 40 },
    content: { width: 200, height: 160 },
    boundary: BOUNDARY,
    side: 'bottom',
    align: 'center',
    offset: 8,
    alignOffset: 0,
    avoidCollisions: true,
    isRTL: false,
    ...overrides,
  });
}

describe('computePopupPosition', () => {
  describe('placement', () => {
    it('places the content below the anchor, centered', () => {
      expect(position({})).toMatchObject({ x: 100, y: 348, side: 'bottom' });
    });

    it('places the content above the anchor', () => {
      expect(position({ side: 'top' })).toMatchObject({
        x: 100,
        y: 132,
        side: 'top',
      });
    });

    it('places the content to the left and right of the anchor', () => {
      expect(
        position({ side: 'left', content: { width: 100, height: 40 } })
      ).toMatchObject({
        x: 42,
        y: 300,
        side: 'left',
      });
      expect(
        position({ side: 'right', content: { width: 100, height: 40 } })
      ).toMatchObject({
        x: 258,
        y: 300,
        side: 'right',
      });
    });

    it('aligns to the start and the end of the anchor', () => {
      expect(position({ align: 'start' }).x).toBe(150);
      expect(position({ align: 'end' }).x).toBe(50);
    });

    it('moves along the edge by alignOffset and away by offset', () => {
      expect(position({ align: 'start', alignOffset: 10 }).x).toBe(160);
      expect(position({ offset: 20 }).y).toBe(360);
    });
  });

  describe('RTL', () => {
    it('swaps start and end', () => {
      expect(position({ align: 'start', isRTL: true }).x).toBe(50);
      expect(position({ align: 'end', isRTL: true }).x).toBe(150);
    });

    it('mirrors alignOffset', () => {
      expect(position({ align: 'start', alignOffset: 10, isRTL: true }).x).toBe(
        40
      );
    });

    it('keeps center where it is', () => {
      expect(position({ isRTL: true }).x).toBe(100);
    });
  });

  describe('flip', () => {
    const nearBottom = { x: 150, y: 700, width: 100, height: 40 };

    it('flips to the other side when the content fits there', () => {
      const result = position({ anchor: nearBottom });
      expect(result.side).toBe('top');
      expect(result.y).toBe(700 - 8 - 160);
    });

    it('stays when the content fits', () => {
      expect(position({ anchor: { ...nearBottom, y: 500 } }).side).toBe(
        'bottom'
      );
    });

    it('takes the roomier side when the content fits on neither', () => {
      const result = position({
        anchor: { x: 150, y: 500, width: 100, height: 40 },
        content: { width: 200, height: 600 },
      });
      expect(result.side).toBe('top');
    });

    it('flips horizontally', () => {
      const result = position({
        side: 'right',
        anchor: { x: 280, y: 300, width: 100, height: 40 },
      });
      expect(result.side).toBe('left');
    });

    it('does not flip without collision handling', () => {
      const result = position({ anchor: nearBottom, avoidCollisions: false });
      expect(result.side).toBe('bottom');
      expect(result.y).toBe(748);
      expect(result.maxHeight).toBeUndefined();
    });
  });

  describe('shift', () => {
    it('keeps the content inside the boundary along the edge', () => {
      expect(
        position({ anchor: { x: 0, y: 300, width: 40, height: 40 } }).x
      ).toBe(12);
      expect(
        position({ anchor: { x: 360, y: 300, width: 40, height: 40 } }).x
      ).toBe(188);
    });

    it('limits the width to the boundary', () => {
      const result = position({ content: { width: 500, height: 160 } });
      expect(result.x).toBe(12);
      expect(result.maxWidth).toBe(376);
    });
  });

  describe('size', () => {
    it('limits the height to the room on its side', () => {
      const result = position({ content: { width: 200, height: 700 } });
      // below: 788 - 348 = 440; above: 300 - 8 - 12 = 280
      expect(result.side).toBe('bottom');
      expect(result.maxHeight).toBe(440);
      expect(result.y).toBe(348);
    });

    it('covers the anchor when neither side leaves the minimum room', () => {
      // A keyboard left 200 px: 60 above the anchor, 80 below
      const result = position({
        boundary: { x: 12, y: 12, width: 376, height: 200 },
        anchor: { x: 150, y: 80, width: 100, height: 40 },
        content: { width: 200, height: 300 },
      });
      expect(result.maxHeight).toBe(200);
      expect(result.y).toBe(12);
    });

    it('shrinks into a room smaller than the minimum when the content is smaller still', () => {
      const result = position({
        boundary: { x: 12, y: 12, width: 376, height: 500 },
        anchor: { x: 150, y: 380, width: 100, height: 40 },
        content: { width: 200, height: 80 },
      });
      // below: 512 - 420 - 8 = 84, less than the minimum but enough
      expect(result.side).toBe('bottom');
      expect(result.maxHeight).toBe(84);
    });

    it('never gives the content more room than the boundary has, with the anchor outside it', () => {
      // A trigger scrolled 500 px above the screen, content taller than it
      const result = position({
        boundary: { x: 12, y: 59, width: 376, height: 700 },
        anchor: { x: 150, y: -500, width: 100, height: 40 },
        content: { width: 200, height: 900 },
      });
      expect(result.maxHeight).toBeLessThanOrEqual(700);
      expect(result.y).toBeGreaterThanOrEqual(59);
      expect(result.y + (result.maxHeight ?? 0)).toBeLessThanOrEqual(759);
    });

    it('leaves content that fits the rest of the room, so it can grow while open', () => {
      const below = position({ content: { width: 200, height: 120 } });
      expect(below.side).toBe('bottom');
      expect(below.maxHeight).toBe(440);

      // Above the anchor the content grows upward: its bottom edge stays
      const above = position({
        side: 'top',
        content: { width: 200, height: 120 },
      });
      const taller = position({
        side: 'top',
        content: { width: 200, height: 200 },
      });
      expect(above.maxHeight).toBe(280);
      expect(taller.side).toBe('top');
      expect(taller.y + 200).toBe(above.y + 120);
    });
  });

  describe('transform origin and arrow', () => {
    it('grows from the anchor on the edge that faces it', () => {
      expect(position({})).toMatchObject({ originX: 100, originY: 0 });
      expect(position({ side: 'top' })).toMatchObject({
        originX: 100,
        originY: 160,
      });
    });

    it('keeps the origin on the content when the anchor is beside it', () => {
      const result = position({
        anchor: { x: 0, y: 300, width: 10, height: 40 },
      });
      expect(result.x).toBe(12);
      expect(result.originX).toBe(0);
    });

    it('reports the anchor center along the edge for the arrow', () => {
      expect(position({ align: 'start' }).arrowOffset).toBe(50);
      expect(
        position({ side: 'left', content: { width: 100, height: 100 } })
          .arrowOffset
      ).toBe(50);
    });
  });

  describe('overlap', () => {
    it('puts the corner of the content on the corner of the anchor, with the offsets', () => {
      const result = position({
        overlap: true,
        anchor: { x: 60, y: 300, width: 200, height: 40 },
        content: { width: 212, height: 200 },
        offset: -12,
        alignOffset: -6,
      });
      expect(result).toMatchObject({ x: 54, y: 288 });
      expect(result.originY).toBe(32);
    });

    it('shifts up near the bottom and limits the height to the boundary', () => {
      const result = position({
        overlap: true,
        anchor: { x: 60, y: 700, width: 200, height: 40 },
        content: { width: 212, height: 900 },
        offset: 0,
      });
      expect(result.y).toBe(12);
      expect(result.maxHeight).toBe(776);
    });
  });
});

describe('getPopupBoundary', () => {
  const layer = { width: 400, height: 800 };

  it('subtracts the insets', () => {
    expect(
      getPopupBoundary({
        layer,
        insets: { top: 59, bottom: 34, left: 12, right: 12 },
      })
    ).toEqual({
      x: 12,
      y: 59,
      width: 376,
      height: 707,
    });
  });

  it('ends above the keyboard', () => {
    expect(
      getPopupBoundary({ layer, insets: { bottom: 34 }, keyboardTop: 500 })
        .height
    ).toBe(492);
  });

  it('ignores a keyboard below the layer', () => {
    expect(
      getPopupBoundary({ layer, insets: { bottom: 34 }, keyboardTop: 800 })
        .height
    ).toBe(766);
  });
});
