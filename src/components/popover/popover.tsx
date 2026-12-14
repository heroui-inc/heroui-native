import { createContext, forwardRef, use, useMemo } from 'react';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { cn } from '../../helpers/external/utils';
import {
  HeroText,
  isFullWindow,
  OverlayLayer,
  ThemeBackground,
} from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import { AnimationSettingsProvider } from '../../helpers/internal/contexts';
import {
  usePopupOverlayAnimation,
  usePopupPopoverContentMotion,
  usePopupRootAnimation,
} from '../../helpers/internal/hooks';
import { createMotionComponent } from '../../helpers/internal/motion';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as PopoverPrimitives from '../../primitives/popover';
import * as PopoverPrimitivesTypes from '../../primitives/popover/popover.types';
import { useIsInPortalScope } from '../../primitives/portal/portal';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
import { CloseButton } from '../close-button';
import { ArrowSvg } from './arrow-svg';
import {
  PopoverAnimationProvider,
  usePopoverAnimation,
} from './popover.animation';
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
  PopoverContentContextValue,
  PopoverContentPopoverProps,
  PopoverContentProps,
  PopoverDescriptionProps,
  PopoverOverlayProps,
  PopoverPortalProps,
  PopoverRootProps,
  PopoverTitleProps,
  PopoverTriggerProps,
} from './popover.types';

const AnimatedOverlay = Animated.createAnimatedComponent(
  PopoverPrimitives.Overlay
);

const AnimatedContent = Animated.createAnimatedComponent(
  PopoverPrimitives.Content
);

/**
 * The content resolves `className` before Reanimated sees the style, so its
 * `data-ready` looks (hidden while placed, shown once on screen) run as a
 * CSS transition: the default entrance.
 */
const MotionContent = createMotionComponent(PopoverPrimitives.Content);

/**
 * A custom `entering` plays on mount, once the content is placed (the hidden
 * probe measures the placed look too)
 */
const PLACED = toDataAttributes({ ready: true });

const usePopover = PopoverPrimitives.useRootContext;

/**
 * The arrow takes its fill and stroke from classes (`fillClassName`,
 * `strokeClassName`): an `accent-*` class becomes the color. An explicit
 * `fill` / `stroke` wins.
 */
const StyledArrowSvg = withUniwind(ArrowSvg, {
  fill: { fromClassName: 'fillClassName', styleProperty: 'accentColor' },
  stroke: { fromClassName: 'strokeClassName', styleProperty: 'accentColor' },
});

const PopoverContentContext = createContext<PopoverContentContextValue>({
  placement: undefined,
});

// --------------------------------------------------

const PopoverRoot = forwardRef<
  PopoverPrimitivesTypes.RootRef,
  PopoverRootProps
>(
  (
    {
      children,
      isOpen: isOpenProp,
      isDefaultOpen,
      onOpenChange: onOpenChangeProp,
      presentation = 'popover',
      animation,
      ...props
    },
    ref
  ) => {
    const { isAllAnimationsDisabled, progress, isDragging } =
      usePopupRootAnimation({
        animation,
      });

    const animationContextValue = useMemo(
      () => ({
        progress,
        isDragging,
      }),
      [progress, isDragging]
    );

    const animationSettingsContextValue = useMemo(
      () => ({
        isAllAnimationsDisabled,
      }),
      [isAllAnimationsDisabled]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <PopoverAnimationProvider value={animationContextValue}>
          <PopoverPrimitives.Root
            ref={ref}
            presentation={presentation}
            isOpen={isOpenProp}
            isDefaultOpen={isDefaultOpen}
            onOpenChange={onOpenChangeProp}
            {...props}
          >
            {children}
          </PopoverPrimitives.Root>
        </PopoverAnimationProvider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const PopoverTrigger = forwardRef<
  PopoverPrimitivesTypes.TriggerRef,
  PopoverTriggerProps
>((props, ref) => {
  const { isOpen, isDisabled: isRootDisabled } = usePopover();

  return (
    <PopoverPrimitives.Trigger
      ref={ref}
      {...props}
      {...toDataAttributes({
        open: isOpen,
        // The root disables every trigger; a trigger can only add to it
        disabled: Boolean(props.isDisabled || isRootDisabled),
      })}
    />
  );
});

// --------------------------------------------------

const PopoverPortal = ({
  className,
  children,
  hostName,
  fullWindow = false,
  ...props
}: PopoverPortalProps) => {
  const { presentation } = usePopover();
  const isInPortalScope = useIsInPortalScope() && hostName === undefined;

  const portalClassName = popoverClassNames.portal({ className });

  /**
   * The bottom sheet presents natively above everything, so it renders in
   * place: no portal and no overlay layer.
   */
  if (presentation === 'bottom-sheet') {
    return (
      <PopoverPrimitives.Portal hostName={hostName} {...props}>
        {children}
      </PopoverPrimitives.Portal>
    );
  }

  return (
    <PopoverPrimitives.Portal
      hostName={hostName}
      inPlace={isFullWindow(fullWindow)}
      {...props}
    >
      <OverlayLayer fullWindow={fullWindow} isInPortalScope={isInPortalScope}>
        <View className={portalClassName} pointerEvents="box-none">
          {children}
        </View>
      </OverlayLayer>
    </PopoverPrimitives.Portal>
  );
};

// --------------------------------------------------

const PopoverOverlay = forwardRef<
  PopoverPrimitivesTypes.OverlayRef,
  PopoverOverlayProps
>(({ className, style, animation, ...props }, ref) => {
  const { isOpen, presentation } = usePopover();

  const overlayClassName = popoverClassNames.overlay({ className });

  const { rContainerStyle, entering, exiting } = usePopupOverlayAnimation({
    animation,
  });

  // The opacity worklet runs on a view of its own, so the overlay's
  // className and `style` (an `opacity-*` class, the app's own worklet)
  // are never overridden
  const motionStyle = [StyleSheet.absoluteFill, rContainerStyle];

  // The bottom sheet dims the screen natively.
  if (presentation === 'bottom-sheet') {
    return null;
  }

  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
    >
      <Animated.View style={motionStyle} pointerEvents="box-none">
        <AnimatedOverlay
          ref={ref}
          className={overlayClassName}
          style={style}
          pointerEvents={isOpen ? 'auto' : 'none'}
          {...props}
        />
      </Animated.View>
    </Animated.View>
  );
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the popover
 * content. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
const PopoverContentBackground = forwardRef<
  ViewRef,
  PopoverContentBackgroundProps
>(({ className, ...props }, ref) => {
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
});

// --------------------------------------------------

const PopoverContentPopover = forwardRef<
  PopoverPrimitivesTypes.ContentRef,
  PopoverContentPopoverProps
>(
  (
    {
      placement = 'bottom',
      align = 'center',
      avoidCollisions = true,
      offset = DEFAULT_OFFSET,
      alignOffset = DEFAULT_ALIGN_OFFSET,
      className,
      children,
      background,
      style,
      animation,
      ...props
    },
    ref
  ) => {
    const { contentLayout } = usePopover();

    const safeAreaInsets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    // Initially useRelativePosition returns { position: 'absolute', opacity: 0, top: dimensions.height }
    // So we need to wait for the content to be ready before showing it
    const isReady = Boolean(contentLayout?.y && contentLayout.y < screenHeight);

    const insets = {
      top: DEFAULT_INSETS.top + safeAreaInsets.top,
      bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
      left: DEFAULT_INSETS.left + safeAreaInsets.left,
      right: DEFAULT_INSETS.right + safeAreaInsets.right,
    };

    const contentClassName = popoverClassNames.content({
      className,
    });

    const { motionLayer, isCustomEntering, entering, exiting } =
      usePopupPopoverContentMotion({
        placement,
        offset,
        animation,
        isReady,
        base: popoverStyleSheet.contentContainer,
      });

    /**
     * Background layer rendered behind the popover content. `undefined`
     * falls back to the theme-aware default; `null` removes the layer.
     */
    const backgroundElement =
      background === undefined ? <PopoverContentBackground /> : background;

    const contentChildren = (
      <>
        {backgroundElement}
        {children}
      </>
    );

    // Single-mount path: the content subtree is rendered once and its CSS
    // entrance runs once it has been measured and positioned (`data-ready`).
    if (!isCustomEntering) {
      return (
        <PopoverContentContext value={{ placement }}>
          {/* The wrapper must fill the portal: Android only dispatches native
              touches to children inside their parent's bounds, so a
              zero-height wrapper breaks native scrolling in the content. */}
          <Animated.View
            exiting={exiting}
            collapsable={false}
            style={popoverStyleSheet.contentWrapper}
            pointerEvents="box-none"
          >
            <MotionContent
              ref={ref}
              placement={placement}
              align={align}
              avoidCollisions={avoidCollisions}
              offset={offset}
              alignOffset={alignOffset}
              insets={insets}
              collapsable={false}
              pointerEvents={isReady ? undefined : 'none'}
              className={contentClassName}
              style={style}
              motionLayer={motionLayer}
              {...props}
              {...toDataAttributes({ ready: isReady })}
            >
              {contentChildren}
            </MotionContent>
          </Animated.View>
        </PopoverContentContext>
      );
    }

    // Fallback path: a custom entering Keyframe was provided, which must fire
    // on mount, so a hidden probe measures the content before the visible node
    // mounts and plays the Keyframe.
    return (
      <PopoverContentContext value={{ placement }}>
        {isReady && (
          <AnimatedContent
            ref={ref}
            entering={entering}
            exiting={exiting}
            placement={placement}
            align={align}
            avoidCollisions={avoidCollisions}
            offset={offset}
            alignOffset={alignOffset}
            insets={insets}
            className={contentClassName}
            style={[popoverStyleSheet.contentContainer, style]}
            {...props}
            {...PLACED}
          >
            {contentChildren}
          </AnimatedContent>
        )}
        <AnimatedContent
          placement={placement}
          accessible={false}
          accessibilityElementsHidden={true}
          importantForAccessibility="no"
          pointerEvents="none"
          collapsable={false}
          align={align}
          avoidCollisions={avoidCollisions}
          offset={offset}
          alignOffset={alignOffset}
          insets={insets}
          className={cn(contentClassName, 'absolute opacity-0')}
          style={[popoverStyleSheet.contentContainer, style]}
          {...props}
          {...PLACED}
        >
          {children}
        </AnimatedContent>
      </PopoverContentContext>
    );
  }
);

// --------------------------------------------------

const PopoverContentBottomSheet = forwardRef<
  BottomSheetRef,
  PopoverContentBottomSheetProps
>(({ children, presentation: _presentation, ...props }, ref) => {
  const { isOpen, onOpenChange } = usePopover();

  return (
    <PopupSheetContent
      ref={ref}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      {...props}
    >
      {children}
    </PopupSheetContent>
  );
});

// --------------------------------------------------

const PopoverContent = forwardRef<
  PopoverPrimitivesTypes.ContentRef | BottomSheetRef,
  PopoverContentProps
>((props, ref) => {
  const { presentation: contextPresentation } = usePopover();

  if (__DEV__) {
    if (props.presentation !== contextPresentation) {
      throw new Error(
        `Popover.Content presentation prop ("${props.presentation}") does not match Popover.Root presentation prop ("${contextPresentation}"). They must be the same.`
      );
    }
  }

  if (props.presentation === 'bottom-sheet') {
    return (
      <PopoverContentBottomSheet
        ref={ref as React.Ref<BottomSheetRef>}
        {...(props as PopoverContentBottomSheetProps)}
      />
    );
  }

  return (
    <PopoverContentPopover
      ref={ref as React.Ref<PopoverPrimitivesTypes.ContentRef>}
      {...(props as PopoverContentPopoverProps)}
    />
  );
});

// --------------------------------------------------

const PopoverClose = forwardRef<PressableRef, PopoverCloseProps>(
  (props, ref) => {
    const { onPress: onPressProp, ...restProps } = props;
    const { onOpenChange } = usePopover();

    const onPress = (ev: GestureResponderEvent) => {
      onOpenChange(false);
      if (typeof onPressProp === 'function') {
        onPressProp(ev);
      }
    };

    return <CloseButton ref={ref} onPress={onPress} {...restProps} />;
  }
);

// --------------------------------------------------

const PopoverTitle = forwardRef<TextRef, PopoverTitleProps>(
  ({ className, children, ...props }, ref) => {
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
);

// --------------------------------------------------

const PopoverDescription = forwardRef<TextRef, PopoverDescriptionProps>(
  ({ className, children, ...props }, ref) => {
    const descriptionClassName = popoverClassNames.description({
      className,
    });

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
);

// --------------------------------------------------

const PopoverArrow = forwardRef<ViewRef, PopoverArrowProps>(
  (
    {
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
      placement: placementLocal,
      strokeBaselineInset = 1,
    },
    ref
  ) => {
    const { triggerPosition, contentLayout } = usePopover();
    const { placement: placementContext } = use(PopoverContentContext);

    const placement = placementLocal || placementContext;

    const arrowClassName = popoverClassNames.arrow({ className });

    if (
      !triggerPosition ||
      !contentLayout ||
      contentLayout.x === 0 ||
      contentLayout.y === 0 ||
      !placement
    ) {
      return null;
    }

    const getArrowPosition = (): StyleProp<ViewStyle> => {
      const triggerCenterX = triggerPosition.pageX + triggerPosition.width / 2;
      const triggerCenterY = triggerPosition.pageY + triggerPosition.height / 2;

      const baseStyle: ViewStyle = {
        position: 'absolute',
      };

      switch (placement) {
        case 'top':
          return {
            ...baseStyle,
            bottom: -height + strokeBaselineInset,
            left: Math.min(
              Math.max(12, triggerCenterX - contentLayout.x - width / 2),
              contentLayout.width - width - 12
            ),
          };
        case 'bottom':
          return {
            ...baseStyle,
            top: -height + strokeBaselineInset,
            left: Math.min(
              Math.max(12, triggerCenterX - contentLayout.x - width / 2),
              contentLayout.width - width - 12
            ),
          };

        case 'left':
          return {
            ...baseStyle,
            right: -height + strokeBaselineInset,
            top: Math.min(
              Math.max(12, triggerCenterY - contentLayout.y - width / 2),
              contentLayout.height - width - 12
            ),
          };

        case 'right':
          return {
            ...baseStyle,
            left: -height + strokeBaselineInset,
            top: Math.min(
              Math.max(12, triggerCenterY - contentLayout.y - width / 2),
              contentLayout.height - width - 12
            ),
          };
        default:
          return baseStyle;
      }
    };

    const arrowPositionStyle = getArrowPosition();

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
            // An empty color falls back to the class, as before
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
);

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
 * @component Popover - Main container that manages open/close state, positioning,
 * and provides context to child components. Handles placement, alignment, and collision detection.
 *
 * @component Popover.Trigger - Clickable element that toggles the popover visibility.
 * Wraps any child element with press handlers. Carries `data-open` and
 * `data-disabled`.
 *
 * @component Popover.Portal - Renders popover content in a portal layer above other content.
 * Ensures proper stacking and positioning.
 *
 * @component Popover.Overlay - Optional background overlay. Can be transparent or
 * semi-transparent to capture outside clicks.
 *
 * @component Popover.Content - Container for popover content with two presentation modes:
 * default floating popover with positioning and collision detection, or bottom sheet modal.
 * Supports arrow indicators and custom animations.
 *
 * @component Popover.ContentBackground - Absolute-fill background container behind
 * the popover content. With no children, the active library theme decides the content
 * (glass theme renders a blur layer). Accepts children to host custom content such
 * as gradients with the container's positioning and clipping applied. Replaceable
 * via the `background` prop on Popover.Content.
 *
 * @component Popover.Arrow - Optional arrow indicator pointing to the trigger element.
 * Automatically positions itself based on popover placement. Its fill and
 * stroke colors come from `accent-*` classes (`fillClassName`, `strokeClassName`).
 *
 * @component Popover.Close - Close button for the popover.
 * Can accept custom children or uses default close icon.
 *
 * @component Popover.Title - Optional title text with pre-styled typography.
 *
 * @component Popover.Description - Optional description text with muted styling.
 *
 * Props flow from Popover to sub-components via context (placement, align, offset, etc.).
 * The popover automatically positions itself relative to the trigger element.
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
