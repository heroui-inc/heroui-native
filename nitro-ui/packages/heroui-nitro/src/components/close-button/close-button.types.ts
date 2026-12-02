import type { CloseIconProps } from '../../helpers/internal/components';
import type { ButtonRootProps } from '../button/button.types';

export interface CloseButtonProps extends Omit<ButtonRootProps, 'variant' | 'size' | 'isIconOnly'> {
  /** Size and color of the default close icon. Ignored when `children` is set. */
  iconProps?: CloseIconProps;
}
