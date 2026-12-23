import type { Ref } from 'react';
import type { GestureResponderEvent } from 'react-native';
import {
  HeroText,
  PopupOverlayBlurView,
  ThemeBackground,
} from '../../helpers/internal/components';
import { usePopupOverlayVariant } from '../../helpers/internal/hooks';
import {
  PopupDialogContent,
  PopupOverlay,
  PopupPortal,
  PopupRootProviders,
  PopupTrigger,
  usePopupState,
  usePopupSwipeValues,
} from '../../helpers/internal/popup';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import * as PopupPrimitives from '../../primitives/popup';
import { CloseButton } from '../close-button';
import { DISPLAY_NAME } from './dialog.constants';
import { dialogClassNames, dialogStyleSheet } from './dialog.styles';
import type {
  DialogCloseProps,
  DialogContentBackgroundProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogRootProps,
  DialogRootRef,
  DialogTitleProps,
  DialogTriggerProps,
} from './dialog.types';

/**
 * The state of the dialog this component is in: `isOpen`, `open()`,
 * `close()`, `toggle()`.
 */
const useDialog = usePopupState;

/**
 * The swipe of the dialog's content as shared values (`progress`,
 * `isDragging`), for backdrops that follow it.
 */
const useDialogAnimation = usePopupSwipeValues;

// --------------------------------------------------

function DialogRoot({
  ref,
  children,
  animation,
  ...props
}: DialogRootProps & { ref?: Ref<DialogRootRef> }) {
  return (
    <PopupRootProviders animation={animation}>
      <PopupPrimitives.Root ref={ref} presentation="dialog" {...props}>
        {children}
      </PopupPrimitives.Root>
    </PopupRootProviders>
  );
}

// --------------------------------------------------

function DialogTrigger(props: DialogTriggerProps) {
  return <PopupTrigger {...props} />;
}

// --------------------------------------------------

function DialogPortal({ className, ...props }: DialogPortalProps) {
  const portalClassName = dialogClassNames.portal({ className });

  return <PopupPortal className={portalClassName} {...props} />;
}

// --------------------------------------------------

function DialogOverlay({
  className,
  variant,
  blurViewProps,
  ...props
}: DialogOverlayProps) {
  const { progress, isDragging, isGestureReleaseAnimationRunning } =
    useDialogAnimation();

  const { resolvedVariant, isBlurVariant } = usePopupOverlayVariant(variant);

  const overlayClassName = dialogClassNames.overlay({
    variant: resolvedVariant,
    className,
  });

  return (
    <PopupOverlay
      className={overlayClassName}
      // The blur fades with the overlay and thins as the content is swiped
      // away
      underlay={
        isBlurVariant ? (
          <PopupOverlayBlurView
            progress={progress}
            isDragging={isDragging}
            isGestureReleaseAnimationRunning={isGestureReleaseAnimationRunning}
            blurViewProps={blurViewProps}
          />
        ) : null
      }
      {...props}
    />
  );
}

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the dialog
 * content. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
function DialogContentBackground({
  ref,
  className,
  ...props
}: DialogContentBackgroundProps & { ref?: Ref<ViewRef> }) {
  const contentBackgroundClassName = dialogClassNames.contentBackground({
    className,
  });

  return (
    <ThemeBackground
      ref={ref}
      className={contentBackgroundClassName}
      {...props}
    />
  );
}

// --------------------------------------------------

function DialogContent({
  className,
  children,
  background,
  ...props
}: DialogContentProps) {
  const store = PopupPrimitives.usePopupStore();

  const contentClassName = dialogClassNames.content({ className });

  /**
   * Background layer rendered behind the dialog content. `undefined`
   * falls back to the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <DialogContentBackground /> : background;

  return (
    <PopupDialogContent
      className={contentClassName}
      base={dialogStyleSheet.contentContainer}
      aria-labelledby={`${store.nativeID}_label`}
      aria-describedby={`${store.nativeID}_desc`}
      {...props}
    >
      {backgroundElement}
      {children}
    </PopupDialogContent>
  );
}

// --------------------------------------------------

function DialogClose({
  ref,
  onPress: onPressProp,
  ...props
}: DialogCloseProps & { ref?: Ref<PressableRef> }) {
  const store = PopupPrimitives.usePopupStore();

  const onPress = (event: GestureResponderEvent) => {
    store.close();
    if (typeof onPressProp === 'function') {
      onPressProp(event);
    }
  };

  return <CloseButton ref={ref} onPress={onPress} {...props} />;
}

// --------------------------------------------------

function DialogTitle({
  ref,
  className,
  children,
  ...props
}: DialogTitleProps & { ref?: Ref<TextRef> }) {
  const store = PopupPrimitives.usePopupStore();
  const titleClassName = dialogClassNames.label({ className });

  return (
    <HeroText
      ref={ref}
      role="heading"
      accessibilityRole="header"
      nativeID={`${store.nativeID}_label`}
      className={titleClassName}
      {...props}
    >
      {children}
    </HeroText>
  );
}

// --------------------------------------------------

function DialogDescription({
  ref,
  className,
  children,
  ...props
}: DialogDescriptionProps & { ref?: Ref<TextRef> }) {
  const store = PopupPrimitives.usePopupStore();

  const descriptionClassName = dialogClassNames.description({ className });

  return (
    <HeroText
      ref={ref}
      accessibilityRole="text"
      nativeID={`${store.nativeID}_desc`}
      className={descriptionClassName}
      {...props}
    >
      {children}
    </HeroText>
  );
}

// --------------------------------------------------

DialogRoot.displayName = DISPLAY_NAME.ROOT;
DialogTrigger.displayName = DISPLAY_NAME.TRIGGER;
DialogPortal.displayName = DISPLAY_NAME.PORTAL;
DialogOverlay.displayName = DISPLAY_NAME.OVERLAY;
DialogContent.displayName = DISPLAY_NAME.CONTENT;
DialogContentBackground.displayName = DISPLAY_NAME.CONTENT_BACKGROUND;
DialogClose.displayName = DISPLAY_NAME.CLOSE;
DialogTitle.displayName = DISPLAY_NAME.TITLE;
DialogDescription.displayName = DISPLAY_NAME.DESCRIPTION;

/**
 * Compound Dialog component with sub-components
 *
 * @component Dialog - Root: open state, `isDismissable` (outside press,
 * Android back, the accessibility escape gesture and the swipe) and
 * `animation="disable-all"`.
 *
 * @component Dialog.Trigger - Opens the dialog. Carries `data-open` and
 * `data-disabled`.
 *
 * @component Dialog.Portal - Renders the dialog above the app, centered by
 * default. It closes the dialog on an outside press.
 *
 * @component Dialog.Overlay - Optional backdrop, visual only: a dim color
 * or, with `variant="blur"`, a blur.
 *
 * @component Dialog.Content - The dialog card. It carries `data-open`, can
 * be swiped away and stays clear of the keyboard.
 *
 * @component Dialog.ContentBackground - Absolute-fill background container
 * behind the dialog content. With no children, the active library theme
 * decides the content (glass theme renders a blur layer). Replaceable via
 * the `background` prop on Dialog.Content.
 *
 * @component Dialog.Close - Close button for the dialog.
 *
 * @component Dialog.Title - The dialog title text, linked for
 * accessibility.
 *
 * @component Dialog.Description - The dialog description text, linked for
 * accessibility.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/dialog
 */
const Dialog = Object.assign(DialogRoot, {
  /** @optional Trigger element to open the dialog */
  Trigger: DialogTrigger,
  /** @optional Portal container for overlay and content */
  Portal: DialogPortal,
  /** @optional Background overlay */
  Overlay: DialogOverlay,
  /** @optional Main dialog content container */
  Content: DialogContent,
  /** @optional Theme-aware background container behind the dialog content */
  ContentBackground: DialogContentBackground,
  /** @optional Close button for the dialog */
  Close: DialogClose,
  /** @optional Dialog title text */
  Title: DialogTitle,
  /** @optional Dialog description text */
  Description: DialogDescription,
});

export { useDialog, useDialogAnimation };
export default Dialog;
