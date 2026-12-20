import type { ReactNode } from 'react';
import type { TextProps, ViewProps } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type {
  PopupDialogContentProps,
  PopupOverlayAnimation,
  PopupPresenceAnimation,
  PopupState,
  PopupStyledOverlayProps,
  PopupStyledPortalProps,
  PopupStyledTriggerProps,
  PopupSwipeValues,
  PopupTriggerAnimation,
} from '../../helpers/internal/popup';
import type {
  PopupOverlayBlurViewProps,
  PopupOverlayVariant,
} from '../../helpers/internal/types';
import type {
  PopupRootProps,
  PopupRootRef,
  PopupTriggerRef,
} from '../../primitives/popup';
import type { CloseButtonProps } from '../close-button/close-button.types';

/**
 * Dialog Content Background component props
 */
export type DialogContentBackgroundProps = ViewProps & {
  /**
   * Additional CSS classes for the content background
   */
  className?: string;
};

/**
 * Ref type for the Dialog Trigger component
 */
export type DialogTriggerRef = PopupTriggerRef;

/**
 * The swipe of the dialog's content as shared values, see
 * {@link PopupSwipeValues}
 */
export type DialogAnimationContextValue = PopupSwipeValues;

/**
 * Ref of `Dialog`: its view, with `open()`, `close()`, `toggle()` and
 * `isOpen()` to control the dialog from outside its tree
 */
export type DialogRootRef = PopupRootRef;

/**
 * Dialog Root component props
 */
export interface DialogRootProps
  extends Omit<PopupRootProps, 'presentation' | 'outsideClosesRoot'> {
  /**
   * The content of the dialog
   */
  children?: ReactNode;
  /**
   * `'disable-all'` turns motion off for the dialog and every part inside
   * it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Dialog Trigger component props. The trigger carries `data-open` and
 * `data-disabled`.
 */
export interface DialogTriggerProps extends PopupStyledTriggerProps {}

/**
 * Dialog Portal component props
 */
export interface DialogPortalProps extends PopupStyledPortalProps {}

/**
 * Motion of the dialog overlay's fade, see {@link PopupOverlayAnimation}
 */
export type DialogOverlayAnimation = PopupOverlayAnimation;

/**
 * Visual variant of the dialog overlay.
 * - `default`: solid backdrop driven by the `--color-backdrop` token
 * - `blur`: iOS-only blur backdrop rendered with expo-blur
 */
export type DialogOverlayVariant = PopupOverlayVariant;

/**
 * Props forwarded to the internal BlurView rendered by the `blur` variant.
 * `intensity` is treated as the maximum (animated) blur intensity.
 */
export type DialogOverlayBlurViewProps = PopupOverlayBlurViewProps;

/**
 * Dialog Overlay component props. The overlay is visual only: the dialog
 * closes on an outside press with or without it, unless the dialog sets
 * `isDismissable={false}`.
 */
export interface DialogOverlayProps extends PopupStyledOverlayProps {
  /**
   * Motion of the overlay's fade
   */
  animation?: DialogOverlayAnimation;
  /**
   * Visual variant of the overlay
   * @default 'blur' when the library theme is `glass`, otherwise 'default'
   */
  variant?: DialogOverlayVariant;
  /**
   * Props forwarded to the BlurView rendered by the `blur` variant
   */
  blurViewProps?: DialogOverlayBlurViewProps;
}

/**
 * Motion of the dialog content, see {@link PopupPresenceAnimation}
 */
export type DialogContentAnimation = PopupPresenceAnimation;

/**
 * Dialog Content component props
 */
export interface DialogContentProps
  extends Omit<PopupDialogContentProps, 'base'> {
  /**
   * Background layer rendered behind the content. Defaults to
   * `<Dialog.ContentBackground />`, which follows the library theme;
   * `null` removes it.
   */
  background?: ReactNode;
  /**
   * Motion of the content's entrance and exit. The content carries
   * `data-open`: `data-[open=false]:` classes are its hidden look.
   */
  animation?: DialogContentAnimation;
}

/**
 * Dialog Close component props
 */
export type DialogCloseProps = CloseButtonProps;

/**
 * Dialog Title component props
 */
export interface DialogTitleProps extends TextProps {
  /**
   * Additional CSS classes for the dialog title
   */
  className?: string;
}

/**
 * Dialog Description component props
 */
export interface DialogDescriptionProps extends TextProps {
  /**
   * Additional CSS classes for the dialog description
   */
  className?: string;
}

/**
 * Return type for the useDialog hook
 */
export type UseDialogReturn = PopupState;

/**
 * Return type for the useDialogAnimation hook: the swipe of the content
 */
export type UseDialogAnimationReturn = PopupSwipeValues;

/**
 * Motion of the dialog trigger's own state changes
 */
export type DialogTriggerAnimation = PopupTriggerAnimation;
