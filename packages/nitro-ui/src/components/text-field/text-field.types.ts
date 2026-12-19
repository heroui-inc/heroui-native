import type { ReactNode } from 'react';
import type { ViewProps } from '../../helpers/internal/types';

export interface TextFieldRootProps extends ViewProps {
  children?: ReactNode;
  /** Disables the Input, Label and Description inside. */
  isDisabled?: boolean;
  /** Shows the Input, Label and FieldError inside as invalid. */
  isInvalid?: boolean;
  /** Marks the Label as required. */
  isRequired?: boolean;
}

export interface TextFieldContextValue {
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
}
