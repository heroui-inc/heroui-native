import { useMemo, type ReactNode, type Ref } from 'react';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { HeroText, ThemeBackground } from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import {
  omitPositionerProps,
  PopupAnchoredContent,
  PopupDialogContent,
  PopupOverlay,
  PopupPortal,
  PopupRootProviders,
  PopupTrigger,
  usePopupState,
  usePopupSwipeValues,
} from '../../helpers/internal/popup';
import { useSignal } from '../../helpers/internal/store';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import type { PopupPositionerOptions } from '../../primitives/popup';
import * as PopupPrimitives from '../../primitives/popup';
import { CloseButton } from '../close-button';
import { ArrowSvg } from './arrow-svg';
import {
  DEFAULT_ALIGN_OFFSET,
  DEFAULT_INSETS,
  DEFAULT_OFFSET,
  DISPLAY_NAME,
} from './popover.constants';
import { popoverClassNames, popoverStyleSheet } from './popover.styles';
import type {
  PopoverArrowProps,
  PopoverCloseProps,
  PopoverContentBackgroundProps,
  PopoverContentBottomSheetProps,
  PopoverContentDialogProps,
  PopoverContentProps,
  PopoverDescriptionProps,
  PopoverOverlayProps,
  PopoverPortalProps,
  PopoverRootProps,
  PopoverRootRef,
  PopoverTitleProps,
  PopoverTriggerProps,
} from './popover.types';

/**
 * The state of the popover this component is in: `isOpen`, `open()`,
 * `close()`, `toggle()`, and the side its content ended on.
 */
const usePopover = usePopupState;

/**
 * The swipe of the popover's content in the dialog presentation, as shared
 * values (`progress`, `isDragging`)
 */
const usePopoverAnimation = usePopupSwipeValues;

/**
 * The arrow takes its fill and stroke from classes (`fillClassName`,
 * `strokeClassName`): an `accent-*` class becomes the color. An explicit
 * `fill` / `stroke` wins.
 */
const StyledArrowSvg = withUniwind(ArrowSvg, {
  fill: { fromClassName: 'fillClassName', styleProperty: 'accentColor' },
  stroke: { fromClassName: 'strokeClassName', styleProperty: 'accentColor' },
});

/** The content's own props, without the groups of the other presentations */
type PopoverContentCardProps = Omit<
  PopoverContentProps,
  'dialogProps' | 'bottomSheetProps' | 'presentation'
> & { ref?: Ref<ViewRef> };

/** Closest the arrow gets to the content's corners */
const ARROW_EDGE_INSET = 12;

// --------------------------------------------------

function PopoverRoot({
  ref,
  children,
  animation,
  ...props
}: PopoverRootProps & { ref?: Ref<PopoverRootRef> }) {
  return (
    <PopupRootProviders animation={animation}>
      <PopupPrimitives.Root ref={ref} {...props}>
        {children}
      </PopupPrimitives.Root>
    </PopupRootProviders>
  );
}

// --------------------------------------------------

function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  const triggerClassName = popoverClassNames.trigger({
    isStandalone: !props.render,
    className,
  });

  return <PopupTrigger className={triggerClassName} {...props} />;
}

// --------------------------------------------------

function PopoverPortal({ className, ...props }: PopoverPortalProps) {
  const store = PopupPrimitives.usePopupStore();
  const presentation = useSignal(store.config, (config) => config.presentation);

  const portalClassName = popoverClassNames.portal({
    isDialog: presentation === 'dialog',
    className,
  });

  return <PopupPortal className={portalClassName} {...props} />;
}

// --------------------------------------------------

function PopoverOverlay({ className, ...props }: PopoverOverlayProps) {
  const overlayClassName = popoverClassNames.overlay({ className });

  return <PopupOverlay className={overlayClassName} {...props} />;
}

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the popover
 * content. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
function PopoverContentBackground({
  ref,
  className,
  ...props
}: PopoverContentBackgroundProps & { ref?: Ref<ViewRef> }) {
  const contentBackgroundClassName = popoverClassNames.contentBackground({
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

function PopoverContentPopover({
  ref,
  placement = 'bottom',
  align = 'center',
  offset = DEFAULT_OFFSET,
  alignOffset = DEFAULT_ALIGN_OFFSET,
  insets: insetsProp,
  className,
  children,
  background,
  ...props
}: PopoverContentCardProps) {
  const safeAreaInsets = useSafeAreaInsets();

  const insets = useMemo(
    () =>
      insetsProp ?? {
        top: DEFAULT_INSETS.top + safeAreaInsets.top,
        bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
        left: DEFAULT_INSETS.left + safeAreaInsets.left,
        right: DEFAULT_INSETS.right + safeAreaInsets.right,
      },
    [insetsProp, safeAreaInsets]
  );

  const contentClassName = popoverClassNames.content({ className });

  /**
   * Background layer rendered behind the popover content. `undefined`
   * falls back to the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <PopoverContentBackground /> : background;

  return (
    <PopupAnchoredContent
      ref={ref}
      role="dialog"
      placement={placement}
      align={align}
      offset={offset}
      alignOffset={alignOffset}
      insets={insets}
      className={contentClassName}
      base={popoverStyleSheet.contentContainer}
      // The arrow reaches out of the content
      hasOverflowingParts
      {...props}
    >
      {backgroundElement}
      {children}
    </PopupAnchoredContent>
  );
}

// --------------------------------------------------

function PopoverContentDialog({
  className,
  children,
  background,
  ...props
}: Omit<PopoverContentCardProps, keyof PopupPositionerOptions> &
  PopoverContentDialogProps) {
  const contentClassName = popoverClassNames.content({ className });

  const backgroundElement =
    background === undefined ? <PopoverContentBackground /> : background;

  return (
    <PopupDialogContent
      className={contentClassName}
      base={popoverStyleSheet.contentContainer}
      {...props}
    >
      {backgroundElement}
      {children}
    </PopupDialogContent>
  );
}

// --------------------------------------------------

function PopoverContentBottomSheet({
  children,
  ...props
}: PopoverContentBottomSheetProps & { children?: ReactNode }) {
  const { isOpen, onOpenChange } = usePopover();

  return (
    <PopupSheetContent isOpen={isOpen} onOpenChange={onOpenChange} {...props}>
      {children}
    </PopupSheetContent>
  );
}

// --------------------------------------------------

/**
 * The content, as the presentation set on `Popover` shows it. Its own props
 * are those of the popover presentation; `dialogProps` and `bottomSheetProps`
 * hold what only the other two take.
 */
function PopoverContent({
  dialogProps,
  bottomSheetProps,
  presentation: _presentation,
  ...props
}: PopoverContentProps & { ref?: Ref<ViewRef> }) {
  const store = PopupPrimitives.usePopupStore();
  const presentation = useSignal(store.config, (config) => config.presentation);

  if (presentation === 'bottom-sheet') {
    return (
      <PopoverContentBottomSheet {...bottomSheetProps}>
        {props.children}
      </PopoverContentBottomSheet>
    );
  }

  if (presentation === 'dialog') {
    return (
      <PopoverContentDialog {...omitPositionerProps(props)} {...dialogProps} />
    );
  }

  return <PopoverContentPopover {...props} />;
}

// --------------------------------------------------

function PopoverClose({
  ref,
  onPress: onPressProp,
  ...props
}: PopoverCloseProps & { ref?: Ref<PressableRef> }) {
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

function PopoverTitle({
  ref,
  className,
  children,
  ...props
}: PopoverTitleProps & { ref?: Ref<TextRef> }) {
  const titleClassName = popoverClassNames.label({ className });

  return (
    <HeroText
      ref={ref}
      role="heading"
      accessibilityRole="header"
      className={titleClassName}
      {...props}
    >
      {children}
    </HeroText>
  );
}

// --------------------------------------------------

function PopoverDescription({
  ref,
  className,
  children,
  ...props
}: PopoverDescriptionProps & { ref?: Ref<TextRef> }) {
  const descriptionClassName = popoverClassNames.description({ className });

  return (
    <HeroText
      ref={ref}
      accessibilityRole="text"
      className={descriptionClassName}
      {...props}
    >
      {children}
    </HeroText>
  );
}

// --------------------------------------------------

function PopoverArrow({
  ref,
  children,
  style,
  className,
  height = 12,
  width = 20,
  fill,
  stroke,
  fillClassName,
  strokeClassName,
  strokeWidth = 1,
  placement: placementProp,
  strokeBaselineInset = 1,
}: PopoverArrowProps & { ref?: Ref<ViewRef> }) {
  const store = PopupPrimitives.usePopupStore();
  const position = useSignal(store.position);
  const contentRect = useSignal(store.contentRect);

  const arrowClassName = popoverClassNames.arrow({ className });

  if (!position || !contentRect) {
    return null;
  }

  // The side the content is on, after a flip
  const placement = placementProp ?? position.side;
  const isVertical = placement === 'top' || placement === 'bottom';

  // Along the content's edge, pointing at the trigger's center
  const edgeLength = isVertical ? contentRect.width : contentRect.height;
  const along = Math.min(
    Math.max(ARROW_EDGE_INSET, position.arrowOffset - width / 2),
    Math.max(ARROW_EDGE_INSET, edgeLength - width - ARROW_EDGE_INSET)
  );
  const outside = -height + strokeBaselineInset;

  const arrowPositionStyle: StyleProp<ViewStyle> = { position: 'absolute' };
  switch (placement) {
    case 'top':
      Object.assign(arrowPositionStyle, { bottom: outside, left: along });
      break;
    case 'bottom':
      Object.assign(arrowPositionStyle, { top: outside, left: along });
      break;
    case 'left':
      Object.assign(arrowPositionStyle, { right: outside, top: along });
      break;
    case 'right':
      Object.assign(arrowPositionStyle, { left: outside, top: along });
      break;
  }

  return (
    <Animated.View
      ref={ref}
      className={arrowClassName}
      style={[arrowPositionStyle, style]}
      pointerEvents="none"
    >
      {children ? (
        children
      ) : (
        <StyledArrowSvg
          width={width}
          height={height}
          placement={placement}
          // An empty color falls back to the class, as before. With no
          // stroke color from either, the arrow has no stroke
          fill={fill || undefined}
          stroke={stroke || undefined}
          fillClassName={popoverClassNames.arrowFill({
            className: fillClassName,
          })}
          strokeClassName={popoverClassNames.arrowStroke({
            className: strokeClassName,
          })}
          strokeWidth={strokeWidth}
        />
      )}
    </Animated.View>
  );
}

// --------------------------------------------------

PopoverRoot.displayName = DISPLAY_NAME.ROOT;
PopoverTrigger.displayName = DISPLAY_NAME.TRIGGER;
PopoverPortal.displayName = DISPLAY_NAME.PORTAL;
PopoverOverlay.displayName = DISPLAY_NAME.OVERLAY;
PopoverContent.displayName = DISPLAY_NAME.CONTENT;
PopoverContentBackground.displayName = DISPLAY_NAME.CONTENT_BACKGROUND;
PopoverClose.displayName = DISPLAY_NAME.CLOSE;
PopoverTitle.displayName = DISPLAY_NAME.TITLE;
PopoverDescription.displayName = DISPLAY_NAME.DESCRIPTION;
PopoverArrow.displayName = DISPLAY_NAME.ARROW;

/**
 * Compound Popover component with sub-components
 *
 * @component Popover - Root: open state, `presentation` (`popover`, `dialog`,
 * `bottom-sheet`), `isDismissable`, and `animation="disable-all"`.
 *
 * @component Popover.Trigger - Opens and closes the popover. It carries
 * `data-open` and scales down while the popover is open.
 *
 * @component Popover.Portal - Renders the popover above the app. It closes
 * the popover on an outside press.
 *
 * @component Popover.Overlay - Optional backdrop, visual only.
 *
 * @component Popover.Content - The content: anchored to the trigger, kept
 * on screen and above the keyboard. It carries `data-open`, `data-side`
 * and `data-align`.
 *
 * @component Popover.ContentBackground - Background layer behind the
 * content, chosen by the library theme by default.
 *
 * @component Popover.Arrow - Arrow that points at the trigger.
 *
 * @component Popover.Close - Close button.
 *
 * @component Popover.Title - Title of the content.
 *
 * @component Popover.Description - Description of the content.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/popover
 */
const Popover = Object.assign(PopoverRoot, {
  Trigger: PopoverTrigger,
  Portal: PopoverPortal,
  Overlay: PopoverOverlay,
  Content: PopoverContent,
  ContentBackground: PopoverContentBackground,
  Arrow: PopoverArrow,
  Close: PopoverClose,
  Title: PopoverTitle,
  Description: PopoverDescription,
});

export { usePopover, usePopoverAnimation };
export default Popover;
