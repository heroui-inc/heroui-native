import type { ReactElement, ReactNode } from 'react';
import type { ViewProps } from '../../helpers/internal/types';

export interface ControlFieldRenderProps {
  isSelected: boolean | undefined;
  isDisabled: boolean;
  isInvalid: boolean;
}

export interface ControlFieldProps extends Omit<ViewProps, 'children'> {
  /** The field's content, usually a Label, a Description and a `ControlField.Indicator`. */
  children?: ReactNode | ((props: ControlFieldRenderProps) => ReactNode);
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** @default false */
  isRequired?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
}

export interface ControlFieldIndicatorProps extends Omit<ViewProps, 'children'> {
  /**
   * A control to use instead of the default one. It gets the field's `isSelected`,
   * `onSelectedChange`, `isDisabled` and `isInvalid` unless it sets them itself.
   */
  children?: ReactElement | ReactNode;
  /** The default control. @default 'switch' */
  variant?: 'switch' | 'checkbox';
}
