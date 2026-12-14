import {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import {
  Pressable,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useResolveClassNames } from 'uniwind';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  animateTo,
  createMotionComponent,
  mergeMotion,
  pickMotion,
  resolvePressableStyle,
  toWorkletMotion,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionAnimation,
  type MotionLayer,
} from '../../helpers/internal/motion';
import { useAppOwnedWorkletProperties } from '../../helpers/internal/motion/motion.ownership';
import type { PressableRef, ViewRef } from '../../helpers/internal/types';
import { createContext, toDataAttributes } from '../../helpers/internal/utils';
import * as Slot from '../../primitives/slot';
import {
  DISPLAY_NAME,
  getPressScale,
  getRippleDuration,
  HIGHLIGHT_MOTION,
  RIPPLE_MOTION,
  SCALE_MOTION,
} from './pressable-feedback.constants';
import {
  pressableFeedbackClassNames,
  pressableFeedbackStyleSheet,
} from './pressable-feedback.styles';
import type {
  PressableFeedbackContextValue,
  PressableFeedbackHighlightProps,
  PressableFeedbackProps,
  PressableFeedbackRippleProps,
  PressableFeedbackRootAnimation,
  PressableFeedbackScaleProps,
} from './pressable-feedback.types';

/**
 * Every part resolves `className` before Reanimated sees the style, so a
 * change of class between states (through `data-pressed` / `data-disabled`)
 * runs as a CSS transition.
 */
const PressableHost = forwardRef<
  PressableRef,
  ComponentProps<typeof Pressable> & { asChild?: boolean }
>(({ asChild, ...props }, ref) =>
  asChild ? (
    <Slot.Pressable ref={ref} {...props} />
  ) : (
    <Pressable ref={ref} {...props} />
  )
);

/** `asChild` reaches the Motion part, which then hands the child to `Slot` */
const MotionPressable = createMotionComponent(PressableHost);
const MotionView = createMotionComponent(View);

const [PressableFeedbackProvider, usePressableFeedback] =
  createContext<PressableFeedbackContextValue>({
    name: 'PressableFeedbackContext',
  });

/**
 * The press scale of the root or of PressableFeedback.Scale. By default the
 * part shrinks while pressed by an amount that depends on its width (see
 * `getPressScale`); a transform from className or `style` replaces it, and
 * motion off removes it.
 */
function usePressScaleLayer(options: {
  animation: PressableFeedbackRootAnimation | MotionAnimation | undefined;
  isAllAnimationsDisabled: boolean;
  isPressed: boolean;
  width: number;
}): MotionLayer {
  const { animation, isAllAnimationsDisabled, isPressed, width } = options;

  const transition = useMotionTransition({
    animation,
    defaults: SCALE_MOTION,
    isAllAnimationsDisabled,
  });

  const isScaleOn = !isAllAnimationsDisabled && animation !== false;

  return useMemo<MotionLayer>(
    () => ({
      base: pressableFeedbackStyleSheet.root,
      transition,
      resolve: (current) =>
        !isScaleOn || current.transform !== undefined
          ? {}
          : { transform: [{ scale: isPressed ? getPressScale(width) : 1 }] },
    }),
    [transition, isScaleOn, isPressed, width]
  );
}

// --------------------------------------------------

const PressableFeedbackRoot = forwardRef<PressableRef, PressableFeedbackProps>(
  (props, ref) => {
    const {
      isDisabled: isDisabledProp = false,
      className,
      style,
      animation,
      children,
      onLayout,
      onPressIn,
      onPressOut,
      asChild = false,
      ...restProps
    } = props;

    // A slotting parent (`Select.Trigger asChild`, `Popover.Trigger asChild`)
    // passes its merged state as `disabled`: the pressable is disabled too, so
    // its `data-disabled` and press handling follow the trigger
    const { disabled: slotDisabled, ...pressableProps } =
      restProps as typeof restProps & { disabled?: boolean | null };
    const isDisabled = isDisabledProp || slotDisabled === true;

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const [size, setSize] = useState({ width: 0, height: 0 });

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((current) =>
          current.width === width && current.height === height
            ? current
            : { width, height }
        );
        onLayout?.(event);
      },
      [onLayout]
    );

    const motionLayer = usePressScaleLayer({
      animation,
      isAllAnimationsDisabled,
      isPressed,
      width: size.width,
    });

    const rootClassName = pressableFeedbackClassNames.root({ className });

    const contextValue = useMemo(
      () => ({
        isPressed,
        isDisabled,
        width: size.width,
        height: size.height,
      }),
      [isPressed, isDisabled, size]
    );

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <PressableFeedbackProvider value={contextValue}>
          <MotionPressable
            ref={ref}
            asChild={asChild}
            disabled={isDisabled}
            className={rootClassName}
            style={resolvePressableStyle(style, isPressed)}
            motionLayer={motionLayer}
            onLayout={handleLayout}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            {...(pressableProps as ComponentProps<typeof MotionPressable>)}
            {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
          >
            {children}
          </MotionPressable>
        </PressableFeedbackProvider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const PressableFeedbackScale = forwardRef<ViewRef, PressableFeedbackScaleProps>(
  (props, ref) => {
    const { className, style, animation, children, ...restProps } = props;

    const { isPressed, isDisabled, width } = usePressableFeedback();
    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const motionLayer = usePressScaleLayer({
      animation,
      isAllAnimationsDisabled,
      isPressed,
      width,
    });

    return (
      <MotionView
        ref={ref}
        className={className}
        style={style}
        motionLayer={motionLayer}
        {...restProps}
        {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
      >
        {children}
      </MotionView>
    );
  }
);

// --------------------------------------------------

const PressableFeedbackHighlight = forwardRef<
  ViewRef,
  PressableFeedbackHighlightProps
>((props, ref) => {
  const { className, style, animation, ...restProps } = props;

  const { isPressed, isDisabled } = usePressableFeedback();
  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const transition = useMotionTransition({
    animation,
    defaults: HIGHLIGHT_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  const highlightClassName = pressableFeedbackClassNames.highlight({
    className,
  });

  return (
    <MotionView
      ref={ref}
      pointerEvents="none"
      className={highlightClassName}
      style={style}
      motionLayer={motionLayer}
      {...restProps}
      {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
    />
  );
});

// --------------------------------------------------

/**
 * One ripple layer at `progress` (0 → 1 while held, 1 → 2 on release): a
 * circle large enough to cover the element from the touch point, growing in
 * and then fading out.
 */
function computeRippleLayerStyle(
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  progress: number,
  appOwned: readonly string[]
) {
  'worklet';
  const radius = Math.sqrt(width ** 2 + height ** 2) * 1.25;
  const layer: Record<string, unknown> = {
    width: radius * 2,
    height: radius * 2,
    borderRadius: radius,
    opacity: interpolate(progress, [0, 1, 2], [0, 1, 0]),
    transform: [
      { translateX: centerX - radius },
      { translateY: centerY - radius },
      { scale: interpolate(progress, [0, 1, 2], [0, 1, 1]) },
    ],
  };
  // What the app animates in `styles.ripple` is the app's
  for (const property of appOwned) {
    delete layer[property];
  }
  return layer;
}

/** The properties the ripple layer's worklet animates */
const RIPPLE_LAYER_PROPERTIES = [
  'width',
  'height',
  'borderRadius',
  'opacity',
  'transform',
] as const;

const PressableFeedbackRipple = forwardRef<
  ViewRef,
  PressableFeedbackRippleProps
>((props, ref) => {
  const {
    animation,
    className,
    classNames,
    style,
    styles,
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    ...restProps
  } = props;

  const { width, height } = usePressableFeedback();
  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;
  const isOff = isAllAnimationsDisabled || animation === false;

  const topLevel =
    typeof animation === 'object' ? pickMotion(animation) : undefined;
  const topLevelKey = topLevel ? JSON.stringify(topLevel) : '';

  const motion = useMemo(
    () => {
      const merged = mergeMotion(RIPPLE_MOTION, topLevel);
      return toWorkletMotion({
        ...merged,
        duration: getRippleDuration(
          merged.duration ?? RIPPLE_MOTION.duration,
          width,
          height
        ),
      });
    },
    // `topLevelKey` captures `topLevel`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topLevelKey, width, height]
  );

  const { container, ripple } = pressableFeedbackClassNames.ripple();
  const containerClassName = container({
    className: [className, classNames?.container],
  });
  const rippleClassName = ripple({ className: classNames?.ripple });

  /**
   * The wave's background color from className is drawn as a radial
   * gradient, not as a fill: read it, and keep the rest of the slot's style.
   */
  const resolvedRipple = useResolveClassNames(rippleClassName) as ViewStyle;
  const { backgroundColor: rippleColor, ...rippleStyle } = resolvedRipple;

  const gradientStyle = useMemo(
    () => ({
      backgroundColor: 'transparent',
      experimental_backgroundImage: `radial-gradient(circle at center, ${String(
        rippleColor ?? 'transparent'
      )} 30%, transparent 70%)`,
    }),
    [rippleColor]
  );

  const layer0CenterX = useSharedValue(0);
  const layer0CenterY = useSharedValue(0);
  const layer0Progress = useSharedValue(0);
  const layer1CenterX = useSharedValue(0);
  const layer1CenterY = useSharedValue(0);
  const layer1Progress = useSharedValue(0);
  const activeLayerRef = useRef(0);

  /**
   * Two layers take turns, so a new press starts a fresh wave while the
   * previous one is still fading out.
   */
  const handleTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      if (!isOff) {
        const previous = activeLayerRef.current;
        const next = previous === 0 ? 1 : 0;
        activeLayerRef.current = next;

        const previousProgress =
          previous === 0 ? layer0Progress : layer1Progress;
        const value = previousProgress.get();
        if (value > 0 && value < 2) {
          previousProgress.set(animateTo(motion, 2));
        }

        (next === 0 ? layer0CenterX : layer1CenterX).set(
          event.nativeEvent.locationX
        );
        (next === 0 ? layer0CenterY : layer1CenterY).set(
          event.nativeEvent.locationY
        );
        const nextProgress = next === 0 ? layer0Progress : layer1Progress;
        nextProgress.set(0);
        nextProgress.set(animateTo(motion, 1));
      }
      onTouchStart?.(event);
    },
    [
      isOff,
      motion,
      onTouchStart,
      layer0CenterX,
      layer0CenterY,
      layer0Progress,
      layer1CenterX,
      layer1CenterY,
      layer1Progress,
    ]
  );

  const release = useCallback(() => {
    if (!isOff) {
      (activeLayerRef.current === 0 ? layer0Progress : layer1Progress).set(
        animateTo(motion, 2)
      );
    }
  }, [isOff, motion, layer0Progress, layer1Progress]);

  const handleTouchEnd = useCallback(
    (event: GestureResponderEvent) => {
      release();
      onTouchEnd?.(event);
    },
    [release, onTouchEnd]
  );

  const handleTouchCancel = useCallback(
    (event: GestureResponderEvent) => {
      release();
      onTouchCancel?.(event);
    },
    [release, onTouchCancel]
  );

  const appOwned = useAppOwnedWorkletProperties(
    styles?.ripple,
    RIPPLE_LAYER_PROPERTIES,
    'PressableFeedback.Ripple'
  );

  const rLayer0Style = useAnimatedStyle(() =>
    computeRippleLayerStyle(
      width,
      height,
      layer0CenterX.get(),
      layer0CenterY.get(),
      layer0Progress.get(),
      appOwned
    )
  );

  const rLayer1Style = useAnimatedStyle(() =>
    computeRippleLayerStyle(
      width,
      height,
      layer1CenterX.get(),
      layer1CenterY.get(),
      layer1Progress.get(),
      appOwned
    )
  );

  return (
    <View
      ref={ref}
      className={containerClassName}
      style={[style, styles?.container]}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      {...restProps}
    >
      {isOff ? null : (
        <>
          <Animated.View
            pointerEvents="none"
            style={[rippleStyle, styles?.ripple, rLayer0Style, gradientStyle]}
          />
          <Animated.View
            pointerEvents="none"
            style={[rippleStyle, styles?.ripple, rLayer1Style, gradientStyle]}
          />
        </>
      )}
    </View>
  );
});

// --------------------------------------------------

PressableFeedbackRoot.displayName = DISPLAY_NAME.ROOT;
PressableFeedbackScale.displayName = DISPLAY_NAME.SCALE;
PressableFeedbackHighlight.displayName = DISPLAY_NAME.HIGHLIGHT;
PressableFeedbackRipple.displayName = DISPLAY_NAME.RIPPLE;

/**
 * Pressable container with a press scale and composable feedback parts.
 *
 * @component PressableFeedback
 * @description Wraps content to provide consistent press feedback. The root
 * shrinks a little while pressed (more on narrow elements than on wide ones)
 * and carries `data-pressed` / `data-disabled`, so the pressed state is a
 * class (`data-[pressed=true]:bg-*`) and animates. A transform class replaces
 * the default press scale; `animation={false}` removes it. Supports `asChild`
 * for rendering as a Slot (polymorphic).
 *
 * @component PressableFeedback.Scale
 * @description The same press scale on a child, for when the root should
 * not scale (`animation={false}` on the root).
 *
 * @component PressableFeedback.Highlight
 * @description Overlay that fades to its color while pressed; its `bg-*`
 * class sets the color and its alpha the strength.
 *
 * @component PressableFeedback.Ripple
 * @description A wave from the touch point. Its `classNames.ripple` `bg-*`
 * class sets the color and its alpha the strength; it stays a worklet,
 * timed by `animation={{ duration }}`.
 */
const PressableFeedback = Object.assign(PressableFeedbackRoot, {
  /** Press scale on a specific child element */
  Scale: PressableFeedbackScale,
  /** Overlay that fades in while pressed */
  Highlight: PressableFeedbackHighlight,
  /** Wave from the touch point */
  Ripple: PressableFeedbackRipple,
});

export { usePressableFeedback };
export default PressableFeedback;
