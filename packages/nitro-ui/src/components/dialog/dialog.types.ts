import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type { ReactNode } from 'react';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { CloseButtonProps } from '../close-button/close-button.types';

export interface DialogRootProps {
  children?: ReactNode;
  /** Open state, controlled. */
  isOpen?: boolean;
  /** Initial open state, uncontrolled. */
  isDefaultOpen?: boolean;
  /** Called when the dialog asks to open or close (trigger, close button, backdrop, swipe, Back). */
  onOpenChange?: (isOpen: boolean) => void;
}

export interface DialogTriggerProps extends ViewProps {
  children?: ReactNode;
  /**
   * Replaces the trigger's element: an element to merge the trigger's props into (its `onPress`
   * also opens the dialog), or a function that gets the props and `{ isOpen }`.
   * @example <Dialog.Trigger render={<Button variant="secondary" />}>Open</Dialog.Trigger>
   */
  render?: RenderProp<PressableProps>;
}

export interface DialogPortalProps extends ViewProps {
  children?: ReactNode;
  /** The `PortalHost` to render into. @default 'root' (above everything) */
  hostName?: string;
}

export interface DialogOverlayProps extends ViewProps {
  /** `blur` leaves the backdrop transparent for a blur layer drawn behind it. */
  variant?: 'default' | 'blur';
  /** Closes the dialog when the backdrop is pressed. @default true */
  closeOnPress?: boolean;
  /** Replaces the backdrop's element; a function also gets `{ isOpen }`. */
  render?: RenderProp<PressableProps>;
}

export interface DialogContentProps extends ViewProps {
  children?: ReactNode;
  /** Swipe the content down to dismiss. @default true */
  isSwipeable?: boolean;
  /** Replaces the panel's element (the ref must reach a native view, which is animated); a function also gets `{ isOpen }`. */
  render?: RenderProp<RenderViewProps>;
}

export type DialogCloseProps = CloseButtonProps;

export type DialogTitleProps = TextProps;

export type DialogDescriptionProps = TextProps;

/** A value the overlay and content share while the content is dragged: 0 hidden, 1 open, 2 swiped away. */
export interface DialogProgress {
  get(): number;
  set(value: number): void;
  subscribe(listener: (value: number) => void): () => void;
}

export interface DialogContextValue {
  isOpen: boolean;
  /** Open, or closed but still animating out: the layer stays until the content's exit ends. */
  isPresent: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The content's exit animation has finished; the layer can go. */
  onExitComplete: () => void;
  progress: DialogProgress;
}

