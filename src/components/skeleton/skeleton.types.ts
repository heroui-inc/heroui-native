import type { ReactNode } from 'react';
import type { TextProps, ViewProps } from 'react-native';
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
 * - `'disable-all'`: the same, and for everything inside a SkeletonGroup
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
 * What a SkeletonGroup sets for the skeletons inside it, and each skeleton
 * can set for itself. A skeleton's own values win; its `animation` and
 * `classNames` add to the group's.
 */
export interface SkeletonSettings {
  /**
   * Whether the skeleton is currently loading
   * @default the SkeletonGroup's; else whether `data` is missing; else `true`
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
}

/**
 * Props for the main Skeleton component
 */
export interface SkeletonProps<TData = unknown>
  extends Omit<AnimatedProps<ViewProps>, 'children'>,
    SkeletonSettings {
  /**
   * What to show once loaded. A function gets `data`, and runs only when
   * there is some, so it needs no `?.`:
   *
   * @example
   * <Skeleton data={post} className="h-10 w-full">
   *   {(post) => <Post title={post.title} />}
   * </Skeleton>
   */
  children?: ReactNode | ((data: NonNullable<TData>) => ReactNode);

  /**
   * The data the content needs. The skeleton shows while it is `undefined`
   * or `null`, unless `isLoading` says otherwise. With `isLoading={false}`
   * and no data, nothing is rendered.
   */
  data?: TData;

  /**
   * Shown on the skeleton while it loads, like an icon. Lay it out with
   * `className` (`items-center justify-center`).
   */
  placeholder?: ReactNode;

  /**
   * Mounts the children while loading too, hidden, for content that has to
   * be mounted to load (an `<Image onLoad />`). They then fade in without
   * mounting, so an `entering` preset does not apply; a timing does.
   * @default false
   */
  keepMounted?: boolean;

  /**
   * Classes for the placeholder's shape, color and layout. The pulse fades it
   * from half its opacity to all of it, so `opacity-80` dims the whole pulse;
   * the shimmer runs on a layer inside it, so transform classes work too.
   */
  className?: string;
}

/**
 * Props for the Skeleton.Text component. Text props (`numberOfLines`,
 * `selectable`) go to the loaded text.
 */
export interface SkeletonTextProps<TData = unknown>
  extends Omit<AnimatedProps<TextProps>, 'children' | 'entering' | 'exiting'>,
    Omit<SkeletonSettings, 'classNames'> {
  /**
   * The text to show once loaded. A function gets `data`, and runs only
   * when there is some.
   */
  children?: ReactNode | ((data: NonNullable<TData>) => ReactNode);

  /** The data the text needs, see {@link SkeletonProps.data} */
  data?: TData;

  /**
   * How many lines to draw while loading. With more than one, the last is
   * shorter.
   * @default 1
   */
  lines?: number;

  /**
   * Classes for the text. The lines take their height from its font size and
   * line height, so nothing moves as the text arrives.
   */
  className?: string;

  /**
   * Classes for the parts drawn while loading
   * - `line`: each line's bar, for its width, color and shape (`w-32`)
   * - `highlight`: the shimmer's highlight, see {@link SkeletonSettings}
   */
  classNames?: {
    line?: string;
    highlight?: string;
  };
}
