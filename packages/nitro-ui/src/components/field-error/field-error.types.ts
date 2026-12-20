import type { ReactNode } from 'react';
import type { TextProps, ViewProps } from '../../helpers/internal/types';

export interface FieldErrorRootProps extends ViewProps {
  /** A string is rendered as the error text; other children render as given. */
  children?: ReactNode;
  /** Shows the error. Defaults to the enclosing TextField's `isInvalid`. */
  isInvalid?: boolean;
  /** Class names for the container and text slots. */
  classNames?: { container?: string; text?: string };
  /** Props for the error text. */
  textProps?: Omit<TextProps, 'children'>;
}
