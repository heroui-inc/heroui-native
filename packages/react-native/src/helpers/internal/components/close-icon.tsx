import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../external/hooks';
import { resolveIconSize, type IconSizeProps } from '../utils/icon-size';

interface CloseIconProps extends IconSizeProps {
  color?: string;
}

export const CloseIcon: React.FC<CloseIconProps> = ({
  size,
  defaultSize = 16,
  style,
  color,
}) => {
  const themeColorForeground = useThemeColor('foreground');
  const { width, height } = resolveIconSize(size, style, defaultSize);

  return (
    <Svg
      width={width}
      height={height}
      style={[style, { width, height }]}
      viewBox="0 0 16 16"
      fill={color ?? themeColorForeground}
    >
      <Path
        d="M3.47 3.47a.75.75 0 0 1 1.06 0L8 6.94l3.47-3.47a.75.75 0 1 1 1.06 1.06L9.06 8l3.47 3.47a.75.75 0 1 1-1.06 1.06L8 9.06l-3.47 3.47a.75.75 0 0 1-1.06-1.06L6.94 8L3.47 4.53a.75.75 0 0 1 0-1.06"
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </Svg>
  );
};

CloseIcon.displayName = 'HeroUINative.CloseIcon';
