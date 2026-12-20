import type { TextProps } from '../../helpers/internal/types';

export interface DescriptionProps extends TextProps {
  /** Defaults to the surrounding field's state. */
  isInvalid?: boolean;
  /** Defaults to the surrounding field's state. */
  isDisabled?: boolean;
  /** Hides the description while the field is invalid, so an error can take its place. */
  hideOnInvalid?: boolean;
}
