import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import {
  Pressable,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useSharedValue } from 'react-native-reanimated';
import { useThemeColor } from '../../helpers/external/hooks';
import { cn, colorKit } from '../../helpers/external/utils';
import {
  CloseIcon,
  HeroText,
  PortalGestureRoot,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext } from '../../helpers/internal/utils';
import { composeRefs } from '../../primitives/slot/utils';
import * as ToastPrimitive from '../../primitives/toast';
import { useToastConfig } from '../../providers/toast/toast-config.context';
import { useToastItem } from '../../providers/toast/toast-item.context';
import type { ToastComponentProps } from '../../providers/toast/types';
import { Button } from '../button';
import { Spinner } from '../spinner';
import {
  useToastPartTransition,
  useToastProgressAnimation,
  useToastRootAnimation,
} from './toast.animation';
import { DISPLAY_NAME } from './toast.constants';
import {
  useContentLayoutStyle,
  useTextTransitionKey,
  useToastAnnouncement,
} from './toast.hooks';
import { toastClassNames, toastStyleSheet } from './toast.styles';
import type {
  DefaultToastProps,
  ToastActionProps,
  ToastBackgroundProps,
  ToastCloseProps,
  ToastContextValue,
  ToastDescriptionProps,
  ToastIndicatorProps,
  ToastProgressProps,
  ToastRootProps,
  ToastTitleProps,
} from './toast.types';
import { getAnnouncementText } from './toast.utils';

const AnimatedToastRoot = Animated.createAnimatedComponent(ToastPrimitive.Root);

const AnimatedHeroText = Animated.createAnimatedComponent(HeroText);

/**
 * Layout getters of a host element ref (`ReactNativeElement`, React Native
 * 0.83+). Read defensively: older versions do not provide them.
 */
type MeasurableElement = {
  offsetHeight?: unknown;
  offsetWidth?: unknown;
  parentElement?: { offsetWidth?: unknown } | null;
};

const [ToastProvider, useToast] = createContext<ToastContextValue>({
  name: 'ToastContext',
});

/**
 * How far a touch may move and still count as a tap that expands or
 * collapses the stack
 */
const TAP_SLOP = 10;

/**
 * Fade of the icon that takes the spinner's place when loading ends. The
 * spinner fades out over it with its own exiting animation.
 */
const INDICATOR_ICON_ENTERING = FadeIn.duration(200);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the toast
 * surface. With no `children`, the active library theme decides the default
 * content: `glass` renders the opaque `overlay` fallback color on every
 * platform (`forceFallbackColor`) — toasts stack, so an iOS blur layer would
 * reveal the toast underneath; other themes render nothing. Pass `children`
 * to host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const ToastBackground = forwardRef<ViewRef, ToastBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = toastClassNames.background({ className });

    return (
      <ThemeBackground
        ref={ref}
        className={backgroundClassName}
        fallbackColor="overlay"
        forceFallbackColor
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const ToastRoot = forwardRef<ViewRef, ToastRootProps>((props, ref) => {
  const globalConfig = useToastConfig();

  const {
    children,
    variant: localVariant,
    placement: localPlacement,
    index: indexProp,
    total: totalProp,
    heights: heightsProp,
    maxVisibleToasts: maxVisibleToastsProp,
    background,
    isLoading = false,
    className,
    style,
    animation: localAnimation,
    isSwipeable: localIsSwipeable,
    swipeDirection: localSwipeDirection,
    isAnimatedStyleActive = true,
    hide: hideProp,
    onLayout: onLayoutProp,
    ...restProps
  } = props;

  /**
   * Merge global config with local props, ensuring local props take precedence
   */
  const variant = localVariant ?? globalConfig?.variant ?? 'default';
  const placement = localPlacement ?? globalConfig?.placement ?? 'top';
  const animation = localAnimation ?? globalConfig?.animation;
  const isSwipeable = localIsSwipeable ?? globalConfig?.isSwipeable;
  const swipeDirection = localSwipeDirection ?? globalConfig?.swipeDirection;

  const {
    componentProps,
    isBehindStack,
    isStacked = false,
    updateVersion,
    stack,
    getStack,
    frontDrag,
    timers,
    wiggle,
    expansion,
    dismiss,
    setPlacement,
  } = useToastItem();

  /**
   * The props of the toast component function (`id`, `index`, `total`,
   * `heights`, `hide`, ...) are usually spread onto `Toast`. For any that
   * is missing the value the provider called the function with is used, so
   * a custom toast that does not spread them works the same. Outside a
   * provider, a `Toast` stands alone as the front toast.
   */
  const standaloneTotal = useSharedValue(1);
  const standaloneHeights = useSharedValue<Record<string, number>>({});

  // `id` is omitted from the ToastRootProps type but passed at runtime
  const id =
    (props as Partial<Pick<ToastComponentProps, 'id'>>).id ??
    componentProps?.id;
  const index = indexProp ?? componentProps?.index ?? 0;
  const total = totalProp ?? componentProps?.total ?? standaloneTotal;
  const heights = heightsProp ?? componentProps?.heights ?? standaloneHeights;
  const maxVisibleToasts =
    maxVisibleToastsProp ?? componentProps?.maxVisibleToasts;
  const hide = hideProp ?? componentProps?.hide;

  /**
   * Toasts stack per edge of the screen. The provider knows the placement
   * of a default toast up front; for a custom toast it learns it here,
   * before the first frame is drawn.
   */
  useLayoutEffect(() => {
    if (id !== undefined) setPlacement?.(id, placement);
  }, [id, placement, setPlacement]);

  const rootClassName = toastClassNames.root({
    className,
  });

  // Layout the content view takes over from the root, so wrapping the
  // children does not change how they are laid out
  const { contentStyle, rootResetStyle, isRowLayout } = useContentLayoutStyle({
    rootClassName,
    style,
  });

  const {
    rContainerStyle,
    rPositionStyle,
    rRootStyle,
    rContentStyle,
    onLayout: onLayoutHeight,
    onContentLayout,
    recordMountHeight,
    layoutTransition,
    entering,
    exiting,
    panGesture,
    isAllAnimationsDisabled,
  } = useToastRootAnimation({
    animation,
    index,
    total,
    heights,
    placement,
    hide,
    id,
    isSwipeable,
    swipeDirection,
    maxVisibleToasts,
    stack,
    getStack,
    frontDrag,
    timers,
    wiggle,
    expansion,
    dismiss,
    isBehindStack,
    isAnimatedStyleActive,
    isRowLayout,
  });

  const rootRef = useRef<ViewRef>(null);
  const composedRef = useMemo(() => composeRefs(ref, rootRef), [ref]);

  /**
   * Measures the natural height synchronously after mount, before the first
   * frame is drawn, so the toasts behind it take the right height without
   * waiting for the asynchronous `onLayout` event. `offsetHeight` (layout
   * height, ignoring transforms) is available on host refs from React
   * Native 0.83; on older versions `onLayout` records the height instead.
   *
   * The measurement is only trusted when the toast fits its container: the
   * root stretches to its parent, so a root wider than its parent means the
   * overlay has not been laid out yet (Android, first toast after the
   * overlay mounts) and the text wrapped at the wrong width. `onLayout`
   * records the height in that case.
   */
  useLayoutEffect(() => {
    const node = rootRef.current as unknown as MeasurableElement | null;
    const offsetHeight = node?.offsetHeight;
    const offsetWidth = node?.offsetWidth;
    const parentWidth = node?.parentElement?.offsetWidth;
    if (
      typeof offsetHeight === 'number' &&
      typeof offsetWidth === 'number' &&
      typeof parentWidth === 'number' &&
      offsetHeight > 0 &&
      parentWidth > 0 &&
      offsetWidth <= parentWidth + 1
    ) {
      recordMountHeight(offsetHeight);
    }
  }, [recordMountHeight]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayoutHeight(event);
      onLayoutProp?.(event);
    },
    [onLayoutHeight, onLayoutProp]
  );

  /**
   * A tap on the toast expands the stack, or collapses an expanded one. The
   * press also ends a drag of the toast (the pan gesture does not cancel
   * it), so a touch that moved is not a tap: the drag has already decided
   * what happens.
   */
  const pressStartRef = useRef({ x: 0, y: 0 });

  const handlePressIn = useCallback((event: GestureResponderEvent) => {
    pressStartRef.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
  }, []);

  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      const { x, y } = pressStartRef.current;
      if (
        Math.abs(event.nativeEvent.pageX - x) > TAP_SLOP ||
        Math.abs(event.nativeEvent.pageY - y) > TAP_SLOP
      ) {
        return;
      }
      if (!expansion) return;
      // A toast that is alone at its edge of the screen has nothing to
      // expand; it still collapses the stack of the other edge
      if (!expansion.get() && (getStack?.()[placement].total ?? 0) < 2) {
        return;
      }
      expansion.toggle();
    },
    [expansion, getStack, placement]
  );

  const rootStyle = isAnimatedStyleActive
    ? [toastStyleSheet.root, rRootStyle, style, rootResetStyle]
    : [toastStyleSheet.root, style, rootResetStyle];

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  /**
   * How the toast is announced to screen readers. A danger toast is an
   * alert that interrupts; the others are status messages that wait their
   * turn. `role` and `aria-live` on the toast override this.
   */
  const role = restProps.role ?? (variant === 'danger' ? 'alert' : 'status');
  const ariaLive =
    restProps['aria-live'] ?? (variant === 'danger' ? 'assertive' : 'polite');

  const setAnnouncementPart = useToastAnnouncement({
    isHidden: isStacked,
    isAssertive: ariaLive === 'assertive',
    label: restProps['aria-label'] ?? restProps.accessibilityLabel,
  });

  /**
   * Set once the toast has mounted, so its parts know whether they are part
   * of the first render or appeared later
   */
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
  }, []);

  const contextValue = useMemo(
    () => ({
      variant,
      isLoading,
      hide,
      dismiss,
      setAnnouncementPart,
      isMountedRef,
      updateVersion,
      id,
    }),
    [variant, isLoading, hide, dismiss, setAnnouncementPart, updateVersion, id]
  );

  /**
   * Background layer rendered behind the toast surface. `undefined` falls
   * back to the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <ToastBackground /> : background;

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <ToastProvider value={contextValue}>
        {/*
          Positions the toast at the top or bottom of the overlay and runs the
          entering / exiting layout animations. A toast behind the visible
          stack is fully transparent, so it mounts and unmounts without them
          and never flashes into view.
        */}
        <Animated.View
          className={cn(
            'absolute left-0 right-0',
            placement === 'top' ? 'top-0' : 'bottom-0'
          )}
          style={isAnimatedStyleActive ? rPositionStyle : undefined}
          entering={isBehindStack ? undefined : entering}
          exiting={isBehindStack ? undefined : exiting}
        >
          {/*
            The overlay that hosts toasts is a separate native root, and
            Gesture Handler only routes touches to detectors that have a
            `GestureHandlerRootView` in their native ancestor chain. Without
            this nested root the pan gesture never activates on Android. It
            wraps only the toast, not the whole overlay, so touches outside
            the toasts still reach the app.
          */}
          <PortalGestureRoot>
            <GestureDetector gesture={panGesture}>
              {/*
                Static view the pan gesture is attached to. Gesture Handler
                measures the drag relative to this view, so it must not be the
                view that moves with the finger: the translation would shrink
                as the toast follows it and the toast would trail the finger.

                A tap on it expands the stack, or collapses an expanded one.
                Buttons inside the toast handle their own press, so they do
                not toggle the stack. It is not an accessibility element
                itself: that would hide the parts of the toast from screen
                readers.
              */}
              <Pressable
                collapsable={false}
                accessible={false}
                focusable={false}
                disabled={!expansion || !isAnimatedStyleActive}
                onPressIn={handlePressIn}
                onPress={handlePress}
              >
                {/*
                  Stack position (translateY, scale, opacity) is animated on
                  this view rather than on the root. Android clips a scaled
                  view against its unscaled bounds, so the root only animates
                  its height and clips its content unscaled.
                */}
                <Animated.View
                  style={isAnimatedStyleActive ? rContainerStyle : undefined}
                >
                  <AnimatedToastRoot
                    ref={composedRef}
                    className={rootClassName}
                    style={rootStyle}
                    onLayout={handleLayout}
                    layout={
                      isAnimatedStyleActive ? layoutTransition : undefined
                    }
                    aria-busy={isLoading || undefined}
                    // Stacked behind the front toast: its content is not
                    // shown, so screen readers skip it as well
                    aria-hidden={isStacked || undefined}
                    {...restProps}
                    role={role}
                    aria-live={ariaLive}
                  >
                    {backgroundElement}
                    {/*
                      Content of the toast, faded out while the toast is
                      stacked behind the front one: such a toast takes the
                      front toast's height, so its content would be cut off.
                      Only the content fades; the surface (root styles and
                      the background layer) stays, so the stack works with
                      any background: gradient, image, blur or translucent
                      color.
                    */}
                    <Animated.View
                      style={
                        isAnimatedStyleActive
                          ? [contentStyle, rContentStyle]
                          : contentStyle
                      }
                      onLayout={onContentLayout}
                    >
                      {children}
                    </Animated.View>
                  </AnimatedToastRoot>
                </Animated.View>
              </Pressable>
            </GestureDetector>
          </PortalGestureRoot>
        </Animated.View>
      </ToastProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const ToastIndicator = forwardRef<ViewRef, ToastIndicatorProps>(
  (props, ref) => {
    const { children, className, spinnerProps, ...restProps } = props;

    const { variant, isLoading } = useToast();

    const { isAllAnimationsDisabled } = useAnimationSettings();

    const [
      themeColorMuted,
      themeColorAccentSoftForeground,
      themeColorSuccessSoftForeground,
      themeColorWarningSoftForeground,
      themeColorDangerSoftForeground,
    ] = useThemeColor([
      'muted',
      'accent-soft-foreground',
      'success-soft-foreground',
      'warning-soft-foreground',
      'danger-soft-foreground',
    ]);

    /**
     * Whether the indicator has shown the spinner. The icon only fades in
     * when it takes the spinner's place, not when the toast mounts with it.
     */
    const hasBeenLoadingRef = useRef(isLoading);
    if (isLoading) {
      hasBeenLoadingRef.current = true;
    }

    if (!isLoading && (children === undefined || children === null)) {
      return null;
    }

    const spinnerColorMap: Record<ToastContextValue['variant'], string> = {
      default: themeColorMuted,
      accent: themeColorAccentSoftForeground,
      success: themeColorSuccessSoftForeground,
      warning: themeColorWarningSoftForeground,
      danger: themeColorDangerSoftForeground,
    };

    const indicatorClassName = toastClassNames.indicator({
      isLoading,
      className,
    });

    const iconElement =
      hasBeenLoadingRef.current && !isAllAnimationsDisabled ? (
        <Animated.View key="icon" entering={INDICATOR_ICON_ENTERING}>
          {children}
        </Animated.View>
      ) : (
        children
      );

    return (
      <View ref={ref} className={indicatorClassName} {...restProps}>
        {isLoading ? (
          <Spinner
            key="spinner"
            size="sm"
            color={spinnerColorMap[variant]}
            {...spinnerProps}
          />
        ) : (
          iconElement
        )}
      </View>
    );
  }
);

// --------------------------------------------------

const ToastTitle = forwardRef<ViewRef, ToastTitleProps>((props, ref) => {
  const { children, className, ...restProps } = props;

  const { variant, setAnnouncementPart, isMountedRef, updateVersion, id } =
    useToast();

  const { stack } = useToastItem();

  const { entering, exiting } = useToastPartTransition({
    isMountedRef,
    id,
    stack,
  });

  // The title is read out when the toast is announced to VoiceOver
  const announcementText = getAnnouncementText(children);

  const transitionKey = useTextTransitionKey(announcementText, updateVersion);

  useEffect(() => {
    setAnnouncementPart?.('title', announcementText);
    return () => setAnnouncementPart?.('title', undefined);
  }, [setAnnouncementPart, announcementText]);

  const labelClassName = toastClassNames.label({
    variant,
    className,
  });

  return (
    // A new key mounts a new element, which fades in over the old one as it
    // fades out. The key changes when the text changes with an update of
    // the toast, not on the first render and not for a text that changes on
    // its own (see `useTextTransitionKey`).
    <AnimatedHeroText
      key={transitionKey}
      ref={ref}
      className={labelClassName}
      entering={entering}
      exiting={exiting}
      {...restProps}
    >
      {children}
    </AnimatedHeroText>
  );
});

// --------------------------------------------------

const ToastDescription = forwardRef<ViewRef, ToastDescriptionProps>(
  (props, ref) => {
    const { children, className, ...restProps } = props;

    const { setAnnouncementPart, isMountedRef, updateVersion, id } = useToast();

    const { stack } = useToastItem();

    const { entering, exiting } = useToastPartTransition({
      isMountedRef,
      id,
      stack,
    });

    // The description is read out when the toast is announced to VoiceOver
    const announcementText = getAnnouncementText(children);

    const transitionKey = useTextTransitionKey(announcementText, updateVersion);

    useEffect(() => {
      setAnnouncementPart?.('description', announcementText);
      return () => setAnnouncementPart?.('description', undefined);
    }, [setAnnouncementPart, announcementText]);

    const descriptionClassName = toastClassNames.description({
      className,
    });

    return (
      // Keyed like the title: a text changed by an update crossfades in
      <AnimatedHeroText
        key={transitionKey}
        ref={ref}
        className={descriptionClassName}
        entering={entering}
        exiting={exiting}
        {...restProps}
      >
        {children}
      </AnimatedHeroText>
    );
  }
);

// --------------------------------------------------

/**
 * Fades a part of the default toast in when an update adds it and out when
 * an update removes it (see `useToastPartTransition`)
 */
function ToastPartTransition({ children }: { children: React.ReactNode }) {
  const { isMountedRef, id } = useToast();

  const { stack } = useToastItem();

  const { entering, exiting } = useToastPartTransition({
    isMountedRef,
    id,
    stack,
  });

  return (
    <Animated.View entering={entering} exiting={exiting}>
      {children}
    </Animated.View>
  );
}

// --------------------------------------------------

const ToastAction = forwardRef<ViewRef, ToastActionProps>((props, ref) => {
  const {
    children,
    variant,
    size = 'sm',
    animation,
    className,
    ...restProps
  } = props;

  const { variant: toastVariant } = useToast();

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const actionClassName = toastClassNames.action({
    variant: toastVariant,
    className,
  });

  const [
    themeColorDefaultHover,
    themeColorAccentHover,
    themeColorSuccessHover,
    themeColorWarningHover,
    themeColorDangerHover,
  ] = useThemeColor([
    'default-hover',
    'accent-hover',
    'success-hover',
    'warning-hover',
    'danger-hover',
  ]);

  const highlightColorMap = useMemo(() => {
    switch (toastVariant) {
      // Themes with default background content (e.g. glass) render a
      // translucent surface, so the hover overlay uses a subtler alpha.
      case 'default':
        return hasDefaultThemeBackground
          ? colorKit.setAlpha(themeColorDefaultHover, 0.1).hex()
          : themeColorDefaultHover;
      case 'accent':
        return themeColorAccentHover;
      case 'success':
        return themeColorSuccessHover;
      case 'warning':
        return themeColorWarningHover;
      case 'danger':
        return themeColorDangerHover;
    }
  }, [
    toastVariant,
    hasDefaultThemeBackground,
    themeColorDefaultHover,
    themeColorAccentHover,
    themeColorSuccessHover,
    themeColorWarningHover,
    themeColorDangerHover,
  ]);

  const buttonVariant = useMemo(() => {
    if (variant) return variant;

    switch (toastVariant) {
      case 'accent':
        return 'primary';
      case 'danger':
        return 'danger';
      default:
        return 'tertiary';
    }
  }, [toastVariant, variant]);

  const defaultHighlightConfig = useMemo(
    () => ({
      backgroundColor: { value: highlightColorMap },
      opacity: { value: [0, 1] as [number, number] },
    }),
    [highlightColorMap]
  );

  const resolvedAnimation =
    typeof animation === 'object' && animation !== null ? animation : undefined;

  const mergedAnimation = useMemo<ToastActionProps['animation']>(() => {
    if (
      animation === false ||
      animation === 'disabled' ||
      animation === 'disable-all'
    ) {
      return animation;
    }

    return {
      scale: false,
      ...resolvedAnimation,
      highlight: resolvedAnimation?.highlight ?? defaultHighlightConfig,
    };
  }, [animation, resolvedAnimation, defaultHighlightConfig]);

  return (
    <Button
      ref={ref}
      variant={buttonVariant}
      size={size}
      className={actionClassName}
      feedbackVariant="scale-highlight"
      animation={mergedAnimation}
      {...restProps}
    >
      {children}
    </Button>
  );
});

// --------------------------------------------------

const ToastClose = forwardRef<ViewRef, ToastCloseProps>((props, ref) => {
  const {
    children,
    iconProps,
    size = 'sm',
    className,
    onPress,
    ...restProps
  } = props;
  const { hide, dismiss, id } = useToast();

  const themeColorMuted = useThemeColor('muted');

  /**
   * Handle close button press
   * If hide and id are available from context, use them to hide the toast
   * Otherwise, use the provided onPress handler
   */
  const handlePress = (event: any) => {
    if (dismiss && id) {
      // Rendered by the provider: `onHide` gets the `'close'` reason
      dismiss(id, 'close');
    } else if (hide && id) {
      hide(id);
    }
    if (onPress && typeof onPress === 'function') {
      onPress(event);
    }
  };

  return (
    <Button
      ref={ref}
      variant="ghost"
      size={size}
      isIconOnly
      aria-label="Close"
      className={className}
      onPress={handlePress}
      {...restProps}
    >
      {children ?? (
        <CloseIcon
          size={iconProps?.size ?? 16}
          color={iconProps?.color ?? themeColorMuted}
        />
      )}
    </Button>
  );
});

// --------------------------------------------------

const ToastProgress = forwardRef<ViewRef, ToastProgressProps>((props, ref) => {
  const { className, classNames, ...restProps } = props;

  const { variant, id } = useToast();

  const { timers } = useToastItem();

  const { rIndicatorStyle } = useToastProgressAnimation({ id, timers });

  // Nothing to count down outside the provider. The bar keeps running when
  // animations are disabled (also by the system's Reduce Motion setting):
  // it shows the time that is left, it is not decoration.
  if (!timers || id === undefined) {
    return null;
  }

  const { track, indicator } = toastClassNames.progress({ variant });

  const trackClassName = track({
    className: [className, classNames?.track],
  });

  const indicatorClassName = indicator({
    className: classNames?.indicator,
  });

  return (
    // Decorative: the time left is not announced to screen readers
    <View
      ref={ref}
      aria-hidden
      pointerEvents="none"
      className={trackClassName}
      {...restProps}
    >
      <Animated.View
        className={indicatorClassName}
        style={[toastStyleSheet.progressIndicator, rIndicatorStyle]}
      />
    </View>
  );
});

// --------------------------------------------------

/**
 * Default styled toast component for simplified toast.show() API
 * Used internally when showing toasts with string or config object (without component)
 */
export function DefaultToast(props: DefaultToastProps) {
  const globalConfig = useToastConfig();

  const {
    id,
    variant: localVariant,
    placement: localPlacement,
    isSwipeable: localIsSwipeable,
    swipeDirection: localSwipeDirection,
    animation: localAnimation,
    label,
    description,
    actionLabel,
    onActionPress,
    icon,
    isLoading,
    hasProgress,
    hide,
    show,
    ...toastComponentProps
  } = props;

  /**
   * Merge global config with local props, ensuring local props take precedence
   */
  const variant = localVariant ?? globalConfig?.variant ?? 'default';
  const placement = localPlacement ?? globalConfig?.placement ?? 'top';
  const isSwipeable = localIsSwipeable ?? globalConfig?.isSwipeable;
  const swipeDirection = localSwipeDirection ?? globalConfig?.swipeDirection;
  const animation = localAnimation ?? globalConfig?.animation;

  /**
   * `hide()` without an ID hides this toast. The store's `hide()` hides the
   * front toast, which is only the same toast while the stack is collapsed:
   * in an expanded stack the action of any toast can be pressed.
   */
  const handleActionPress = () => {
    if (onActionPress) {
      onActionPress({
        show,
        hide: (ids) => hide(ids === undefined ? id : ids),
      });
    }
  };

  return (
    <ToastRoot
      id={id}
      variant={variant}
      placement={placement}
      isSwipeable={isSwipeable}
      swipeDirection={swipeDirection}
      animation={animation}
      className="flex-row gap-3"
      isLoading={isLoading}
      hide={hide}
      show={show}
      {...toastComponentProps}
    >
      {(isLoading || icon) && <ToastIndicator>{icon}</ToastIndicator>}
      <View className="flex-1">
        {label && <ToastTitle>{label}</ToastTitle>}
        {description && <ToastDescription>{description}</ToastDescription>}
      </View>
      {actionLabel && (
        <ToastPartTransition>
          <ToastAction onPress={handleActionPress}>{actionLabel}</ToastAction>
        </ToastPartTransition>
      )}
      {hasProgress && <ToastProgress />}
    </ToastRoot>
  );
}

// --------------------------------------------------

ToastRoot.displayName = DISPLAY_NAME.TOAST_ROOT;
ToastBackground.displayName = DISPLAY_NAME.TOAST_BACKGROUND;
ToastIndicator.displayName = DISPLAY_NAME.TOAST_INDICATOR;
ToastTitle.displayName = DISPLAY_NAME.TOAST_TITLE;
ToastDescription.displayName = DISPLAY_NAME.TOAST_DESCRIPTION;
ToastAction.displayName = DISPLAY_NAME.TOAST_ACTION;
ToastClose.displayName = DISPLAY_NAME.TOAST_CLOSE;
ToastProgress.displayName = DISPLAY_NAME.TOAST_PROGRESS;

/**
 * Compound Toast component with sub-components
 *
 * @component Toast - Main toast container that displays notification messages with various variants.
 *
 * @component Toast.Background - Absolute-fill background container behind the
 * toast surface. With no children, the active library theme decides the content
 * (glass theme renders a blur layer). Accepts children to host custom content
 * such as gradients with the container's positioning and clipping applied.
 * Replaceable via the `background` prop on Toast.
 *
 * @component Toast.Indicator - Slot in front of the title for an icon. Shows a
 * spinner in its place while the toast is loading (`isLoading` on Toast).
 *
 * @component Toast.Title - Title/heading text of the toast notification.
 *
 * @component Toast.Description - Descriptive text content of the toast.
 *
 * @component Toast.Action - Action button within the toast. Variant is automatically determined
 * based on toast variant but can be overridden.
 *
 * @component Toast.Close - Close button for dismissing the toast. Renders as an icon-only button.
 *
 * @component Toast.Progress - Countdown bar along the bottom edge that runs
 * down with the auto-dismiss timer of the toast and stops whenever it does.
 *
 * Props flow from Toast to sub-components via context (variant, isLoading).
 *
 * @see Full documentation: https://heroui.com/docs/native/components/toast
 */
const CompoundToast = Object.assign(ToastRoot, {
  /** Theme-aware background container behind the toast surface */
  Background: ToastBackground,
  /** Toast indicator - icon slot, shows a spinner while the toast is loading */
  Indicator: ToastIndicator,
  /** Toast title - renders text content */
  Title: ToastTitle,
  /** Toast description - renders descriptive text */
  Description: ToastDescription,
  /** Toast action button - renders action with appropriate variant */
  Action: ToastAction,
  /** Toast close button - renders icon-only close button */
  Close: ToastClose,
  /** Toast progress - countdown bar bound to the auto-dismiss timer */
  Progress: ToastProgress,
});

export default CompoundToast;
