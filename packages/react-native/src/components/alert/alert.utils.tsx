import { withUniwind } from 'uniwind';
import type { AlertStatus } from '../../primitives/alert/alert.types';
import { DEFAULT_ICON_SIZE } from './alert.constants';
import type { AlertIconProps } from './alert.types';
import { DefaultIcon } from './default-icon';
import { SuccessIcon } from './success-icon';
import { WarningIcon } from './warning-icon';

/** The status icons take their color from a class (`colorClassName`) */
const StyledDefaultIcon = withUniwind(DefaultIcon);
const StyledSuccessIcon = withUniwind(SuccessIcon);
const StyledWarningIcon = withUniwind(WarningIcon);

/**
 * Resolves the default icon component based on the current alert status.
 */
export function getStatusIcon(
  status: AlertStatus,
  iconProps: AlertIconProps
): React.ReactElement {
  const { size, className, color, colorClassName } = iconProps;
  const sizeProps = { size, defaultSize: DEFAULT_ICON_SIZE, className };

  switch (status) {
    case 'success':
      return (
        <StyledSuccessIcon
          {...sizeProps}
          color={color}
          colorClassName={colorClassName}
        />
      );
    case 'warning':
      return (
        <StyledWarningIcon
          {...sizeProps}
          color={color}
          colorClassName={colorClassName}
        />
      );
    default:
      return (
        <StyledDefaultIcon
          {...sizeProps}
          color={color}
          colorClassName={colorClassName}
        />
      );
  }
}
