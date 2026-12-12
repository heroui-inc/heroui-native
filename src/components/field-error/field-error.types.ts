import type { TextProps, TextStyle, ViewProps, ViewStyle } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionPresence,
  WithDisableAll,
} from '../../helpers/internal/motion';
import type { ElementSlots } from '../../helpers/internal/types';
import type { FieldErrorSlots } from './field-error.styles';

/**
 * Motion of the field error: how it fades in as it appears and out as it
 * goes.
 * - `undefined`: default motion: fades in over 150 ms and out over 100 ms
 *   (`ease-out`)
 * - `false`: appears and disappears at once
 * - `'disable-all'`: no motion for the error and anything inside it
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for both fades, and `entering` / `exiting`: a timing for one
 *   direction, or a preset that replaces it
 *
 * @example
 * <FieldError animation={{ entering: { duration: 250 }, exiting: FadeOutUp }} />
 */
export type FieldErrorRootAnimation = WithDisableAll<
  false | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>)
>;

/**
 * Props for the FieldError root component
 */
export interface FieldErrorRootProps
  extends Omit<AnimatedProps<ViewProps>, 'entering' | 'exiting'> {
  /**
   * The content of the error field
   * When passed as string, it will be wrapped with Text component
   */
  children?: React.ReactNode;

  /**
   * Controls the visibility of the error field (overrides context)
   * When false, the field error is hidden
   * @default undefined - uses form-item-state context value
   */
  isInvalid?: boolean;

  /**
   * Additional CSS class for styling
   */
  className?: string;

  /**
   * Additional CSS classes for different parts of the component
   */
  classNames?: ElementSlots<FieldErrorSlots>;

  /**
   * Styles for different parts of the field error
   */
  styles?: {
    container?: ViewStyle;
    text?: TextStyle;
  };

  /**
   * Additional props to pass to the Text component when children is a string
   */
  textProps?: TextProps;

  /** How the error appears and goes, see {@link FieldErrorRootAnimation} */
  animation?: FieldErrorRootAnimation;
}
