import type { ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionPressableStyle,
  MotionRootAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import type {
  IndicatorProps as RadioPrimitiveIndicatorProps,
  RootProps as RadioPrimitiveRootProps,
} from '../../primitives/radio';

/**
 * Render function props for Radio children
 */
export interface RadioRenderProps {
  /** Whether the radio is selected */
  isSelected: boolean;
  /** Whether the radio is disabled */
  isDisabled: boolean;
  /** Whether the radio is invalid */
  isInvalid: boolean;
  /** Whether the radio, or the ControlField around it, is pressed */
  isPressed: boolean;
}

/**
 * Motion of the radio root.
 * - `undefined`: default motion
 * - `false`: root changes apply instantly; the indicator and thumb still
 *   animate
 * - `'disable-all'`: no motion for the root and every part inside
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings. Every
 *   visual property animates; layout properties only when named.
 *
 * The root has no motion of its own by default: it animates the state
 * classes you add, e.g. `data-[pressed=true]:scale-95`.
 *
 * @example
 * <Radio className="data-[pressed=true]:scale-95" animation={{ duration: 150 }} />
 */
export type RadioRootAnimation = MotionRootAnimation;

/**
 * Props for the Radio root component.
 *
 * Works in two modes:
 * - **Standalone**: Uses `isSelected` / `onSelectedChange` directly.
 * - **Inside RadioGroup**: Uses `value` prop; `isSelected` is derived from group context.
 */
export interface RadioProps
  extends Omit<RadioPrimitiveRootProps, 'children' | 'style'> {
  /** Radio content, or a render function */
  children?: React.ReactNode | ((props: RadioRenderProps) => React.ReactNode);

  /**
   * Classes for the radio. Each state is a data attribute: `data-selected`,
   * `data-pressed` (the radio or the ControlField around it is pressed),
   * `data-disabled`, `data-invalid`.
   *
   * @example
   * <Radio className="data-[pressed=true]:scale-95" />
   */
  className?: string;

  /**
   * Raw override: wins over className and the radio's own motion. Accepts
   * CSS animations and transitions, `useAnimatedStyle` results, or a function
   * of the pressed state.
   */
  style?: MotionPressableStyle;

  /** How the radio moves between states. See {@link RadioRootAnimation}. */
  animation?: RadioRootAnimation;
}

/**
 * Motion of the indicator (the radio circle).
 * - `undefined`: default motion: the selected and invalid colors fade on
 *   the base timing (200 ms, `ease-out`)
 * - `false`: the indicator changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @example
 * <Radio.Indicator animation={{ backgroundColor: { duration: 400 } }} />
 */
export type RadioIndicatorAnimation = MotionAnimation;

/**
 * Props for Radio.Indicator component
 */
export interface RadioIndicatorProps
  extends Omit<RadioPrimitiveIndicatorProps, 'children' | 'style'> {
  /** Indicator content */
  children?: React.ReactNode;

  /**
   * Classes for the indicator. Same data attributes as the radio:
   * `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`.
   *
   * @example
   * <Radio.Indicator className="size-8 data-[selected=true]:bg-success" />
   */
  className?: string;

  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;

  /** How the indicator moves between states. See {@link RadioIndicatorAnimation}. */
  animation?: RadioIndicatorAnimation;

  /**
   * Background layer rendered behind the indicator content.
   * - `undefined` (default): renders `Radio.IndicatorBackground` for the
   *   secondary variant (while unselected and valid — selection / invalid
   *   states paint their own colors) when the active library theme registers
   *   default background content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Radio.IndicatorBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Radio.IndicatorBackground sub-component.
 * Generic absolute-fill container behind the indicator content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type RadioIndicatorBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * What the thumb animates with tuned timing: its scale into place, and its
 * opacity, which changes at once unless given a timing. Every other visual
 * property animates on the base timing.
 */
export type RadioIndicatorThumbChannel = 'transform' | 'opacity';

/**
 * Motion of the indicator thumb.
 * - `undefined`: default motion
 * - `false`: the thumb appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { transform: { duration: 250, easing: 'ease-out' }, opacity: false }
 *
 * @example
 * // A bouncy scale in, fading in instead of appearing at once
 * <Radio.IndicatorThumb animation={{ transform: { duration: 400, bounce: 0.4 }, opacity: { duration: 200 } }} />
 */
export type RadioIndicatorThumbAnimation = MotionAnimation<{
  /** Radio.IndicatorThumb: the dot growing in when selected */
  transform?: Motion | false;
  /** Radio.IndicatorThumb: instant by default; a timing here fades the dot */
  opacity?: Motion | false;
}>;

/**
 * Props for Radio.IndicatorThumb component
 */
export interface RadioIndicatorThumbProps
  extends Omit<ViewProps, 'children' | 'style'> {
  /**
   * Classes for the thumb. Same data attributes as the radio:
   * `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`.
   *
   * @example
   * <Radio.IndicatorThumb className="scale-50 data-[selected=true]:scale-100" />
   */
  className?: string;

  /** Raw override: wins over className and the thumb's own motion */
  style?: MotionStyle;

  /** How the thumb moves between states. See {@link RadioIndicatorThumbAnimation}. */
  animation?: RadioIndicatorThumbAnimation;
}
