import type { TextProps, ViewProps } from 'react-native';
import type {
  MotionAnimation,
  MotionRootAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import type { ElementSlots } from '../../helpers/internal/types';
import type {
  PressableFeedbackHighlightAnimation,
  PressableFeedbackProps,
  PressableFeedbackRippleAnimation,
} from '../pressable-feedback/pressable-feedback.types';

/**
 * Size variants for the Button component
 */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Variant types for the Button component
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-soft';

/**
 * Which press feedback the button renders, besides its own state changes:
 * - `'scale-highlight'` (default): the press scale and an overlay that fades
 *   in while pressed
 * - `'scale-ripple'`: the press scale and a wave from the touch point
 * - `'scale'`: the press scale only
 * - `'none'`: no press scale and no overlay
 */
export type ButtonFeedbackVariant =
  | 'scale-highlight'
  | 'scale-ripple'
  | 'scale'
  | 'none';

/**
 * Motion of the highlight: its fade while pressed (200 ms by default);
 * `false` shows and hides it at once.
 */
export type ButtonHighlightAnimation = PressableFeedbackHighlightAnimation;

/**
 * Motion of the ripple: one wave from the touch point (1000 ms at a 450 px
 * diagonal by default, scaled to the button's size); `false` turns it off.
 */
export type ButtonRippleAnimation = PressableFeedbackRippleAnimation;

/**
 * Motion of the button: its press scale, every visual change you style on
 * `data-pressed` / `data-disabled`, and the overlay of its `feedbackVariant`.
 * - `undefined`: default motion: the button shrinks a little while pressed
 *   (more on small buttons), over 300 ms (`ease-out`)
 * - `false`: no press scale; other changes apply at once. The overlay keeps
 *   its own motion
 * - `'disable-all'`: no motion for the button and its overlay
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the button's animated properties, plus per-property timings,
 *   plus `highlight` / `ripple` for the overlay
 *
 * @example
 * <Button animation={{ transform: { duration: 400, bounce: 0.3 }, highlight: { duration: 100 } }} />
 */
export type ButtonRootAnimation<TOverlay extends object = object> =
  MotionRootAnimation<TOverlay>;

/**
 * Props shared by every `feedbackVariant`. No `asChild`: the button renders
 * its own layers (background, highlight or ripple) next to the content, and a
 * slotted child can't take them. Wrap the child in `PressableFeedback asChild`
 * instead.
 */
type ButtonRootPropsBase = Omit<
  PressableFeedbackProps,
  'animation' | 'asChild'
> & {
  /**
   * Visual variant of the button
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * Size of the button
   * @default 'md'
   */
  size?: ButtonSize;
  /**
   * Whether the button displays an icon only (needed for correct layout)
   * @default false
   */
  isIconOnly?: boolean;
  /**
   * Background layer rendered behind the button surface and its overlay.
   * - `undefined` (default): renders `Button.Background` for the `secondary`
   *   and `tertiary` variants when the active library theme registers
   *   default background content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
};

/**
 * Props when `feedbackVariant` is `'scale-highlight'` (default)
 */
export type ButtonRootPropsScaleHighlight = ButtonRootPropsBase & {
  /**
   * Which press feedback the button renders, see {@link ButtonFeedbackVariant}
   * @default 'scale-highlight'
   */
  feedbackVariant?: 'scale-highlight';
  /**
   * How the button and its highlight move, see {@link ButtonRootAnimation}
   */
  animation?: ButtonRootAnimation<{ highlight?: ButtonHighlightAnimation }>;
  /**
   * Classes for the slots
   * - `highlight`: the overlay. Its `bg-*` color is the highlight at full
   *   press (the variant's color by default), so its alpha is the strength
   */
  classNames?: ElementSlots<'highlight'>;
};

/**
 * Props when `feedbackVariant` is `'scale-ripple'`
 */
export type ButtonRootPropsScaleRipple = ButtonRootPropsBase & {
  /** Which press feedback the button renders, see {@link ButtonFeedbackVariant} */
  feedbackVariant: 'scale-ripple';
  /** How the button and its ripple move, see {@link ButtonRootAnimation} */
  animation?: ButtonRootAnimation<{ ripple?: ButtonRippleAnimation }>;
  /**
   * Classes for the slots
   * - `ripple`: the wave. Its `bg-*` color is the wave at its peak (the
   *   variant's color by default), so its alpha is the strength
   */
  classNames?: ElementSlots<'ripple'>;
};

/**
 * Props when `feedbackVariant` is `'scale'` or `'none'`: no overlay
 */
export type ButtonRootPropsScale = ButtonRootPropsBase & {
  /** Which press feedback the button renders, see {@link ButtonFeedbackVariant} */
  feedbackVariant: 'scale' | 'none';
  /** How the button moves, see {@link ButtonRootAnimation} */
  animation?: ButtonRootAnimation;
  classNames?: never;
};

/**
 * Props for the Button.Root component. `feedbackVariant` decides which
 * `animation` keys and `classNames` slots apply.
 */
export type ButtonRootProps =
  | ButtonRootPropsScaleHighlight
  | ButtonRootPropsScaleRipple
  | ButtonRootPropsScale;

/**
 * Props for the Button.Background component.
 * Generic absolute-fill container rendered behind the button surface. When
 * no `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type ButtonBackgroundProps = ViewProps & {
  /**
   * Custom content to render inside the background container.
   * When omitted, the active library theme's default background content is
   * rendered.
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
};

/**
 * Props for the Button.Label component
 */
/**
 * Motion of the label between states.
 * - `undefined`: the state classes you add animate on the base timing
 *   (200 ms, `ease-out`); the label has no motion of its own
 * - `false`: the label changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 */
export type ButtonLabelAnimation = MotionAnimation;

export interface ButtonLabelProps extends Omit<TextProps, 'style'> {
  /**
   * Content to be rendered as label
   */
  children?: React.ReactNode;
  /**
   * Classes for the label. It carries the button's states as data
   * attributes (`data-pressed`, `data-disabled`).
   *
   * @example
   * <Button.Label className="data-[pressed=true]:text-accent" />
   */
  className?: string;
  /**
   * Style of the label. Accepts your own Reanimated CSS animations and
   * `useAnimatedStyle` results.
   */
  style?: MotionStyle;
  /** How the label moves between states. See {@link ButtonLabelAnimation}. */
  animation?: ButtonLabelAnimation;
}

/**
 * Context values shared between Button components
 */
export interface ButtonContextValue {
  /**
   * Size of the button
   */
  size: ButtonSize;
  /**
   * Visual variant of the button
   */
  variant: ButtonVariant;
  /**
   * Whether the button is disabled
   */
  isDisabled: boolean;
}
