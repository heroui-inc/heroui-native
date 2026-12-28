import type { ViewProps } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionLoopAnimation,
  MotionPresence,
  WithDisableAll,
} from '../../helpers/internal/motion';

/**
 * Base spinner size variants
 */
export type SpinnerSize = 'sm' | 'md' | 'lg';

/**
 * Base spinner color variants
 */
export type SpinnerColor = 'default' | 'success' | 'warning' | 'danger';

/**
 * Motion of the spinner root: how it fades in and out as it mounts and
 * unmounts.
 * - `undefined`: default motion: fades in over 200 ms (`ease-out`) and out
 *   over 100 ms
 * - `false`: appears and disappears at once; the indicator still turns
 * - `'disable-all'`: no motion for the root and the indicator
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the default fades, or your own `entering` / `exiting`
 *   presets, which keep their own timing
 *
 * @example
 * <Spinner animation={{ entering: ZoomIn, exiting: ZoomOut }} />
 */
export type SpinnerRootAnimation = WithDisableAll<
  false | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>)
>;

/**
 * Props for the main Spinner component
 */
export interface SpinnerProps extends AnimatedProps<ViewProps> {
  /** Content to render inside the spinner */
  children?: React.ReactNode;

  /** Size of the spinner @default 'md' */
  size?: SpinnerSize;

  /** Color theme of the spinner @default 'default' */
  color?: SpinnerColor | (string & {});

  /** Whether the spinner is loading @default true */
  isLoading?: boolean;

  /**
   * Classes for the spinner. It carries `data-loading` (`isLoading`); the
   * root stays mounted while it is `false` and only the indicator unmounts.
   *
   * @example
   * <Spinner className="data-[loading=false]:hidden" />
   */
  className?: string;

  /** How the spinner fades in and out, see {@link SpinnerRootAnimation} */
  animation?: SpinnerRootAnimation;
}

/**
 * Props for icon component
 */
export interface SpinnerIconProps {
  /** Width of the icon */
  width?: number | string;

  /** Height of the icon */
  height?: number | string;

  /** Color of the icon; wins over `colorClassName` */
  color?: string;

  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * @default the `color` of the Spinner as a class (`accent-accent`…)
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `width` / `height` win. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Motion of the indicator: one full turn, repeated while loading.
 * - `undefined`: default motion: a turn every 910 ms, `linear`
 * - `false`: the indicator stands still
 * - object: `{ duration, easing }` for one turn
 *
 * @default { duration: 910, easing: 'linear' }
 *
 * @example
 * <Spinner.Indicator animation={{ duration: 1400 }} />
 */
export type SpinnerIndicatorAnimation = MotionLoopAnimation;

/**
 * Props for the SpinnerIndicator component
 */
export interface SpinnerIndicatorProps extends AnimatedProps<ViewProps> {
  /** Content to render inside the indicator */
  children?: React.ReactNode;

  /** Props for the default icon */
  iconProps?: SpinnerIconProps;

  /**
   * Classes for the indicator. The turn runs on a view inside it, so
   * transform classes (`scale-125`) and `opacity-*` work here.
   */
  className?: string;

  /** How the indicator turns, see {@link SpinnerIndicatorAnimation} */
  animation?: SpinnerIndicatorAnimation;
}

/**
 * Context value for spinner components
 */
export interface SpinnerContextValue {
  /** Size of the spinner */
  size: SpinnerSize;

  /** Color of the spinner */
  color: SpinnerColor | string;

  /** Whether the spinner is loading */
  isLoading: boolean;
}
