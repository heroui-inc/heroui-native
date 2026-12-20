import { Image } from 'nitro-ui-renderer';
import defaultIcon from '../../assets/alert-default.svg';
import successIcon from '../../assets/alert-success.svg';
import warningIcon from '../../assets/alert-warning.svg';
import { DEFAULT_ICON_SIZE } from './alert.constants';
import type { AlertIconProps, AlertStatus } from './alert.types';

/** heroui-native's status icons as bundled SVGs, tinted by the image view. */
export function getStatusIcon(status: AlertStatus, { size = DEFAULT_ICON_SIZE, color }: AlertIconProps) {
  const image = status === 'success' ? successIcon : status === 'warning' ? warningIcon : defaultIcon;
  return <Image image={image} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor: color }} />;
}
