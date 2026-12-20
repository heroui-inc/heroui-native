import type { CloseIconProps } from '../../helpers/internal/components';
import type { ButtonRootProps } from '../button/button.types';

/** heroui-native's CloseButtonProps: every Button prop, defaulting to `tertiary`, `sm` and icon-only. */
export interface CloseButtonProps extends ButtonRootProps {
  /** Size and color of the default close icon. Ignored when `children` is set. */
  iconProps?: CloseIconProps;
}
