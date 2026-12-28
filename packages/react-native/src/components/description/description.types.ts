import type { TextProps } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionPresence,
  WithDisableAll,
} from '../../helpers/internal/motion';
import type { TextRef } from '../../helpers/internal/types';

/**
 * Motion of the description: with `hideOnInvalid`, how it fades out as the
 * field turns invalid and back in as it turns valid.
 * - `undefined`: default motion: 150 ms each way (`ease-out`)
 * - `false` or `'disable-all'`: it hides and shows at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for both fades, and `entering` / `exiting`: a timing for one
 *   direction, or a preset that replaces it
 *
 * Without `hideOnInvalid` the description stays mounted, so it has no
 * default fade; your own `entering` / `exiting` presets still play when it
 * mounts and unmounts.
 */
export type DescriptionAnimation = WithDisableAll<
  false | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>)
>;

/**
 * Props for the Description component
 */
export interface DescriptionProps
  extends Omit<AnimatedProps<TextProps>, 'entering' | 'exiting'> {
  /**
   * Description text content
   */
  children?: React.ReactNode;
  /**
   * Whether the description is in an invalid state (overrides context)
   * @default undefined
   */
  isInvalid?: boolean;
  /**
   * Whether the description is disabled (overrides context)
   * @default undefined
   */
  isDisabled?: boolean;
  /**
   * Whether to hide the description when invalid
   * @default false
   */
  hideOnInvalid?: boolean;
  /**
   * Classes for the description. Each state is a data attribute:
   * `data-invalid`, `data-disabled`.
   *
   * @example
   * <Description className="data-[invalid=true]:text-warning" />
   */
  className?: string;
  /**
   * Native ID for accessibility. Used to link description to form fields via aria-describedby.
   * When provided, form fields can reference this description using aria-describedby={nativeID}.
   */
  nativeID?: string;
  /** How the description hides and shows, see {@link DescriptionAnimation} */
  animation?: DescriptionAnimation;
}

/**
 * Reference type for the Description component
 */
export type DescriptionRef = TextRef;
