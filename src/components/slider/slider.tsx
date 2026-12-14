import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import { useIsRTL } from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  useMotionRootDisabled,
  useMotionTransition,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as SliderPrimitives from '../../primitives/slider';
import { useSlider } from '../../primitives/slider';
import type { SliderRenderProps } from '../../primitives/slider/slider.types';
import {
  clamp,
  normalizeValue,
  snapToStep,
  valueToPercent,
} from '../../primitives/slider/slider.utils';
import { DISPLAY_NAME, THUMB_KNOB_MOTION } from './slider.constants';
import sliderClassNames, { styleSheet } from './slider.styles';
import type {
  SliderFillProps,
  SliderOutputProps,
  SliderProps,
  SliderThumbProps,
  SliderTrackBackgroundProps,
  SliderTrackProps,
} from './slider.types';

/**
 * The knob resolves `className` before Reanimated sees the style, so its
 * `data-dragging` look (squeezed while dragged) runs as a CSS transition.
 */
const MotionKnob = createMotionComponent(View);

/** The thumb container and the fill take their position from a worklet */
const MotionThumb = createMotionComponent(SliderPrimitives.Thumb);
const MotionFill = createMotionComponent(SliderPrimitives.Fill);

// --------------------------------------------------
// Live values: the drag runs on the UI thread

/**
 * The thumbs' values as the UI thread sees them. A drag writes here first,
 * so the thumb and the fill follow the finger without waiting for React;
 * React hears about a value only when it changes by a step.
 */
interface SliderLive {
  values: SharedValue<number[]>;
  /** Drags that haven't ended on the JS thread yet */
  dragCountRef: RefObject<number>;
  /** Bumped when a drag ends, so the values sync once more */
  releaseCount: number;
  beginDrag: () => void;
  endDrag: () => void;
}

const SliderLiveContext = createContext<SliderLive | null>(null);

/**
 * The live values, synced from React (taps, a new `value`) whenever no
 * drag runs. During a drag they lead React, so a sync would move the thumb
 * back a step; after it, they take the committed value again, which also
 * undoes a change a controlled `value` didn't accept.
 */
/**
 * The slider's state as data attributes for the parts that don't belong to
 * one thumb (track, fill, output): dragging while any thumb is dragged
 */
function useSliderDataAttributes() {
  const { values, isDisabled, isThumbDragging } = useSlider();
  return toDataAttributes({
    dragging: values.some((_, index) => isThumbDragging(index)),
    disabled: isDisabled,
  });
}

function useSliderLive(values: number[]): SliderLive {
  const live = useContext(SliderLiveContext);
  if (!live) {
    throw new Error('Slider parts must be used within Slider');
  }

  const { values: liveValues, dragCountRef, releaseCount } = live;
  useLayoutEffect(() => {
    if (dragCountRef.current === 0) {
      liveValues.set([...values]);
    }
  }, [values, releaseCount, liveValues, dragCountRef]);

  return live;
}

// --------------------------------------------------

const SliderRoot = forwardRef<ViewRef, SliderProps>((props, ref) => {
  const {
    children,
    orientation = 'horizontal',
    isDisabled = false,
    animation,
    className,
    style,
    ...primitiveProps
  } = props;

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  // The first values come from the props, so the first frame is placed
  // right; the parts sync them from the primitive's state after that
  const { minValue = 0, maxValue = 100 } = primitiveProps;
  const liveValues = useSharedValue(() =>
    normalizeValue(
      primitiveProps.value ?? primitiveProps.defaultValue ?? minValue
    ).map((value) => clamp(value, minValue, maxValue))
  );
  const dragCountRef = useRef(0);
  const [releaseCount, setReleaseCount] = useState(0);

  const beginDrag = useCallback(() => {
    dragCountRef.current += 1;
  }, []);

  const endDrag = useCallback(() => {
    dragCountRef.current = Math.max(0, dragCountRef.current - 1);
    setReleaseCount((count) => count + 1);
  }, []);

  const liveContextValue = useMemo<SliderLive>(
    () => ({
      values: liveValues,
      dragCountRef,
      releaseCount,
      beginDrag,
      endDrag,
    }),
    [liveValues, releaseCount, beginDrag, endDrag]
  );

  const rootClassName = sliderClassNames.root({
    orientation,
    className,
  });

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <SliderLiveContext.Provider value={liveContextValue}>
        <SliderPrimitives.Root
          ref={ref}
          orientation={orientation}
          isDisabled={isDisabled}
          className={rootClassName}
          style={style}
          {...primitiveProps}
          {...toDataAttributes({ disabled: isDisabled })}
        >
          {children}
        </SliderPrimitives.Root>
      </SliderLiveContext.Provider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const SliderOutput = forwardRef<ViewRef, SliderOutputProps>((props, ref) => {
  const { children, className, classNames, textProps, style, ...restProps } =
    props;

  const { className: textClassNameProps, ...restTextProps } = textProps ?? {};

  const { values, orientation, isDisabled, getThumbValueLabel } = useSlider();
  const dataAttributes = useSliderDataAttributes();

  const { container: containerSlot, text: textSlot } =
    sliderClassNames.output();

  const containerClassName = containerSlot({
    className: [className, classNames?.container],
  });
  const textClassName = textSlot({
    className: [textClassNameProps, classNames?.text],
  });

  const defaultContent = values
    .map((_, i) => getThumbValueLabel(i))
    .join(' – ');

  const resolvedChildren =
    typeof children === 'function'
      ? children({
          state: { values, getThumbValueLabel },
          orientation,
          isDisabled,
        })
      : children;

  return (
    <SliderPrimitives.Output
      ref={ref}
      className={containerClassName}
      style={style}
      {...restProps}
      {...dataAttributes}
    >
      {resolvedChildren ?? (
        <HeroText
          className={textClassName}
          {...restTextProps}
          {...dataAttributes}
        >
          {defaultContent}
        </HeroText>
      )}
    </SliderPrimitives.Output>
  );
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the track
 * surface. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
const SliderTrackBackground = forwardRef<ViewRef, SliderTrackBackgroundProps>(
  ({ className, ...props }, ref) => {
    const trackBackgroundClassName = sliderClassNames.trackBackground({
      className,
    });

    return (
      <ThemeBackground
        ref={ref}
        className={trackBackgroundClassName}
        fallbackColor="default"
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const SliderTrack = forwardRef<ViewRef, SliderTrackProps>((props, ref) => {
  const {
    children,
    className,
    style,
    hitSlop = 8,
    background,
    ...restProps
  } = props;

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const {
    minValue,
    maxValue,
    orientation,
    isDisabled,
    handleTapAtValue,
    trackSize,
    thumbSize,
  } = useSlider();
  const dataAttributes = useSliderDataAttributes();

  const trackClassName = sliderClassNames.track({
    orientation,
    className,
  });

  const isRTL = useIsRTL();

  const handleTapRef = useRef(handleTapAtValue);
  handleTapRef.current = handleTapAtValue;

  const tapGesture = useMemo(() => {
    const effectiveTrackSize = trackSize - thumbSize;

    return Gesture.Tap()
      .runOnJS(true)
      .enabled(!isDisabled)
      .onEnd((event) => {
        if (effectiveTrackSize <= 0) return;

        const pos = orientation === 'horizontal' ? event.x : event.y;
        // Tap coordinates are physical; measure from the leading edge, which
        // is the right side in RTL layouts
        const adjustedPos =
          orientation === 'horizontal'
            ? isRTL
              ? trackSize - pos - thumbSize / 2
              : pos - thumbSize / 2
            : trackSize - pos - thumbSize / 2;

        const pct = clamp(adjustedPos / effectiveTrackSize, 0, 1);
        const rawValue = minValue + pct * (maxValue - minValue);
        handleTapRef.current(rawValue);
      });
  }, [
    trackSize,
    thumbSize,
    isDisabled,
    orientation,
    minValue,
    maxValue,
    isRTL,
  ]);

  /**
   * Background layer rendered behind the track surface.
   * - `undefined`: theme-aware default when the active theme registers
   *   default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground ? (
      <SliderTrackBackground />
    ) : null;

  return (
    <GestureDetector gesture={tapGesture}>
      <SliderPrimitives.Track
        ref={ref}
        className={trackClassName}
        style={[styleSheet.borderCurve, style]}
        hitSlop={hitSlop}
        {...restProps}
        {...dataAttributes}
      >
        {typeof children === 'function' ? (
          (renderProps: SliderRenderProps) => (
            <>
              {backgroundElement}
              {children(renderProps)}
            </>
          )
        ) : (
          <>
            {backgroundElement}
            {children}
          </>
        )}
      </SliderPrimitives.Track>
    </GestureDetector>
  );
});

// --------------------------------------------------

const SliderFill = forwardRef<ViewRef, SliderFillProps>((props, ref) => {
  const { className, style, ...restProps } = props;

  const { values, minValue, maxValue, orientation, trackSize, thumbSize } =
    useSlider();
  const { values: liveValues } = useSliderLive(values);
  const dataAttributes = useSliderDataAttributes();

  const fillClassName = sliderClassNames.fill({ orientation, className });

  const effectiveTrackSize = trackSize - thumbSize;

  const fillStyle = useAnimatedStyle(() => {
    const current = liveValues.get();
    const isSingleThumb = current.length <= 1;
    const startPercent = isSingleThumb
      ? 0
      : valueToPercent(current[0] ?? minValue, minValue, maxValue);
    const endPercent = valueToPercent(
      current[current.length - 1] ?? minValue,
      minValue,
      maxValue
    );

    const offset = startPercent * effectiveTrackSize;
    const size = Math.max(
      (endPercent - startPercent) * effectiveTrackSize + thumbSize,
      thumbSize
    );

    // Anchor to the Yoga-logical leading edge so the fill grows in the
    // correct direction in both LTR and RTL layouts
    return orientation === 'horizontal'
      ? { start: offset, width: size }
      : { bottom: offset, height: size };
  });

  const fillMotionLayer = useMemo<MotionLayer>(
    () => ({ base: styleSheet.borderCurve, animated: fillStyle }),
    [fillStyle]
  );

  return (
    <MotionFill
      ref={ref}
      className={fillClassName}
      style={style}
      motionLayer={fillMotionLayer}
      {...restProps}
      {...dataAttributes}
    />
  );
});

// --------------------------------------------------

const SliderThumb = forwardRef<ViewRef, SliderThumbProps>((props, ref) => {
  const {
    index = 0,
    isDisabled: thumbDisabled,
    animation,
    className,
    classNames,
    styles: stylesProp,
    style,
    hitSlop = 12,
    onTouchEnd,
    children,
    ...restProps
  } = props;

  const {
    values,
    minValue,
    maxValue,
    step,
    orientation,
    isDisabled: sliderDisabled,
    isThumbDragging,
    updateValue,
    setThumbDragging,
    trackSize,
    thumbSize,
  } = useSlider();
  const { values: liveValues, beginDrag, endDrag } = useSliderLive(values);

  const disabled = thumbDisabled ?? sliderDisabled;
  const isDragging = isThumbDragging(index);
  const thumbDataAttributes = toDataAttributes({
    dragging: isDragging,
    disabled,
  });
  const isRTL = useIsRTL();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const transition = useMotionTransition({
    animation,
    defaults: THUMB_KNOB_MOTION,
    isAllAnimationsDisabled,
  });

  const knobMotionLayer = useMemo<MotionLayer>(
    () => ({ base: styleSheet.borderCurve, transition }),
    [transition]
  );

  const { thumbContainer: containerSlot, thumbKnob: knobSlot } =
    sliderClassNames.thumb({ orientation });

  const thumbContainerClassName = containerSlot({
    className: [className, classNames?.thumbContainer],
  });
  const thumbKnobClassName = knobSlot({
    className: classNames?.thumbKnob,
  });

  const effectiveTrackSize = trackSize - thumbSize;

  // The JS side of the drag: the gesture calls these through
  // `scheduleOnRN`, so they stay stable while React re-renders
  const updateValueRef = useRef(updateValue);
  updateValueRef.current = updateValue;

  const setThumbDraggingRef = useRef(setThumbDragging);
  setThumbDraggingRef.current = setThumbDragging;

  const handleDragBegin = useCallback(() => {
    beginDrag();
    setThumbDraggingRef.current(index, true);
  }, [beginDrag, index]);

  const handleDragChange = useCallback(
    (value: number) => {
      updateValueRef.current(index, value);
    },
    [index]
  );

  const handleDragEnd = useCallback(() => {
    setThumbDraggingRef.current(index, false);
    endDrag();
  }, [endDrag, index]);

  const startValue = useSharedValue(0);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        .onBegin(() => {
          'worklet';
          startValue.set(liveValues.get()[index] ?? minValue);
          scheduleOnRN(handleDragBegin);
        })
        .onUpdate((event) => {
          'worklet';
          // Gesture translation is physical; in RTL, dragging towards the
          // physical left (negative translationX) increases the value
          const delta =
            orientation === 'horizontal'
              ? isRTL
                ? -event.translationX
                : event.translationX
              : -event.translationY;
          const valueDelta =
            effectiveTrackSize > 0
              ? (delta / effectiveTrackSize) * (maxValue - minValue)
              : 0;
          const snapped = snapToStep(
            clamp(startValue.get() + valueDelta, minValue, maxValue),
            minValue,
            maxValue,
            step
          );

          // Adjacent thumbs are boundaries: a thumb never crosses them
          const current = liveValues.get();
          const lower = index > 0 ? (current[index - 1] ?? minValue) : minValue;
          const upper =
            index < current.length - 1
              ? (current[index + 1] ?? maxValue)
              : maxValue;
          const next = clamp(snapped, lower, upper);

          // React hears only about a new step, not every move
          if (next === current[index]) return;
          liveValues.modify((list) => {
            'worklet';
            list[index] = next;
            return list;
          });
          scheduleOnRN(handleDragChange, next);
        })
        .onFinalize(() => {
          'worklet';
          scheduleOnRN(handleDragEnd);
        }),
    [
      disabled,
      index,
      minValue,
      maxValue,
      step,
      orientation,
      effectiveTrackSize,
      isRTL,
      startValue,
      liveValues,
      handleDragBegin,
      handleDragChange,
      handleDragEnd,
    ]
  );

  const positionStyle = useAnimatedStyle(() => {
    const value = liveValues.get()[index] ?? minValue;
    const offset =
      valueToPercent(value, minValue, maxValue) * effectiveTrackSize;

    // Yoga-logical `start` resolves to the correct physical side per direction
    return orientation === 'horizontal'
      ? { start: offset }
      : { bottom: offset };
  });

  const thumbMotionLayer = useMemo<MotionLayer>(
    () => ({ base: styleSheet.borderCurve, animated: positionStyle }),
    [positionStyle]
  );

  const handleTouchEnd = (event: GestureResponderEvent) => {
    setThumbDraggingRef.current(index, false);
    onTouchEnd?.(event);
  };

  return (
    <GestureDetector gesture={panGesture}>
      <MotionThumb
        ref={ref}
        index={index}
        className={thumbContainerClassName}
        style={[stylesProp?.thumbContainer, style]}
        motionLayer={thumbMotionLayer}
        onTouchEnd={handleTouchEnd}
        hitSlop={hitSlop}
        {...restProps}
        {...thumbDataAttributes}
      >
        {children ?? (
          <MotionKnob
            className={thumbKnobClassName}
            style={stylesProp?.thumbKnob}
            motionLayer={knobMotionLayer}
            {...thumbDataAttributes}
          />
        )}
      </MotionThumb>
    </GestureDetector>
  );
});

// --------------------------------------------------

SliderRoot.displayName = DISPLAY_NAME.ROOT;
SliderOutput.displayName = DISPLAY_NAME.OUTPUT;
SliderTrack.displayName = DISPLAY_NAME.TRACK;
SliderTrackBackground.displayName = DISPLAY_NAME.TRACK_BACKGROUND;
SliderFill.displayName = DISPLAY_NAME.FILL;
SliderThumb.displayName = DISPLAY_NAME.THUMB;

// --------------------------------------------------

/**
 * Compound Slider component with sub-components
 *
 * @component Slider - Main container that manages slider value state, orientation,
 * and provides context to all sub-components. Supports single value and range modes.
 *
 * @component Slider.Output - Optional display of current value(s). Supports render
 * functions for custom formatting. Shows formatted value label by default.
 *
 * @component Slider.Track - Sizing container for Fill and Thumb elements. Sets the
 * cross-axis dimension (h-5 horizontal, w-5 vertical) and centers Thumb via Yoga
 * alignment. Reports its layout size for position calculations. Supports tap-to-position
 * and render functions for dynamic content (e.g. multiple thumbs for range sliders).
 *
 * @component Slider.TrackBackground - Absolute-fill background container behind the
 * track surface. With no children, the active library theme decides the default
 * content (e.g. a glass blur layer)
 *
 * @component Slider.Fill - Responsive fill bar that stretches full cross-axis of Track
 * (via inset-y-0 / inset-x-0). Only main-axis position (left + width) is computed.
 *
 * @component Slider.Thumb - Draggable thumb element using react-native-gesture-handler.
 * Centered on the cross-axis by Track's Yoga alignment (no manual offset needed).
 * Size is set via className and measured via onLayout into thumbSize context.
 * Animates scale on press via react-native-reanimated. Each thumb gets `role="slider"`
 * with full `accessibilityValue` from the primitive layer.
 *
 * Architecture:
 * All value logic, accessibility, state management, dragging state, track/thumb
 * measurement, and onChangeEnd lifecycle are managed by the primitive context
 * (`useSlider`). The component layer is purely for styling, animations,
 * and gesture handling.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/slider
 */
const CompoundSlider = Object.assign(SliderRoot, {
  /** @optional Value display with optional render function */
  Output: SliderOutput,
  /** @optional Sizing container for fill and thumbs, supports tap-to-position */
  Track: SliderTrack,
  /** Track background - absolute-fill container behind the track surface */
  TrackBackground: SliderTrackBackground,
  /** @optional Responsive fill bar stretching full cross-axis */
  Fill: SliderFill,
  /** @optional Draggable thumb with gesture support, centered by Track alignment */
  Thumb: SliderThumb,
});

export { useSlider };
export default CompoundSlider;
