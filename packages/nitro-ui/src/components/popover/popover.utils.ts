import type { PopoverAlign, PopoverPlacement, PopoverRect } from './popover.types';

interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface PositionArgs {
  placement: PopoverPlacement;
  align: PopoverAlign;
  avoidCollisions: boolean;
  offset: number;
  alignOffset: number;
  trigger: PopoverRect;
  content: { width: number; height: number };
  window: { width: number; height: number };
  insets: Insets;
}

function alignAlong(
  align: PopoverAlign,
  start: number,
  triggerLength: number,
  contentLength: number,
  alignOffset: number,
  insetStart: number,
  insetEnd: number,
  windowLength: number
) {
  const position =
    align === 'start'
      ? start
      : align === 'end'
        ? start + triggerLength - contentLength
        : start + triggerLength / 2 - contentLength / 2;
  return Math.max(insetStart, Math.min(position + alignOffset, windowLength - contentLength - insetEnd));
}

/** When the aligned content still collides, move it to the side with room, or center it. */
function avoid(position: number, length: number, insetStart: number, insetEnd: number, windowLength: number) {
  if (position >= insetStart && position + length <= windowLength - insetEnd) return position;
  const spaceStart = position - insetStart;
  const spaceEnd = windowLength - insetEnd - (position + length);
  if (spaceStart > spaceEnd && spaceStart >= length) return insetStart;
  if (spaceEnd >= length) return windowLength - insetEnd - length;
  return Math.max(insetStart, (windowLength - length - insetEnd) / 2);
}

/** Space between the trigger and the window edge on a side, minus the offset. */
function spaceOn(side: PopoverPlacement, trigger: PopoverRect, offset: number, window: { width: number; height: number }, insets: Insets) {
  switch (side) {
    case 'top':
      return trigger.y - offset - insets.top;
    case 'bottom':
      return window.height - insets.bottom - (trigger.y + trigger.height + offset);
    case 'left':
      return trigger.x - offset - insets.left;
    case 'right':
      return window.width - insets.right - (trigger.x + trigger.width + offset);
  }
}

const OPPOSITE: Record<PopoverPlacement, PopoverPlacement> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * heroui-native's popover placement (use-relative-position.ts), in window coordinates, plus a
 * flip: when the content doesn't fit on the requested side and the opposite side has more room,
 * it opens there, so the clamp into the window covers as little of the trigger as possible
 * (none when it fits). Returns the side used.
 */
export function getContentPosition({
  placement: requested,
  align,
  avoidCollisions,
  offset,
  alignOffset,
  trigger,
  content,
  window,
  insets,
}: PositionArgs): { left: number; top: number; placement: PopoverPlacement } {
  const isVertical = requested === 'top' || requested === 'bottom';
  const length = isVertical ? content.height : content.width;
  const space = spaceOn(requested, trigger, offset, window, insets);
  const oppositeSpace = spaceOn(OPPOSITE[requested], trigger, offset, window, insets);
  const placement = avoidCollisions && space < length && oppositeSpace > space ? OPPOSITE[requested] : requested;

  if (isVertical) {
    const above = trigger.y - offset - content.height;
    const below = trigger.y + trigger.height + offset;
    let top = placement === 'top' ? above : below;
    if (avoidCollisions) {
      top =
        placement === 'top'
          ? Math.min(Math.max(insets.top, above), window.height - insets.bottom - content.height)
          : Math.min(window.height - insets.bottom - content.height, below);
    }
    let left = alignAlong(align, trigger.x, trigger.width, content.width, alignOffset, insets.left, insets.right, window.width);
    if (avoidCollisions) left = avoid(left, content.width, insets.left, insets.right, window.width);
    return { left, top, placement };
  }

  const before = trigger.x - offset - content.width;
  const after = trigger.x + trigger.width + offset;
  let left = placement === 'left' ? before : after;
  if (avoidCollisions) {
    left =
      placement === 'left'
        ? Math.min(Math.max(insets.left, before), window.width - insets.right - content.width)
        : Math.max(insets.left, Math.min(window.width - insets.right - content.width, after));
  }
  let top = alignAlong(align, trigger.y, trigger.height, content.height, alignOffset, insets.top, insets.bottom, window.height);
  if (avoidCollisions) top = avoid(top, content.height, insets.top, insets.bottom, window.height);
  return { left, top, placement };
}

/**
 * The tallest the content may be: the roomier of the two sides above and below the trigger for a
 * top or bottom placement, so it fits beside the trigger instead of covering it (landscape),
 * or the window height for a left or right one. heroui-native leaves this to the app.
 */
export function getMaxContentHeight({
  placement,
  avoidCollisions,
  offset,
  trigger,
  window,
  insets,
}: Pick<PositionArgs, 'placement' | 'avoidCollisions' | 'offset' | 'trigger' | 'window' | 'insets'>) {
  const windowHeight = window.height - insets.top - insets.bottom;
  if (placement === 'left' || placement === 'right') return windowHeight;
  const space = spaceOn(placement, trigger, offset, window, insets);
  if (!avoidCollisions) return Math.max(0, space);
  return Math.max(space, spaceOn(OPPOSITE[placement], trigger, offset, window, insets));
}

/** The content enters from (and leaves towards) the trigger, by up to 12 pt. */
export function getEnterTranslation(placement: PopoverPlacement, offset: number, max: number) {
  const distance = Math.min(offset, max);
  switch (placement) {
    case 'top':
      return { x: 0, y: distance };
    case 'bottom':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
  }
}
