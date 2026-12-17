import type { ViewProps } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type { InputBinding } from '../input/input.types';

/**
 * Props for the TextField component
 */
export interface TextFieldRootProps extends ViewProps {
  /**
   * Share a writable string signal or form field with the compound parts.
   * Put editing and focus callbacks on Input. A local Input binding affects
   * only that input. FieldError continues to read this field's message.
   */
  bind?: InputBinding;
  /**
   * Children elements to be rendered inside the root container
   */
  children?: React.ReactNode;
  /**
   * Overrides the shared disabled flag. Defaults to the bound field's
   * disabled state or false when absent.
   */
  isDisabled?: boolean;
  /**
   * Overrides the shared invalid flag. Defaults to the bound field's
   * invalid state or false when absent.
   */
  isInvalid?: boolean;
  /**
   * Overrides the shared required flag. Defaults to the bound field's
   * required state or false when absent.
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
   * Overrides the shared invalid flag. Defaults to the bound field's
   * invalid state or false when absent.
   */
  isInvalid: boolean;
  /**
   * Whether the text field is required
   */
  isRequired: boolean;
}
