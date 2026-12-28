import { useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  GestureRecognizerState,
  PanGestureRecognizer,
  View,
  type ViewRef,
} from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { HeroText } from '../../helpers/internal/components';
import { useThemeShadow, toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import { DEFAULT_THUMB_SCALE, DISPLAY_NAME, THUMB_SPRING_CONFIG } from './slider.constants';
import { SliderContext, SliderTrackContext, useSlider } from './slider.context';
import { sliderClassNames } from './slider.styles';
import type {
  SliderFillProps,
  SliderOrientation,
  SliderOutputProps,
  SliderProps,
  SliderRenderProps,
  SliderThumbProps,
  SliderTrackProps,
  SliderValue,
} from './slider.types';
import { clamp, formatValue, snapToStep } from './slider.utils';

/** Calls `onSize` with a view's main-axis length after every layout pass that changes it. */
function useMainAxisSize(
  view: RefObject<ViewRef | null>,
  orientation: SliderOrientation,
  onSize: (size: number) => void
) {
  const renderer = useContext(RendererContext);
  useLayoutEffect(() => {
    if (renderer === undefined) return undefined;
    let last = -1;
    const measure = () => {
      const current = view.current;
      if (!current) return;
      const { width, height } = current.getFrame();
      const size = orientation === 'horizontal' ? width : height;
      if (size === last) return;
      last = size;
      onSize(size);
    };
    measure();
    return renderer.addLayoutListener(measure);
  }, [renderer, view, orientation, onSize]);
}

// --------------------------------------------------

function SliderRoot({
  children,
  value: valueProp,
  defaultValue,
  onChange,
  onChangeEnd,
  minValue = 0,
  maxValue = 100,
  step = 1,
  formatOptions,
  orientation = 'horizontal',
  isDisabled = false,
  animation,
  render,
  className,
  ...rest
}: SliderProps) {
  const isArray = Array.isArray(valueProp ?? defaultValue);
  const [uncontrolled, setUncontrolled] = useState<SliderValue>(defaultValue ?? minValue);
  const value = valueProp ?? uncontrolled;
  const values = (Array.isArray(value) ? value : [value]).map((v) => clamp(v, minValue, maxValue));

  const [trackSize, setTrackSize] = useState(0);
  const [thumbSize, setThumbSize] = useState(0);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const latest = useRef(value);
  latest.current = value;

  // A thumb can't cross its neighbours.
  const updateValue = (index: number, next: number) => {
    const nextValues = [...values];
    nextValues[index] = clamp(next, values[index - 1] ?? minValue, values[index + 1] ?? maxValue);
    if (nextValues[index] === values[index]) return;
    const nextValue = isArray ? nextValues : (nextValues[0] ?? minValue);
    latest.current = nextValue;
    setUncontrolled(nextValue);
    onChange?.(nextValue);
  };

  const setThumbDragging = (index: number, isDragging: boolean) => {
    setDraggingIndex(isDragging ? index : null);
    if (!isDragging) onChangeEnd?.(latest.current);
  };

  return (
    <SliderContext.Provider
      value={{
        values,
        minValue,
        maxValue,
        step,
        orientation,
        isDisabled,
        isAllAnimationsDisabled: animation === 'disable-all',
        getThumbPercent: (index) =>
          maxValue === minValue ? 0 : ((values[index] ?? minValue) - minValue) / (maxValue - minValue),
        getThumbValueLabel: (index) => formatValue(values[index] ?? minValue, formatOptions),
        updateValue,
        draggingIndex,
        setThumbDragging,
        trackSize,
        setTrackSize,
        thumbSize,
        setThumbSize,
      }}
    >
      <Render.View
        render={render}
        renderState={{ isDisabled, orientation }}
        className={sliderClassNames.root({ orientation, isDisabled, className })}
        {...rest}
      >
        {children}
      </Render.View>
    </SliderContext.Provider>
  );
}

// --------------------------------------------------

function useRenderProps(): SliderRenderProps {
  const { values, getThumbValueLabel, orientation, isDisabled } = useSlider();
  return { state: { values, getThumbValueLabel }, orientation, isDisabled };
}

function SliderOutput({ children, className, classNames, textProps, ...rest }: SliderOutputProps) {
  const renderProps = useRenderProps();
  const { container, text } = sliderClassNames.output();
  const content = typeof children === 'function' ? children(renderProps) : children;
  const { className: textClassName, ...restTextProps } = textProps ?? {};
  const label = renderProps.state.values.map((_, i) => renderProps.state.getThumbValueLabel(i)).join(' – ');

  return (
    <View className={container({ className: [className, classNames?.container] })} {...rest}>
      {content ?? (
        <HeroText className={text({ className: [textClassName, classNames?.text] })} {...restTextProps}>
          {label}
        </HeroText>
      )}
    </View>
  );
}

// --------------------------------------------------

/**
 * Holds the fill and thumbs. heroui-native also moves the nearest thumb to a tap on the track;
 * NitroUI's gesture recognizers report no touch location, so here the thumbs are dragged only.
 */
function SliderTrack({ ref, children, className, style, ...rest }: SliderTrackProps) {
  const { orientation, setTrackSize } = useSlider();
  const renderProps = useRenderProps();
  const track = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(track, ref);
  useMainAxisSize(track, orientation, setTrackSize);

  return (
    <SliderTrackContext.Provider value={track}>
      <View
        ref={mergedRef}
        className={sliderClassNames.track({ orientation, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        {...rest}
      >
        {typeof children === 'function' ? children(renderProps) : children}
      </View>
    </SliderTrackContext.Provider>
  );
}

// --------------------------------------------------

function SliderFill({ className, style, layout, ...rest }: SliderFillProps) {
  const { values, orientation, getThumbPercent, trackSize, thumbSize } = useSlider();
  const isRange = values.length > 1;
  const start = isRange ? getThumbPercent(0) : 0;
  const end = getThumbPercent(values.length - 1);
  const room = trackSize - thumbSize;
  const offset = start * room;
  const length = Math.max((end - start) * room + thumbSize, thumbSize);

  return (
    <View
      className={sliderClassNames.fill({ orientation, className })}
      style={{ cornerCurve: 'continuous', ...style }}
      layout={{
        ...layout,
        position: 'absolute',
        ...(orientation === 'horizontal' ? { left: offset, width: length } : { bottom: offset, height: length }),
      }}
      {...rest}
    />
  );
}

// --------------------------------------------------

/** Dragged with a pan; the knob scales down (spring) while dragging. */
function SliderThumb({
  ref,
  children,
  index = 0,
  isDisabled: thumbDisabled,
  animation,
  className,
  classNames,
  style,
  layout,
  ...rest
}: SliderThumbProps) {
  const slider = useSlider();
  const { orientation, getThumbPercent, trackSize, thumbSize, setThumbSize } = slider;
  const track = useContext(SliderTrackContext);
  const thumb = useRef<ViewRef>(null);
  const knob = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(thumb, ref);
  useMainAxisSize(thumb, orientation, setThumbSize);

  const isDisabled = thumbDisabled ?? slider.isDisabled;
  const isDragging = slider.draggingIndex === index;

  // The pan is created once; its callback reads the latest render.
  const latest = useRef({ slider, index, trackSize, thumbSize });
  latest.current = { slider, index, trackSize, thumbSize };
  const [pan] = useState(() => {
    const gesture = new PanGestureRecognizer();
    let startValue = 0;
    gesture.onPan = (recognizer) => {
      const { slider: s, index: i, trackSize: size, thumbSize: thumbLength } = latest.current;
      const trackView = track.current;
      switch (recognizer.state) {
        case GestureRecognizerState.Began:
          startValue = s.values[i] ?? s.minValue;
          s.setThumbDragging(i, true);
          break;
        case GestureRecognizerState.Changed: {
          const room = size - thumbLength;
          if (!trackView || room <= 0) return;
          const translation = recognizer.translation(trackView);
          const delta = s.orientation === 'horizontal' ? translation.x : -translation.y;
          const next = startValue + (delta / room) * (s.maxValue - s.minValue);
          s.updateValue(i, snapToStep(clamp(next, s.minValue, s.maxValue), s.minValue, s.maxValue, s.step));
          break;
        }
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed:
          s.setThumbDragging(i, false);
          break;
      }
    };
    return gesture;
  });
  useEffect(() => {
    pan.isEnabled = !isDisabled;
  }, [pan, isDisabled]);

  // Knob scale: springs to the dragging scale and back.
  const isAnimated = !slider.isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation.scale : undefined;
  const [idle, dragging] = config?.value ?? DEFAULT_THUMB_SCALE;
  const spring = toNativeSpring({ ...THUMB_SPRING_CONFIG, ...config?.springConfig });
  const scale = isDragging ? dragging : idle;
  useLayoutEffect(() => {
    const view = knob.current;
    if (!view) return;
    if (!isAnimated) {
      view.setScale(scale, scale, 1);
      return;
    }
    view.animateSpring(spring.duration, spring.dampingRatio, () => view.setScale(scale, scale, 1)).startAnimation();
  }, [scale, isAnimated, spring.duration, spring.dampingRatio]);

  const fieldShadow = useThemeShadow('field');

  const { thumbContainer, thumbKnob } = sliderClassNames.thumb({ orientation });
  const offset = getThumbPercent(index) * Math.max(trackSize - thumbSize, 0);

  return (
    <View
      ref={mergedRef}
      className={thumbContainer({ className: [className, classNames?.thumbContainer] })}
      style={{ cornerCurve: 'continuous', ...style }}
      layout={{ ...layout, position: 'absolute', ...(orientation === 'horizontal' ? { left: offset } : { bottom: offset }) }}
      gestureRecognizers={[pan]}
      {...rest}
    >
      {children ?? (
        <View
          ref={knob}
          className={thumbKnob({ className: classNames?.thumbKnob })}
          style={{ cornerCurve: 'continuous', boxShadow: fieldShadow }}
        />
      )}
    </View>
  );
}

// --------------------------------------------------

SliderRoot.displayName = DISPLAY_NAME.ROOT;
SliderOutput.displayName = DISPLAY_NAME.OUTPUT;
SliderTrack.displayName = DISPLAY_NAME.TRACK;
SliderFill.displayName = DISPLAY_NAME.FILL;
SliderThumb.displayName = DISPLAY_NAME.THUMB;

/**
 * Compound Slider component
 *
 * @component Slider - Holds the value (one number, or an array for a range), bounds, step and orientation.
 * @component Slider.Output - The formatted value(s), or a render function.
 * @component Slider.Track - Holds the fill and thumbs; its children may be a render function.
 * @component Slider.Fill - The filled part of the track.
 * @component Slider.Thumb - A draggable thumb; `index` picks its value in a range.
 */
const CompoundSlider = Object.assign(SliderRoot, {
  Output: SliderOutput,
  Track: SliderTrack,
  Fill: SliderFill,
  Thumb: SliderThumb,
});

export default CompoundSlider;
