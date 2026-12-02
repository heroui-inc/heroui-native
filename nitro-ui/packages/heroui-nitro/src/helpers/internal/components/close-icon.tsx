import { Image, type ColorValue } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import close from '../../../assets/close.svg';

export interface CloseIconProps {
  size?: number;
  /** Defaults to the theme's `muted` color, like heroui-native's CloseIcon. */
  color?: ColorValue;
}

/** heroui-native's CloseIcon as a bundled SVG, tinted by the image view (no mask). */
export function CloseIcon({ size = 18, color }: CloseIconProps) {
  const muted = useCSSVariable('--color-muted');
  const tintColor = color ?? (typeof muted === 'string' ? muted : undefined);
  return <Image image={close} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />;
}
