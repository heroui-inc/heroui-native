import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderViewProps } from '../../primitives';
import type { ToastComponentProps, ToastShowOptions } from '../../providers/toast/types';
import type { ButtonRootProps } from '../button/button.types';
import type { ToastBaseConfig, ToastVariant } from './toast.base-types';

export type * from './toast.base-types';

export interface ToastBackgroundProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

export interface ToastRootProps extends Omit<ViewProps, 'children'>, ToastBaseConfig, Partial<ToastComponentProps> {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** The layer behind the toast content. Undefined uses `Toast.Background`; null removes it. */
  background?: ReactNode;
  /**
   * False leaves the stack position (offset, scale, opacity, height, covers) to you.
   * @default true
   */
  isAnimatedStyleActive?: boolean;
  /** Replaces the surface View with your element; it must forward the ref, which the stack measures. */
  render?: RenderProp<RenderViewProps>;
}

export interface ToastTitleProps extends TextProps {}

export interface ToastDescriptionProps extends TextProps {}

export type ToastActionProps = ButtonRootProps;

export type ToastCloseProps = ButtonRootProps & {
  iconProps?: {
    size?: number;
    color?: ColorValue;
  };
};

export interface ToastContextValue {
  variant: ToastVariant;
  hide?: (ids?: string | string[] | 'all') => void;
  id?: string;
}

export interface DefaultToastProps extends ToastComponentProps {
  variant?: ToastRootProps['variant'];
  placement?: ToastRootProps['placement'];
  animation?: ToastRootProps['animation'];
  isSwipeable?: ToastRootProps['isSwipeable'];
  label?: string;
  description?: string;
  actionLabel?: string;
  onActionPress?: (helpers: {
    show: (options: string | ToastShowOptions) => string;
    hide: (ids?: string | string[] | 'all') => void;
  }) => void;
  icon?: ReactNode;
}
