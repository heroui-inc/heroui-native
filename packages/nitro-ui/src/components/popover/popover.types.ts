import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { CloseButtonProps } from '../close-button/close-button.types';

export type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';
export type PopoverAlign = 'start' | 'center' | 'end';

/** A rectangle in window coordinates */
export interface PopoverRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PopoverRootProps {
  children?: ReactNode;
  /** Open state, controlled. */
  isOpen?: boolean;
  /** Initial open state, uncontrolled. */
  isDefaultOpen?: boolean;
  /** Called when the popover asks to open or close (trigger, close button, overlay, Back). */
  onOpenChange?: (isOpen: boolean) => void;
}

export interface PopoverTriggerProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /**
   * Replaces the trigger's element: an element to merge the trigger's props into (its `onPress`
   * also opens the popover; the ref must reach a native view, which is measured), or a function
   * that gets the props and `{ isOpen, isDisabled }`.
   * @example <Popover.Trigger render={<Button variant="secondary" />}>Open</Popover.Trigger>
   */
  render?: RenderProp<PressableProps>;
  /** Stops the trigger from opening the popover. @default false */
  isDisabled?: boolean;
}

export interface PopoverPortalProps extends ViewProps {
  children?: ReactNode;
  /** The `PortalHost` to render into. @default 'root' (above everything) */
  hostName?: string;
}

export interface PopoverOverlayProps extends ViewProps {
  /** Closes the popover when pressed. @default true */
  closeOnPress?: boolean;
  /** Replaces the overlay's element; a function also gets `{ isOpen }`. */
  render?: RenderProp<PressableProps>;
}

export interface PopoverContentProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** Side of the trigger to open on. @default 'bottom' */
  placement?: PopoverPlacement;
  /** Alignment along the trigger. @default 'center' */
  align?: PopoverAlign;
  /** Keep the content inside the window (minus the safe area and 12 pt). @default true */
  avoidCollisions?: boolean;
  /** Distance from the trigger. @default 9 */
  offset?: number;
  /** Shift along the alignment axis. @default 0 */
  alignOffset?: number;
  /** `content-fit` (default), `trigger` (the trigger's width), `full`, or a number of points. */
  width?: number | 'content-fit' | 'trigger' | 'full';
  /** `false` or `'disabled'` shows and hides the content without animating. */
  animation?: boolean | 'disabled';
  /** Replaces the panel's element (the ref must reach a native view, which is measured and animated); a function also gets `{ isOpen }`. */
  render?: RenderProp<RenderViewProps>;
}

export type PopoverCloseProps = CloseButtonProps;
export type PopoverTitleProps = TextProps;
export type PopoverDescriptionProps = TextProps;

export interface PopoverArrowProps extends ViewProps {
  /** Arrow base length. @default 20 */
  width?: number;
  /** Fill color. @default the theme's `overlay` */
  fill?: ColorValue;
  /** Border color (match the content's border). @default none */
  stroke?: ColorValue;
  /** @default 1 */
  strokeWidth?: number;
  /** Overrides the content's placement. */
  placement?: PopoverPlacement;
}

export interface PopoverContextValue {
  isOpen: boolean;
  /** Open, or closed but still animating out */
  isPresent: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onExitComplete: () => void;
  /** The trigger in window coordinates, measured when the popover opens */
  triggerRect: PopoverRect | null;
  /** Measures the trigger (called before opening) */
  measureTrigger: () => void;
  trigger: { current: ViewRef | null };
}

export interface PopoverContentContextValue {
  placement: PopoverPlacement;
  /** The content's frame in window coordinates, once placed */
  contentRect: PopoverRect | null;
}

