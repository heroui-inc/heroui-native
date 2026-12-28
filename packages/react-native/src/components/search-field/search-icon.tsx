import React from 'react';
import Svg, { Path } from 'react-native-svg';
import {
  resolveIconSize,
  type IconSizeProps,
} from '../../helpers/internal/utils/icon-size';

interface SearchIconProps extends IconSizeProps {
  /** Fill color; SearchField passes it from `colorClassName` */
  color?: string;
}

/**
 * Default search magnifying glass SVG icon used by SearchField.SearchIcon.
 */
export const SearchIcon: React.FC<SearchIconProps> = ({
  size,
  defaultSize = 16,
  style,
  color,
}) => {
  const { width, height } = resolveIconSize(size, style, defaultSize);
  return (
    <Svg
      width={width}
      height={height}
      style={[style, { width, height }]}
      viewBox="0 0 16 16"
      fill="none"
      accessibilityRole="image"
      accessibilityLabel="Search icon"
    >
      <Path
        clipRule="evenodd"
        d="M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0m-.82 4.74a6 6 0 1 1 1.06-1.06l2.79 2.79a.75.75 0 1 1-1.06 1.06z"
        fill={color}
        fillRule="evenodd"
      />
    </Svg>
  );
};

SearchIcon.displayName = 'HeroUINative.SearchIcon';
