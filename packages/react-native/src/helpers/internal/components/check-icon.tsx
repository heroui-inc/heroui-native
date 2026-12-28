import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../external/hooks';
import { resolveIconSize, type IconSizeProps } from '../utils/icon-size';
interface CheckIconProps extends IconSizeProps {
  color?: string;
}

export const CheckIcon: React.FC<CheckIconProps> = ({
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
      viewBox="0 0 24 24"
      fill={color ?? themeColorForeground}
    >
      <Path
        fillRule="evenodd"
        d="M20.732 4.645a1.5 1.5 0 0 1 .163 2.116l-9 10.5a1.5 1.5 0 0 1-2.2.084l-5.25-5.25a1.5 1.5 0 0 1 2.121-2.121l3.892 3.891 7.96-9.287a1.5 1.5 0 0 1 2.114-.163"
        clipRule="evenodd"
      />
    </Svg>
  );
};

CheckIcon.displayName = 'HeroUINative.CheckIcon';
