import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { useCSSVariable } from 'uniwind';
import { useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import {
  BASE_RIPPLE_PROGRESS_DURATION,
  BASE_RIPPLE_PROGRESS_DURATION_MIN,
  DEFAULT_HIGHLIGHT_OPACITY,
  DEFAULT_RIPPLE_OPACITY,
  DEFAULT_RIPPLE_SCALE,
  DEFAULT_SCALE,
  DISPLAY_NAME,
  HIGHLIGHT_DURATION,
  RIPPLE_REFERENCE_DIAGONAL,
  SCALE_DURATION,
  SCALE_REFERENCE_WIDTH,
} from './pressable-feedback.constants';
import { pressableFeedbackClassNames } from './pressable-feedback.styles';
import type {
  PressableFeedbackHighlightProps,
  PressableFeedbackProps,
  PressableFeedbackRippleProps,
  PressableFeedbackScaleAnimation,
  PressableFeedbackScaleProps,
} from './pressable-feedback.types';

interface PressableFeedbackContextValue {
  isPressed: boolean;
  size: { width: number; height: number };
  /** `animation="disable-all"` on the root. */
  isAllAnimationsDisabled: boolean;
}

const PressableFeedbackContext = createContext<PressableFeedbackContextValue | null>(null);

function usePressableFeedback() {
  const context = useContext(PressableFeedbackContext);
  if (!context) throw new Error('PressableFeedback parts must be used within PressableFeedback');
  return context;
}

const isOff = (animation: unknown) => animation === false || animation === 'disabled';

/** The pressed scale; heroui-native shrinks the change on wide views (300 / width). */
function pressedScale(animation: PressableFeedbackScaleAnimation | undefined, width: number) {
  const config = typeof animation === 'object' ? animation : undefined;
  const value = config?.value ?? DEFAULT_SCALE;
  const coefficient = config?.ignoreScaleCoefficient || width <= 0 ? 1 : SCALE_REFERENCE_WIDTH / width;
  return 1 - (1 - value) * coefficient;
}

/** A custom color, else the theme's foreground (heroui-native uses zinc-300 on dark and zinc-700 on light). */
function useFeedbackColor(color: string | undefined) {
  const foreground = useCSSVariable('--color-foreground');

  return color ?? foreground;
}

// --------------------------------------------------

function PressableFeedback({
  ref,
  onPress,
  onPressIn,
  onPressOut,
  isDisabled = false,
  children,
  animation,
  isAnimatedStyleActive = true,
  render,
  className,
  style,
  ...rest
}: PressableFeedbackProps) {
  const renderer = useContext(RendererContext);
  const root = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(root, ref);
  const [isPressed, setPressed] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // NitroUI has no onLayout: read the size after every layout pass.
  useLayoutEffect(() => {
    const measure = () => {
      const frame = root.current?.getFrame();
      if (!frame) return;
      setSize((previous) =>
        previous.width === frame.width && previous.height === frame.height
          ? previous
          : { width: frame.width, height: frame.height }
      );
    };
    measure();
    return renderer?.addLayoutListener(measure);
  }, [renderer]);

  const isAllAnimationsDisabled = animation === 'disable-all';
  const scaleAnimation = typeof animation === 'object' ? animation.scale : undefined;
  const isScaleOff = isOff(animation) || isAllAnimationsDisabled || !isAnimatedStyleActive || isOff(scaleAnimation);

  const props = {
    ...rest,
    ref: mergedRef,
    className: pressableFeedbackClassNames.root({ className }),
    style: { cornerCurve: 'continuous' as const, ...style },
    children,
    isDisabled,
    pressScale: isScaleOff ? (false as const) : pressedScale(scaleAnimation, size.width),
    onPress,
    onPressIn: () => {
      setPressed(true);
      onPressIn?.();
    },
    onPressOut: () => {
      setPressed(false);
      onPressOut?.();
    },
  };

  return (
    <PressableFeedbackContext.Provider value={{ isPressed, size, isAllAnimationsDisabled }}>
      <Render.Pressable render={render} renderState={{ isPressed, isDisabled }} {...props} />
    </PressableFeedbackContext.Provider>
  );
}

// --------------------------------------------------

/** Scales its children on press, for when the root's built-in scale is off (`animation={false}`). */
function PressableFeedbackScale({
  ref,
  animation,
  isAnimatedStyleActive = true,
  children,
  ...rest
}: PressableFeedbackScaleProps) {
  const { isPressed, size, isAllAnimationsDisabled } = usePressableFeedback();
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);
  const isActive = isAnimatedStyleActive && !isAllAnimationsDisabled && !isOff(animation);
  const scale = pressedScale(animation, size.width);

  useLayoutEffect(() => {
    const current = view.current;
    if (!current || !isActive) return;
    const target = isPressed ? scale : 1;
    current.animate(SCALE_DURATION, AnimationCurve.EaseOut, () => current.setScale(target, target, 1)).startAnimation();
  }, [isPressed, isActive, scale]);

  return (
    <View ref={mergedRef} {...rest}>
      {children}
    </View>
  );
}

// --------------------------------------------------

/** An absolute-fill tint that fades in while pressed (iOS-style feedback). */
function PressableFeedbackHighlight({
  ref,
  animation,
  isAnimatedStyleActive = true,
  className,
  style,
  ...rest
}: PressableFeedbackHighlightProps) {
  const { isPressed, isAllAnimationsDisabled } = usePressableFeedback();
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);
  const config = typeof animation === 'object' ? animation : undefined;
  const isActive = isAnimatedStyleActive && !isAllAnimationsDisabled && !isOff(animation);
  const [unpressed, pressed] = config?.opacity?.value ?? DEFAULT_HIGHLIGHT_OPACITY;
  const duration = (config?.opacity?.duration ?? HIGHLIGHT_DURATION * 1000) / 1000;
  const color = useFeedbackColor(config?.backgroundColor?.value);

  useLayoutEffect(() => {
    if (isActive && view.current) view.current.opacity = unpressed;
    // Only the starting opacity; presses animate from there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  useLayoutEffect(() => {
    const current = view.current;
    if (!current || !isActive) return;
    const target = isPressed ? pressed : unpressed;
    current
      .animate(duration, AnimationCurve.EaseOut, () => {
        current.opacity = target;
      })
      .startAnimation();
  }, [isPressed, isActive, pressed, unpressed, duration]);

  return (
    <View
      ref={mergedRef}
      isUserInteractionEnabled={false}
      className={pressableFeedbackClassNames.highlight({ className })}
      style={isActive ? { background: color, ...style } : style}
      {...rest}
    />
  );
}

// --------------------------------------------------

/**
 * A circle that spreads over the view while pressed and fades when released (Android-style
 * feedback). NitroUI's gestures don't report the touch point, so it grows from the center.
 */
function PressableFeedbackRipple({
  ref,
  animation,
  isAnimatedStyleActive = true,
  className,
  classNames,
  ...rest
}: PressableFeedbackRippleProps) {
  const { isPressed, size, isAllAnimationsDisabled } = usePressableFeedback();
  const circle = useRef<ViewRef>(null);
  const config = typeof animation === 'object' ? animation : undefined;
  const isActive = isAnimatedStyleActive && !isAllAnimationsDisabled && !isOff(animation);
  const opacity = config?.opacity?.value ?? DEFAULT_RIPPLE_OPACITY;
  const scale = config?.scale?.value ?? DEFAULT_RIPPLE_SCALE;
  const color = useFeedbackColor(config?.backgroundColor?.value);

  const diagonal = Math.sqrt(size.width ** 2 + size.height ** 2);
  const radius = diagonal * 1.25;
  const baseDuration = config?.progress?.baseDuration ?? BASE_RIPPLE_PROGRESS_DURATION;
  const minDuration = config?.progress?.minBaseDuration ?? BASE_RIPPLE_PROGRESS_DURATION_MIN;
  const coefficient =
    config?.progress?.ignoreDurationCoefficient || diagonal === 0 ? 1 : diagonal / RIPPLE_REFERENCE_DIAGONAL;
  const stepDuration = Math.min(Math.max(baseDuration * coefficient, minDuration), baseDuration * 2) / 1000;

  useLayoutEffect(() => {
    const current = circle.current;
    if (!current || !isActive) return;
    current.opacity = opacity[0];
    current.setScale(scale[0], scale[0], 1);
    // Only the starting state; presses animate from there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  useLayoutEffect(() => {
    const current = circle.current;
    if (!current || !isActive) return;
    // Pressing restarts the ripple; releasing fades it out from wherever it is.
    if (isPressed) {
      current.opacity = opacity[0];
      current.setScale(scale[0], scale[0], 1);
    }
    const step = isPressed ? 1 : 2;
    current
      .animate(stepDuration, AnimationCurve.EaseInOut, () => {
        current.opacity = opacity[step]!;
        current.setScale(scale[step]!, scale[step]!, 1);
      })
      .startAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPressed, isActive]);

  // The circle is always mounted (sized once the root is measured), so its starting state is set.
  const slots = pressableFeedbackClassNames.ripple();

  return (
    <View
      ref={ref}
      isUserInteractionEnabled={false}
      className={slots.container({ className: [className, classNames?.container] })}
      {...rest}
    >
      {isActive ? (
        <View
          ref={circle}
          className={slots.ripple({ className: classNames?.ripple })}
          layout={{
            left: size.width / 2 - radius,
            top: size.height / 2 - radius,
            width: radius * 2,
            height: radius * 2,
          }}
          style={{ cornerRadius: radius, background: color }}
        />
      ) : null}
    </View>
  );
}

// --------------------------------------------------

PressableFeedback.displayName = DISPLAY_NAME.ROOT;
PressableFeedbackScale.displayName = DISPLAY_NAME.SCALE;
PressableFeedbackHighlight.displayName = DISPLAY_NAME.HIGHLIGHT;
PressableFeedbackRipple.displayName = DISPLAY_NAME.RIPPLE;

/**
 * Compound PressableFeedback component
 *
 * @component PressableFeedback - A pressable container with a built-in scale on press (scaled
 * down less on wide views). `animation={false}` turns the scale off, `animation="disable-all"`
 * turns off the parts' animations too. `render` replaces its element (e.g. with a Card).
 *
 * @component PressableFeedback.Scale - Scales its children on press, for when the root's scale
 * is off.
 *
 * @component PressableFeedback.Highlight - Absolute-fill tint that fades in while pressed.
 *
 * @component PressableFeedback.Ripple - A circle that spreads from the center while pressed and
 * fades on release.
 */
const PressableFeedbackCompound = Object.assign(PressableFeedback, {
  /** Scale animation wrapper for applying scale to a specific child element */
  Scale: PressableFeedbackScale,
  /** Highlight overlay for iOS-style press feedback */
  Highlight: PressableFeedbackHighlight,
  /** Ripple overlay for Android-style press feedback */
  Ripple: PressableFeedbackRipple,
});

export default PressableFeedbackCompound;
