import type { ViewProps } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type { InputBinding } from '../input/input.types';

/**
 * Props for the TextField component
 */
export interface TextFieldRootProps extends ViewProps {
  /** Share one writable text source with the Input and field feedback. */
  bind?: InputBinding;
  /**
   * Children elements to be rendered inside the root container
   */
  children?: React.ReactNode;
  /**
   * Whether the entire text field is disabled
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Whether the text field is in an invalid state
   * @default false
   */
  isInvalid?: boolean;
  /**
   * Whether the text field is required (shows asterisk in label)
   * @default false
   */
  isRequired?: boolean;
  /**
   * Classes for the root. Each state is a data attribute: `data-disabled`,
   * `data-invalid`, `data-required`. The Label, Input and Description
   * inside carry their own.
   *
   * @example
   * <TextField className="data-[invalid=true]:gap-2" />
   */
  className?: string;
  /**
   * Animation configuration for text field root
   * - `"disable-all"`: Disable all animations including children (cascades down to all child components)
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Context value for the TextField component
 */
export interface TextFieldContextValue {
  /**
   * Whether the entire text field is disabled
   */
  isDisabled: boolean;
  /**
   * Whether the text field is in an invalid state
   * @default false
   */
  isInvalid: boolean;
  /**
   * Whether the text field is required
   */
  isRequired: boolean;
}
