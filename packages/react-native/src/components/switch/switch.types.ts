import type { ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionPressableStyle,
  MotionRootAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import * as SwitchPrimitivesTypes from '../../primitives/switch/switch.types';

/**
 * Render function props for switch children
 */
export interface SwitchRenderProps {
  /** Whether the switch is selected */
  isSelected: boolean;
  /** Whether the switch is disabled */
  isDisabled: boolean;
  /** Whether the switch, or the ControlField around it, is pressed */
  isPressed: boolean;
}

/**
 * What the root animates by default: the track color and the press scale.
 */
export type SwitchRootChannel = 'backgroundColor' | 'transform';

/**
 * Motion of the switch root.
 * - `undefined`: default motion
 * - `false`: root changes apply instantly; the thumb still moves
 * - `'disable-all'`: no motion for the root and every part inside
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings. Every
 *   visual property (colors, opacity, transform, corners, shadow) animates;
 *   layout properties (`width`, margins…) only when named.
 *
 * @default { backgroundColor: { duration: 175, easing: 'ease' }, transform: { duration: 150 } }
 *
 * @example
 * <Switch animation={{ duration: 200, transform: false }} />
 * <Switch animation={{ borderColor: { duration: 400 } }} />
 */
export type SwitchRootAnimation = MotionRootAnimation<{
  /** Switch: the track color when selected */
  backgroundColor?: Motion | false;
  /** Switch: the press squeeze */
  transform?: Motion | false;
}>;

/**
 * Props for the main Switch component
 */
export interface SwitchProps
  extends Omit<SwitchPrimitivesTypes.RootProps, 'children' | 'style'> {
  /** Content to render inside the switch, or a render function */
  children?: React.ReactNode | ((props: SwitchRenderProps) => React.ReactNode);

  /** Whether the switch is disabled @default false */
  isDisabled?: boolean;

  /**
   * Classes for the track. Every state is a data attribute, so each state's
   * look is a class:
   * - `data-selected`: `data-[selected=true]:bg-success`
   * - `data-pressed`: `data-[pressed=true]:scale-90`
   * - `data-disabled`: `data-[disabled=true]:opacity-40`
   *
   * Changes between states animate with the `animation` timing.
   */
  className?: string;

  /** How the root moves between states. See {@link SwitchRootAnimation}. */
  animation?: SwitchRootAnimation;

  /**
   * Style of the track. Accepts your own Reanimated CSS animations and
   * transitions and `useAnimatedStyle` results, or a function of the pressed
   * state. Keys you set here win over the library's motion for the same
   * property (e.g. `transitionDuration`, `transform`).
   */
  style?: MotionPressableStyle;

  /**
   * Background layer rendered behind the switch content.
   * - `undefined` (default): renders `Switch.Background` while unselected
   *   (selection paints its own accent color) when the active library theme
   *   registers default background content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Switch.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Switch.Background sub-component.
 * Generic absolute-fill container behind the switch content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type SwitchBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * What the thumb animates by default: its travel (`transform`) and its color.
 */
export type SwitchThumbChannel = 'backgroundColor' | 'transform';

/**
 * Motion of the thumb.
 * - `undefined`: default motion
 * - `false`: the thumb jumps between positions and colors
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings. Every
 *   visual property (colors, opacity, transform, corners, shadow) animates;
 *   layout properties (`width`, margins…) only when named.
 *
 * @default { backgroundColor: { duration: 175, easing: 'ease' }, transform: { duration: 222, bounce: -0.06 } }
 *
 * @example
 * <Switch.Thumb animation={{ transform: { duration: 300, bounce: 0.3 } }} />
 * <Switch.Thumb animation={{ width: true }} /> // a layout property, opted in
 */
export type SwitchThumbAnimation = MotionAnimation<{
  /** Switch.Thumb: the thumb color when selected */
  backgroundColor?: Motion | false;
  /** Switch.Thumb: the travel to the other side, with transform classes on top */
  transform?: Motion | false;
}>;

/**
 * Props for the SwitchThumb component
 */
export interface SwitchThumbProps
  extends Omit<SwitchPrimitivesTypes.ThumbProps, 'children' | 'style'> {
  /** Content to render inside the thumb, or a render function */
  children?: React.ReactNode | ((props: SwitchRenderProps) => React.ReactNode);

  /**
   * Classes for the thumb. It has the same data attributes as the root
   * (`data-selected`, `data-pressed`, `data-disabled`).
   *
   * The distance from the edges is `start-*` (e.g. `start-1`): the thumb sits
   * that far from the leading edge when unselected and from the trailing edge
   * when selected. Its travel is computed from the track and thumb sizes, so
   * resizing either needs no extra classes.
   *
   * The thumb owns its `transform` (the travel), so `transform` classes on
   * the thumb have no effect.
   */
  className?: string;

  /** How the thumb moves between states. See {@link SwitchThumbAnimation}. */
  animation?: SwitchThumbAnimation;

  /**
   * Style of the thumb. Accepts your own Reanimated CSS animations and
   * `useAnimatedStyle` results. The thumb owns `transform` (its travel).
   */
  style?: MotionStyle;
}

/**
 * Motion of `Switch.StartContent` / `Switch.EndContent` between states.
 * - `undefined`: the state classes you add animate on the base timing
 *   (200 ms, `ease-out`); the content has no motion of its own
 * - `false`: the content changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 */
export type SwitchContentAnimation = MotionAnimation;

/**
 * Props for the SwitchContent component
 */
export interface SwitchContentProps extends Omit<ViewProps, 'style'> {
  /** Content to render inside the switch content */
  children?: React.ReactNode;

  /**
   * Classes for the content. It carries the switch's states as data
   * attributes (`data-selected`, `data-pressed`, `data-disabled`), so an
   * icon that shows on one side only is a class.
   *
   * @example
   * <Switch.StartContent className="opacity-0 data-[selected=true]:opacity-100" />
   */
  className?: string;

  /**
   * Style of the content. Accepts your own Reanimated CSS animations and
   * `useAnimatedStyle` results.
   */
  style?: MotionStyle;

  /** How the content moves between states. See {@link SwitchContentAnimation}. */
  animation?: SwitchContentAnimation;
}

/**
 * Context value for switch components
 */
export interface SwitchContextValue {
  /** Whether the switch is selected */
  isSelected: boolean;
  /** Whether the switch is disabled */
  isDisabled: boolean;
  /** Whether the switch, or the ControlField around it, is pressed */
  isPressed: boolean;
}
