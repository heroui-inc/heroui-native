/**
 * Positioner of anchored popup content: a pure function, no React Native.
 *
 * The steps follow Floating UI's order: offset, flip, shift, size, then the
 * transform origin and the arrow. All rectangles are in the coordinates of
 * the popup's layer.
 */

export type PopupSide = 'top' | 'bottom' | 'left' | 'right';

export type PopupAlign = 'start' | 'center' | 'end';

export interface PopupRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PopupSize {
  width: number;
  height: number;
}

export interface PopupPositionInput {
  /** The trigger (or a custom anchor) */
  anchor: PopupRect;
  /** The content's size when nothing limits it */
  content: PopupSize;
  /**
   * Where the content may be: the layer minus safe area, `insets` and the
   * part the keyboard covers
   */
  boundary: PopupRect;
  /** The preferred side of the anchor */
  side: PopupSide;
  align: PopupAlign;
  /** Distance from the anchor */
  offset: number;
  /** Distance along the anchor's edge */
  alignOffset: number;
  /** Flip, shift and limit the size to stay inside `boundary` */
  avoidCollisions: boolean;
  isRTL: boolean;
  /**
   * The least room worth shrinking into. With less on both sides, the
   * content covers its anchor instead of becoming a sliver.
   * @default 132
   */
  minMainSize?: number;
  /**
   * Places the content's corner on the anchor's corner (plus the offsets)
   * instead of beside the anchor: a sub-menu card over its trigger row.
   */
  overlap?: boolean;
  /**
   * With `overlap`: the content's left edge, in place of the anchor's (a
   * sub-menu card lines up with the card it opens from)
   */
  overlapX?: number;
}

export interface PopupPosition {
  x: number;
  y: number;
  /** The side the content ended on, after a flip */
  side: PopupSide;
  align: PopupAlign;
  /**
   * Room for the content at this position: how large it may be, and so how
   * far it may grow while it is open. `undefined` without collision
   * handling.
   */
  maxWidth: number | undefined;
  maxHeight: number | undefined;
  /** Where the content grows from, in its own coordinates: the anchor */
  originX: number;
  originY: number;
  /** The anchor's center along the content's edge, in content coordinates */
  arrowOffset: number;
}

/** About three menu rows */
export const DEFAULT_MIN_MAIN_SIZE = 132;

function clamp(value: number, min: number, max: number) {
  // A content larger than its boundary keeps its start edge inside
  return Math.max(min, Math.min(value, Math.max(min, max)));
}

const OPPOSITE: Record<PopupSide, PopupSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

function isVertical(side: PopupSide) {
  return side === 'top' || side === 'bottom';
}

/** Room between the anchor and the boundary's edge on one side */
function getRoom(
  side: PopupSide,
  anchor: PopupRect,
  boundary: PopupRect,
  offset: number
) {
  switch (side) {
    case 'top':
      return anchor.y - offset - boundary.y;
    case 'bottom':
      return boundary.y + boundary.height - (anchor.y + anchor.height + offset);
    case 'left':
      return anchor.x - offset - boundary.x;
    case 'right':
      return boundary.x + boundary.width - (anchor.x + anchor.width + offset);
  }
}

/** Position along the anchor's edge for an alignment */
function getAligned(
  align: PopupAlign,
  anchorStart: number,
  anchorSize: number,
  contentSize: number,
  alignOffset: number
) {
  switch (align) {
    case 'start':
      return anchorStart + alignOffset;
    case 'center':
      return anchorStart + anchorSize / 2 - contentSize / 2 + alignOffset;
    case 'end':
      return anchorStart + anchorSize - contentSize + alignOffset;
  }
}

export function computePopupPosition(input: PopupPositionInput): PopupPosition {
  const {
    anchor,
    content,
    boundary,
    align,
    offset,
    alignOffset,
    avoidCollisions,
    isRTL,
    minMainSize = DEFAULT_MIN_MAIN_SIZE,
    overlap = false,
    overlapX,
  } = input;

  const boundaryRight = boundary.x + boundary.width;
  const boundaryBottom = boundary.y + boundary.height;
  const anchorCenterX = anchor.x + anchor.width / 2;
  const anchorCenterY = anchor.y + anchor.height / 2;

  // A sub-menu card: its corner goes on the anchor's corner, then it is
  // shifted and limited like any other content
  if (overlap) {
    const width = avoidCollisions
      ? Math.min(content.width, boundary.width)
      : content.width;
    const height = avoidCollisions
      ? Math.min(content.height, boundary.height)
      : content.height;
    let x =
      overlapX !== undefined
        ? overlapX
        : isRTL
          ? anchor.x + anchor.width - width - alignOffset
          : anchor.x + alignOffset;
    let y = anchor.y + offset;
    if (avoidCollisions) {
      x = clamp(x, boundary.x, boundaryRight - width);
      y = clamp(y, boundary.y, boundaryBottom - height);
    }
    return {
      x,
      y,
      side: 'bottom',
      align,
      maxWidth: avoidCollisions ? boundary.width : undefined,
      maxHeight: avoidCollisions ? boundary.height : undefined,
      originX: clamp(anchorCenterX - x, 0, width),
      originY: clamp(anchorCenterY - y, 0, height),
      arrowOffset: clamp(anchorCenterX - x, 0, width),
    };
  }

  let side = input.side;
  const vertical = isVertical(side);
  const contentMain = vertical ? content.height : content.width;
  const boundaryMain = vertical ? boundary.height : boundary.width;

  let mainSize = contentMain;
  // How far the content may grow on its main axis where it is placed
  let mainRoom: number | undefined;

  if (avoidCollisions) {
    // Flip: the other side when the content fits there, else the roomier one
    const room = getRoom(side, anchor, boundary, offset);
    if (contentMain > room) {
      const oppositeRoom = getRoom(OPPOSITE[side], anchor, boundary, offset);
      if (oppositeRoom >= contentMain || oppositeRoom > room) {
        side = OPPOSITE[side];
      }
    }

    // Size: shrink into the room on that side, unless what is left is not
    // worth it: then the content covers its anchor
    const available = getRoom(side, anchor, boundary, offset);
    if (contentMain <= available) {
      // It fits, and may grow into the rest of the room while it is open
      mainSize = contentMain;
      mainRoom = available;
    } else if (available >= Math.min(minMainSize, contentMain)) {
      mainSize = available;
      mainRoom = available;
    } else {
      mainSize = Math.min(contentMain, boundaryMain);
      mainRoom = boundaryMain;
    }
    // An anchor outside the boundary (a trigger scrolled off screen or
    // under the keyboard) has more room on its side than there is on
    // screen: the content is never larger than the boundary
    mainRoom = Math.min(mainRoom, boundaryMain);
    mainSize = Math.min(mainSize, mainRoom);
  }

  const width = vertical
    ? avoidCollisions
      ? Math.min(content.width, boundary.width)
      : content.width
    : mainSize;
  const height = vertical
    ? mainSize
    : avoidCollisions
      ? Math.min(content.height, boundary.height)
      : content.height;

  let x: number;
  let y: number;

  if (vertical) {
    y =
      side === 'bottom'
        ? anchor.y + anchor.height + offset
        : anchor.y - offset - height;
    // In RTL the logical start edge is on the right
    const physicalAlign: PopupAlign =
      isRTL && align !== 'center'
        ? align === 'start'
          ? 'end'
          : 'start'
        : align;
    x = getAligned(
      physicalAlign,
      anchor.x,
      anchor.width,
      width,
      isRTL ? -alignOffset : alignOffset
    );
  } else {
    x =
      side === 'right'
        ? anchor.x + anchor.width + offset
        : anchor.x - offset - width;
    y = getAligned(align, anchor.y, anchor.height, height, alignOffset);
  }

  // Shift: stay inside the boundary on both axes
  if (avoidCollisions) {
    x = clamp(x, boundary.x, boundaryRight - width);
    y = clamp(y, boundary.y, boundaryBottom - height);
  }

  const originX = vertical
    ? clamp(anchorCenterX - x, 0, width)
    : side === 'right'
      ? 0
      : width;
  const originY = vertical
    ? side === 'bottom'
      ? 0
      : height
    : clamp(anchorCenterY - y, 0, height);

  return {
    x,
    y,
    side,
    align,
    maxWidth: avoidCollisions
      ? vertical
        ? boundary.width
        : mainRoom
      : vertical
        ? boundary.width
        : undefined,
    maxHeight: avoidCollisions
      ? vertical
        ? mainRoom
        : boundary.height
      : undefined,
    originX,
    originY,
    arrowOffset: vertical ? anchorCenterX - x : anchorCenterY - y,
  };
}

/**
 * The rectangle the content may use: the layer, minus `insets`, minus what
 * the keyboard covers. `keyboardTop` is in layer coordinates; the overlap
 * (not the keyboard's height) is subtracted, so a layer that already ends
 * above the keyboard loses nothing.
 */
export function getPopupBoundary(options: {
  layer: PopupSize;
  insets?: { top?: number; bottom?: number; left?: number; right?: number };
  keyboardTop?: number;
  /** Space kept between the content and the keyboard */
  keyboardGap?: number;
}): PopupRect {
  const { layer, insets, keyboardTop, keyboardGap = 8 } = options;
  const top = insets?.top ?? 0;
  const left = insets?.left ?? 0;
  const right = layer.width - (insets?.right ?? 0);
  let bottom = layer.height - (insets?.bottom ?? 0);
  if (keyboardTop !== undefined && keyboardTop < layer.height) {
    bottom = Math.min(bottom, keyboardTop - keyboardGap);
  }
  return {
    x: left,
    y: top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}
