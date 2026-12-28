import type { PressableProps, RenderProp } from '../../primitives/render';
import type { ReactNode } from 'react';
import type { ViewProps } from '../../helpers/internal/types';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'danger' | 'danger-soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonRootProps extends Omit<ViewProps, 'children' | 'gestureRecognizers'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isIconOnly?: boolean;
  isDisabled?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** Press scale; `false` disables it. */
  pressScale?: number | false;
  /** Strings are wrapped in `Button.Label`. */
  children?: ReactNode;
  /** Replaces the button's View with your element; it gets the press props and the button classes. */
  render?: RenderProp<PressableProps>;
}

/** @deprecated Use `ButtonRootProps`, the heroui-native name. */
export type ButtonProps = ButtonRootProps;

export interface ButtonContextValue {
  variant: ButtonVariant;
  size: ButtonSize;
  isDisabled: boolean;
}
