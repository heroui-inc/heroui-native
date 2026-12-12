import type {
  PressableStateCallbackType,
  StyleProp,
  ViewProps,
  ViewStyle,
} from 'react-native';
import type {
  AnimatedProps,
  AnimatedStyle,
  CSSTransitionTimingFunction,
  EntryOrExitLayoutType,
} from 'react-native-reanimated';
import type {
  MotionLayoutProperty,
  MotionVisualProperty,
} from './motion.properties';

export type { MotionLayoutProperty, MotionVisualProperty };

/**
 * A curve: the change runs for `duration` along `easing`.
 */
export interface MotionCurve {
  /** Duration in milliseconds */
  duration?: number;
  /**
   * CSS timing function: a keyword (`'ease-out'`), or `cubicBezier(…)`,
   * `linear(…)`, `steps(…)` from `react-native-reanimated`
   */
  easing?: CSSTransitionTimingFunction;
  /** Delay before the change starts, in milliseconds */
  delay?: number;
  bounce?: never;
}

/**
 * A spring, described by how fast it feels and how much it bounces.
 */
export interface MotionSpring {
  /**
   * Perceived duration in milliseconds: the spring's natural period. A
   * spring keeps settling after it, and the transition runs for the real
   * settle time.
   */
  duration?: number;
  /**
   * `0` settles without overshoot, above `0` bounces, below `0` is sluggish.
   * Between -1 and 1, exclusive.
   */
  bounce: number;
  /** Delay before the change starts, in milliseconds */
  delay?: number;
  easing?: never;
}

/** How a change moves: a curve or a spring */
export type Motion = MotionCurve | MotionSpring;

/**
 * A style property `animation` can time: one that animates by default
 * (colors, opacity, transform, corners, shadow…) or a layout property that
 * animates only when named.
 */
export type MotionProperty = MotionVisualProperty | MotionLayoutProperty;

/**
 * Per-property motion, keyed by style property name.
 * - `Motion`: the timing of that property, on top of the defaults
 * - `false`: changes of that property apply instantly
 * - `true` (layout properties only): animate it with the default timing.
 *   Layout properties (`width`, margins, `borderWidth`…) re-lay out on every
 *   frame, so they animate only when named.
 */
export type MotionProperties = {
  [K in MotionVisualProperty]?: Motion | false;
} & {
  [K in MotionLayoutProperty]?: Motion | boolean;
};

/**
 * The `animation` prop of a part, by the kind of motion it runs. Each part
 * takes only the keys that do something on it.
 *
 * State changes (CSS transitions): `false`, or timing for every animated
 * property plus per-property keys. `TKeys` adds the part's own keys for
 * motion that is not a style property (the Checkbox check's stroke).
 */
export type MotionAnimation<TKeys extends object = object> =
  | false
  | (Motion & MotionProperties & TKeys);

/**
 * The layout animations of a part that mounts and unmounts, as the part
 * hands them to Reanimated.
 */
export interface MotionPresenceResolved {
  entering?: EntryOrExitLayoutType;
  exiting?: EntryOrExitLayoutType;
  /** Where the part animates layout changes of its own */
  layout?: AnimatedProps<ViewProps>['layout'];
}

/**
 * The layout animations of a part that mounts and unmounts. Each key takes
 * either:
 * - a timing, `{ duration, easing }` or `{ duration, bounce }`: the part's
 *   default animation, moving that way in that direction only (a curve or
 *   spring for the entrance, another for the exit)
 * - a preset (`ZoomIn`, `FadeOut.duration(100)`, a `Keyframe`, a worklet):
 *   replaces the default and keeps its own timing
 *
 * The top-level timing applies to every default; a key overrides it for one
 * direction.
 *
 * Presence runs on the UI thread, where `linear(…)` and `steps(…)` have no
 * form: those easings fall back to the default curve with a warning.
 */
export interface MotionPresence {
  entering?: EntryOrExitLayoutType | Motion;
  exiting?: EntryOrExitLayoutType | Motion;
  /** Where the part animates layout changes of its own */
  layout?: AnimatedProps<ViewProps>['layout'] | Motion;
}

/**
 * Presence (layout animations): `false`, or the top-level timing of the
 * default `entering` / `exiting`, plus a timing or a preset per direction.
 * No property keys: a layout animation is not a CSS transition, so
 * `opacity` would change nothing about the fade.
 */
export type MotionPresenceAnimation = false | (Motion & MotionPresence);

/**
 * A part that runs CSS transitions on state changes and also mounts and
 * unmounts (Popover content): both sets of keys.
 */
export type MotionStatePresenceAnimation =
  | false
  | (Motion & MotionProperties & MotionPresence);

/** Loops (CSS keyframes): `false`, or the timing of one cycle */
export type MotionLoopAnimation = false | Motion;

/**
 * Worklets (gestures, choreography): `false`, or the timing of the motion
 * the part runs (a release spring, a flip), plus the part's own keys.
 */
export type MotionWorkletAnimation<TKeys extends object = object> =
  | false
  | (Motion & TKeys);

/**
 * A compound root's `animation`: its own kind, plus `'disable-all'` to turn
 * off motion for the root and every part inside it.
 */
export type WithDisableAll<TAnimation> = TAnimation | 'disable-all';

/**
 * `animation` of a root without motion of its own (Card, Surface, Chip,
 * TextField…): `'disable-all'` turns motion off for every part inside it.
 */
export type MotionDisableAllAnimation = 'disable-all';

/** `animation` prop of a compound root whose own motion is state changes */
export type MotionRootAnimation<TKeys extends object = object> = WithDisableAll<
  MotionAnimation<TKeys>
>;

/**
 * Library defaults of a part: the tuned motion of its channels, the
 * properties its own states change. Every other visual property animates
 * with the library's base motion.
 *
 * `false` keeps a channel instant by default (the Radio thumb's opacity);
 * a timing in `animation` for that property turns it on.
 */
export type MotionDefaults<TChannel extends MotionProperty> = Record<
  TChannel,
  (Required<Pick<MotionCurve, 'duration'>> & Motion) | false
>;

/**
 * `style` of a Motion component. Besides plain styles it accepts what an app
 * adds on top of the library's motion: Reanimated CSS animations and
 * transitions (`animationName`, `transitionDuration`…), shared values and
 * `useAnimatedStyle` results.
 */
export type MotionStyle = StyleProp<AnimatedStyle<ViewStyle>>;

/**
 * `style` of a pressable Motion component: a {@link MotionStyle}, or a
 * function of the pressed state like React Native's `Pressable`.
 */
export type MotionPressableStyle =
  | MotionStyle
  | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);

/**
 * What a part computes from the style resolved for its current state.
 */
export interface MotionResolved {
  /** Values the part owns, e.g. `opacity: 0` while a size is unknown */
  style?: ViewStyle;
  /**
   * Transforms the part owns, e.g. the thumb's travel. They go before the
   * transform from className, so a class can still scale or rotate the part.
   */
  transform?: Exclude<ViewStyle['transform'], string>;
  /**
   * `false` while a value the part needs is not known (a size that has to be
   * measured). Transitions stay off while it is `false` and for one commit
   * after it becomes `true`, so a placement never animates: the first one,
   * and any after the part stopped being ready.
   */
  isReady?: boolean;
}

/**
 * The library's layer of a Motion component, passed apart from `style` so
 * that `style` belongs to the app alone. The bridge stacks the layers as
 * `base`, className, `transition`, `animated`, the resolved values, then
 * `style`: the app's `style` overrides everything, className overrides
 * `base`.
 */
export interface MotionLayer {
  /** Static library styles that className may override */
  base?: ViewStyle;
  /** The transition from `useMotionTransition` */
  transition?: ViewStyle;
  /**
   * Motion the part runs itself: CSS keyframes (`animationName`…) or a
   * `useAnimatedStyle` result. A keyframe or worklet `transform` replaces
   * the className transform while it runs.
   */
  animated?: MotionStyle;
  /**
   * Computes owned values from the style resolved for the current state
   * (className with its data attributes, then the app's plain `style`)
   * and from what an ancestor shares.
   */
  resolve?: (current: ViewStyle, shared: MotionShared) => MotionResolved;
  /**
   * Values to share with Motion descendants, computed from the current
   * style (the Switch root shares its width with the thumb). Plain values
   * only: they are compared one by one.
   */
  share?: (current: ViewStyle) => MotionShared;
}

/** Values a Motion component shares with its Motion descendants */
export type MotionShared = Readonly<
  Record<string, number | string | boolean | undefined>
>;
