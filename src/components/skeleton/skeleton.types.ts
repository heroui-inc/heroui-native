import type { ViewProps } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionPresence,
  WithDisableAll,
} from '../../helpers/internal/motion';

/**
 * Skeleton animation type - defines the animation style
 */
export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';

/**
 * Motion of the skeleton.
 * - `undefined`: default motion: the variant's loop (a 1500 ms `linear`
 *   shimmer sweep, or a 1000 ms `ease-in-out` pulse each way), and a fade
 *   as the skeleton and its content swap
 * - `false`: no loop and no fade
 * - `'disable-all'`: the same, for a whole SkeletonGroup
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for one cycle of the loop, plus your own `entering` / `exiting`
 *   presets for the swap, which keep their own timing
 *
 * @example
 * <Skeleton animation={{ duration: 2000, entering: FadeInUp }} />
 */
export type SkeletonRootAnimation = WithDisableAll<
  false | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>)
>;

/**
 * Props for the main Skeleton component
 */
export interface SkeletonProps extends AnimatedProps<ViewProps> {
  /**
   * Child components to show when not loading
   */
  children?: React.ReactNode;

  /**
   * Whether the skeleton is currently loading
   * @default true
   */
  isLoading?: boolean;

  /**
   * Animation variant
   * @default 'shimmer'
   *
   * `none` is a static placeholder: no shimmer, pulse, or default
   * FadeIn/FadeOut. Pass `animation.entering` / `animation.exiting` to
   * opt back into enter/exit transitions.
   */
  variant?: SkeletonAnimation;

  /** How the skeleton moves, see {@link SkeletonRootAnimation} */
  animation?: SkeletonRootAnimation;

  /**
   * Color of the shimmer's highlight; wins over `classNames.highlight`
   * @default the `--skeleton-highlight` theme variable, a translucent white
   */
  highlightColor?: string;

  /**
   * Classes for the skeleton's inner layers
   * - `highlight`: the shimmer's highlight. Its `bg-*` color is read and
   *   drawn as the sweep's gradient, fading out to both sides
   *   (`bg-accent/20`, `dark:bg-white/10`)
   * - `content`: the view around the children once `isLoading` is false
   *   (`className` styles the placeholder only)
   */
  classNames?: {
    highlight?: string;
    content?: string;
  };

  /**
   * Classes for the placeholder's shape, color and layout. The pulse fades it
   * from half its opacity to all of it, so `opacity-80` dims the whole pulse;
   * the shimmer runs on a layer inside it, so transform classes work too.
   */
  className?: string;
}
