import type { ViewProps, ViewStyle } from 'react-native';
import type { HeroTextProps } from '../../helpers/internal/components/hero-text';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import type { ElementSlots } from '../../helpers/internal/types/theme';
import type {
  FillProps as PrimitiveFillProps,
  OutputProps as PrimitiveOutputProps,
  RootProps as PrimitiveRootProps,
  ThumbProps as PrimitiveThumbProps,
  TrackProps as PrimitiveTrackProps,
} from '../../primitives/slider/slider.types';
import type { OutputSlots, ThumbSlots } from './slider.styles';

/**
 * Props for the Slider root component.
 * Extends the primitive Root props with visual styling.
 *
 * Value-related props (value, defaultValue, onChange, onChangeEnd, minValue,
 * maxValue, step, formatOptions, orientation, isDisabled, aria-label) are
 * inherited from the primitive and do not need to be redeclared.
 */
interface SliderProps extends PrimitiveRootProps {
  /** Additional CSS classes */
  className?: string;

  /**
   * Animation configuration for slider
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Props for the Slider.Output sub-component.
 * Displays the current slider value as formatted text.
 */
interface SliderOutputProps extends PrimitiveOutputProps {
  /** Additional CSS classes for the output container */
  className?: string;

  /** Additional CSS classes for output slots (container, text) */
  classNames?: ElementSlots<OutputSlots>;

  /** Props forwarded to the inner Text component when using the default text content */
  textProps?: Omit<HeroTextProps, 'children'>;
}

/**
 * Props for the Slider.Track sub-component.
 * Container for Fill and Thumb elements.
 */
interface SliderTrackProps extends PrimitiveTrackProps {
  /** Additional CSS classes */
  className?: string;

  /**
   * Background layer rendered behind the track surface.
   * - `undefined` (default): renders `Slider.TrackBackground` when the
   *   active library theme registers default background content (e.g.
   *   `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Slider.TrackBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Slider.TrackBackground sub-component.
 * Generic absolute-fill container behind the track surface. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
type SliderTrackBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Props for the Slider.Fill sub-component.
 * Visual representation of the selected range.
 */
interface SliderFillProps extends PrimitiveFillProps {
  /** Additional CSS classes */
  className?: string;
}

/**
 * What the thumb knob animates with tuned timing: its squeeze while dragged
 * (`transform`). Every other visual property animates on the base timing.
 */
type SliderThumbChannel = 'transform';

/**
 * Motion of the thumb knob: its squeeze while dragged (`data-dragging`,
 * `scale-90` by default) and every other change you style on it.
 * - `undefined`: default motion: a 315 ms spring with a little bounce
 * - `false`: the knob changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { transform: { duration: 315, bounce: 0.25 } }
 *
 * @example
 * <Slider.Thumb animation={{ duration: 200, bounce: 0.5 }} />
 */
type SliderThumbAnimation = MotionAnimation<{
  /** Slider.Thumb: the knob squeeze while dragged */
  transform?: Motion | false;
}>;

/**
 * Props for the Slider.Thumb sub-component.
 * Two-slot thumb: outer container (positioning + accent bg) wrapping
 * an inner knob (foreground + shadow + scale animation).
 */
interface SliderThumbProps extends PrimitiveThumbProps {
  /**
   * Whether this individual thumb is disabled
   */
  isDisabled?: boolean;

  /** How the knob moves between states, see {@link SliderThumbAnimation} */
  animation?: SliderThumbAnimation;

  /**
   * Classes for the thumb container. It carries `data-dragging` and
   * `data-disabled`, so a custom thumb (`children`) can style its dragging
   * look; the change applies at once, as the container is not animated.
   */
  className?: string;

  /**
   * Classes for the slots
   * - `thumbContainer`: the container, as `className`
   * - `thumbKnob`: the default knob. It carries `data-dragging` and
   *   `data-disabled`; `data-[dragging=true]:scale-90` is its default
   *   squeeze, so a transform class replaces it and animates
   */
  classNames?: ElementSlots<ThumbSlots>;

  /** Inline styles for the slots: raw overrides, the knob's wins over its own motion */
  styles?: {
    thumbContainer?: ViewStyle;
    thumbKnob?: MotionStyle;
  };
}

export type {
  SliderFillProps,
  SliderOutputProps,
  SliderProps,
  SliderThumbAnimation,
  SliderThumbChannel,
  SliderThumbProps,
  SliderTrackBackgroundProps,
  SliderTrackProps,
};
