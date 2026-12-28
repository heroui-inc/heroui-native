import type { ReactNode } from 'react';
import type { RenderProp, RenderViewProps } from '../../primitives';
import type { TextProps, ViewProps } from '../../helpers/internal/types';

export interface LabelProps extends ViewProps {
  /** A string becomes a `Label.Text`; anything else is rendered as is. */
  children?: ReactNode;
  /** Defaults to the surrounding field's state. */
  isDisabled?: boolean;
  /** Shows an asterisk after the text. Defaults to the surrounding field's state. */
  isRequired?: boolean;
  /** Defaults to the surrounding field's state. */
  isInvalid?: boolean;
  /** Replaces the label's element; a function also gets `{ isDisabled, isInvalid }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface LabelTextProps extends TextProps {
  classNames?: { text?: string; asterisk?: string };
}

export interface LabelContextValue {
  isDisabled: boolean;
  isRequired: boolean;
  isInvalid: boolean;
}
