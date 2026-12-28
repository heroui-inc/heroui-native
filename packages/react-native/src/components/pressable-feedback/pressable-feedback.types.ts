import type { PressableProps, ViewProps, ViewStyle } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionAnimation,
  MotionPressableStyle,
  MotionRootAnimation,
  MotionStyle,
  MotionWorkletAnimation,
} from '../../helpers/internal/motion';
import type {
  ElementSlots,
  RenderablePressableProps,
} from '../../helpers/internal/types';
import type { RippleSlots } from './pressable-feedback.styles';

/**
 * What the root and PressableFeedback.Scale animate with tuned timing: the
 * press scale (`transform`).
 */
export type PressableFeedbackScaleChannel = 'transform';

/** What the highlight animates with tuned timing: its fade (`opacity`) */
export type PressableFeedbackHighlightChannel = 'opacity';

/**
 * Motion of the root: the press scale, and every visual change you style on
 * `data-pressed` / `data-disabled`.
 * - `undefined`: default motion: the root shrinks a little while pressed,
 *   more on narrow elements than on wide ones (0.985 at 300 px), over
 *   300 ms (`ease-out`)
 * - `false`: no press scale (use `PressableFeedback.Scale` on a child
 *   instead); other changes apply at once
 * - `'disable-all'`: no motion for the root and every part inside
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * A transform class (`data-[pressed=true]:scale-95`) replaces the default
 * press scale with a fixed one.
 *
 * @default { transform: { duration: 300, easing: 'ease-out' } }
 *
 * @example
 * <PressableFeedback animation={{ transform: { duration: 400, bounce: 0.3 } }} />
 */
export type PressableFeedbackRootAnimation = MotionRootAnimation;

/**
 * Motion of PressableFeedback.Scale: the same press scale as the root's,
 * on a child.
 */
export type PressableFeedbackScaleAnimation = MotionAnimation<{
  /** PressableFeedback.Scale: the press scale */
  transform?: Motion | false;
}>;

/**
 * Motion of the highlight: its fade from transparent to its color while
 * pressed.
 * - `undefined`: default motion: 200 ms
 * - `false`: the highlight appears and disappears at once
 * - object: `{ duration, easing }` for the fade, plus per-property timings
 *
 * @default { opacity: { duration: 200 } }
 */
export type PressableFeedbackHighlightAnimation = MotionAnimation<{
  /** PressableFeedback.Highlight: the highlight fading in and out */
  opacity?: Motion | false;
}>;

/**
 * Motion of the ripple: one wave from the touch point.
 * - `undefined`: default motion: 1000 ms at a 450 px diagonal, faster on
 *   smaller elements and slower on larger ones (750 ms to 2000 ms)
 * - `false`: no ripple
 * - object: `{ duration, easing }` for the wave at a 450 px diagonal
 *
 * @default { duration: 1000 }
 */
export type PressableFeedbackRippleAnimation = MotionWorkletAnimation;

/**
 * Props for PressableFeedback root component
 */
export interface PressableFeedbackProps
  extends Omit<PressableProps, 'disabled' | 'style'>,
    Pick<AnimatedProps<ViewProps>, 'entering' | 'exiting' | 'layout'> {
  /**
   * Whether the pressable component is disabled
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Children elements
   */
  children?: React.ReactNode;
  /**
   * Classes for the root. It carries `data-pressed` and `data-disabled`, so
   * `data-[pressed=true]:bg-*` styles the pressed state and animates.
   */
  className?: string;
  /**
   * Raw override: wins over className and the root's own motion. A function
   * of the pressed state is supported.
   */
  style?: MotionPressableStyle;
  /** How the root moves, see {@link PressableFeedbackRootAnimation} */
  animation?: PressableFeedbackRootAnimation;
  /**
   * Replaces the root Pressable: an element the root's props are merged
   * into, or a function that gets the props and the state (`isPressed`,
   * `isDisabled`). The press handling, the press scale, the data attributes
   * and the children (feedback layers included) go to it.
   *
   * @example
   * <PressableFeedback render={<Link href="/settings" />}>…</PressableFeedback>
   */
  render?: RenderablePressableProps['render'];
}

/**
 * Props for PressableFeedback.Scale compound part
 */
export interface PressableFeedbackScaleProps extends Omit<ViewProps, 'style'> {
  /**
   * Classes for the scale wrapper. It carries the root's `data-pressed` and
   * `data-disabled`; a transform class replaces the default press scale.
   */
  className?: string;
  /** Raw override: wins over className and the part's own motion */
  style?: MotionStyle;
  /** How the child scales, see {@link PressableFeedbackScaleAnimation} */
  animation?: PressableFeedbackScaleAnimation;
}

/**
 * Props for PressableFeedback highlight component
 */
export interface PressableFeedbackHighlightProps
  extends Omit<ViewProps, 'style'> {
  /**
   * Classes for the overlay. Its background color is the highlight's color
   * at full press, so the color's alpha is its strength (`bg-white/30`). It
   * carries the root's `data-pressed` and `data-disabled`.
   */
  className?: string;
  /** Raw override: wins over className and the part's own motion */
  style?: MotionStyle;
  /** How the highlight fades, see {@link PressableFeedbackHighlightAnimation} */
  animation?: PressableFeedbackHighlightAnimation;
}

/**
 * Props for PressableFeedback ripple component
 */
export interface PressableFeedbackRippleProps extends ViewProps {
  /** Classes for the container (`absolute inset-0`) that catches the touches */
  className?: string;
  /**
   * Classes for the slots
   * - `container`: the container, as `className`
   * - `ripple`: the wave. Its background color is the wave's color at its
   *   peak, so the color's alpha is its strength (`bg-white/30`); the part
   *   draws it as a radial gradient from the touch point
   */
  classNames?: ElementSlots<RippleSlots>;
  /** Styles for the slots */
  styles?: Partial<Record<RippleSlots, ViewStyle>>;
  /** How the wave moves, see {@link PressableFeedbackRippleAnimation} */
  animation?: PressableFeedbackRippleAnimation;
}

/**
 * Context value the root shares with its parts
 */
export interface PressableFeedbackContextValue {
  /** Whether the root is pressed */
  isPressed: boolean;
  /** Whether the root is disabled */
  isDisabled: boolean;
  /** The root's measured width (0 until laid out) */
  width: number;
  /** The root's measured height (0 until laid out) */
  height: number;
}
