import type { ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionPressableStyle,
  MotionRootAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import * as CheckboxPrimitivesTypes from '../../primitives/checkbox/checkbox.types';

/**
 * Checkbox Indicator Icon Props
 */
export interface CheckboxIndicatorIconProps {
  /** Indicator size */
  size?: number;
  /** Indicator stroke width */
  strokeWidth?: number;
  /** Indicator color; wins over `colorClassName` */
  color?: string;
  /**
   * Classes for the check icon's color: an `accent-*` class becomes its
   * color, and the icon carries the indicator's `data-*` attributes
   * (`data-[invalid=true]:accent-danger-foreground`)
   * @default 'accent-accent-foreground'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Render function props for checkbox children
 */
export interface CheckboxRenderProps {
  /** Whether the checkbox is selected */
  isSelected?: boolean;
  /** Whether the checkbox is invalid */
  isInvalid: boolean;
  /** Whether the checkbox is disabled */
  isDisabled: boolean;
  /** Whether the checkbox, or the ControlField or CheckboxGroup.Item around it, is pressed */
  isPressed: boolean;
}

/**
 * What the root animates with tuned timing: the press scale. Every other
 * visual property (colors, opacity, corners, shadow) animates on the base
 * timing.
 */
export type CheckboxRootChannel = 'transform';

/**
 * Motion of the checkbox root.
 * - `undefined`: default motion
 * - `false`: root changes apply instantly; the indicator still animates
 * - `'disable-all'`: no motion for the root and every part inside
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings. Every
 *   visual property animates; layout properties only when named.
 *
 * @default { transform: { duration: 150 } }
 *
 * @example
 * <Checkbox animation={{ transform: { duration: 300, bounce: 0.4 } }} />
 */
export type CheckboxRootAnimation = MotionRootAnimation<{
  /** Checkbox: the press squeeze */
  transform?: Motion | false;
}>;

/**
 * Props for the main Checkbox component
 */
export interface CheckboxProps
  extends Omit<CheckboxPrimitivesTypes.RootProps, 'children' | 'style'> {
  /** Child elements to render inside the checkbox, or a render function */
  children?:
    | React.ReactNode
    | ((props: CheckboxRenderProps) => React.ReactNode);

  /** Variant style for the checkbox
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';

  /**
   * Classes for the checkbox. Each state is a data attribute:
   * `data-selected`, `data-pressed` (the checkbox, or the ControlField or
   * CheckboxGroup.Item around it, is pressed), `data-disabled`,
   * `data-invalid`.
   *
   * @example
   * <Checkbox className="rounded-full data-[pressed=true]:scale-90" />
   */
  className?: string;

  /**
   * Raw override: wins over className and the checkbox's own motion. Accepts
   * CSS animations and transitions, `useAnimatedStyle` results, or a function
   * of the pressed state.
   */
  style?: MotionPressableStyle;

  /** How the checkbox moves between states. See {@link CheckboxRootAnimation}. */
  animation?: CheckboxRootAnimation;

  /**
   * Background layer rendered behind the checkbox content.
   * - `undefined` (default): renders `Checkbox.Background` for the secondary
   *   variant when the active library theme registers default background
   *   content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Checkbox.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Checkbox.Background sub-component.
 * Generic absolute-fill container behind the checkbox content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type CheckboxBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * What the indicator animates with tuned timing when it is selected: its
 * fade, its corners, and its slide and scale (`transform`).
 */
export type CheckboxIndicatorChannel = 'opacity' | 'borderRadius' | 'transform';

/**
 * Motion of the indicator.
 * - `undefined`: default motion
 * - `false`: the indicator and its check change at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings, plus
 *   `check` for the default icon's stroke. The check draws in after a
 *   100 ms delay and erases at once; your `check` timing applies to both,
 *   its delay to the draw only.
 *
 * @default { opacity: { duration: 100 }, borderRadius: { duration: 50 }, transform: { duration: 100 }, check: { duration: 150, easing: 'ease-out', delay: 100 } }
 *
 * @example
 * <Checkbox.Indicator animation={{ transform: { duration: 300, bounce: 0.4 }, check: { duration: 350 } }} />
 */
export type CheckboxIndicatorAnimation = MotionAnimation<{
  /** Checkbox.Indicator: the fill fading in when selected */
  opacity?: Motion | false;
  /** Checkbox.Indicator: the fill's corners squaring off when selected */
  borderRadius?: Motion | false;
  /** Checkbox.Indicator: the fill scaling and sliding in when selected */
  transform?: Motion | false;
  /** The default check icon's stroke drawing in and out; `false` draws it at once */
  check?: Motion | false;
}>;

/**
 * Props for the CheckboxIndicator component
 */
export interface CheckboxIndicatorProps
  extends Omit<CheckboxPrimitivesTypes.IndicatorProps, 'children' | 'style'> {
  /** Child elements to render inside the indicator, or a render function */
  children?:
    | React.ReactNode
    | ((props: CheckboxRenderProps) => React.ReactNode);

  /**
   * Classes for the indicator. Same data attributes as the checkbox:
   * `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`.
   *
   * @example
   * <Checkbox.Indicator className="rounded-full data-[selected=true]:bg-success" />
   */
  className?: string;

  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;

  /** Custom icon props for the indicator */
  iconProps?: CheckboxIndicatorIconProps;

  /** How the indicator moves between states. See {@link CheckboxIndicatorAnimation}. */
  animation?: CheckboxIndicatorAnimation;
}
