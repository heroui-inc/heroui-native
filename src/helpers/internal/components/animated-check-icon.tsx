import React from 'react';
import Animated, {
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../external/hooks';
import { animateTo, type WorkletMotion } from '../motion';
import { resolveIconSize, type IconSizeProps } from '../utils/icon-size';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DEFAULT_SIZE = 18;

/**
 * Dash length of the stroke, in viewBox units (the check path is about 14.5
 * long): the same at every rendered size, so a small icon draws it whole
 */
const STROKE_DASH = DEFAULT_SIZE;

interface CheckIconProps extends IconSizeProps {
  isSelected?: boolean;
  strokeWidth?: number;
  color?: string;
  /**
   * How the stroke draws in (`draw`) and erases (`erase`); `null` shows or
   * hides it at once. The stroke is an SVG prop, which CSS transitions cannot
   * drive, so it animates with a worklet.
   */
  motion: { draw: WorkletMotion; erase: WorkletMotion } | null;
}

export const AnimatedCheckIcon: React.FC<CheckIconProps> = ({
  isSelected = false,
  size,
  defaultSize = DEFAULT_SIZE,
  style,
  strokeWidth = 2.5,
  color,
  motion,
}) => {
  const themeColorForeground = useThemeColor('foreground');
  const { width, height } = resolveIconSize(size, style, defaultSize);

  const checkProgress = useDerivedValue(() => {
    const target = isSelected ? 1 : 0;
    if (!motion) {
      return target;
    }
    return animateTo(isSelected ? motion.draw : motion.erase, target);
  });

  const animatedCheckProps = useAnimatedProps(() => ({
    strokeDasharray: STROKE_DASH,
    strokeDashoffset: STROKE_DASH * (1 - checkProgress.get()),
  }));

  return (
    <Svg
      width={width}
      height={height}
      style={[style, { width, height }]}
      viewBox={`0 0 ${DEFAULT_SIZE} ${DEFAULT_SIZE}`}
      fill="none"
    >
      <AnimatedPath
        d="M4 9.5L8 13L14 6"
        stroke={color ?? themeColorForeground}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        animatedProps={animatedCheckProps}
      />
    </Svg>
  );
};

AnimatedCheckIcon.displayName = 'HeroUINative.AnimatedCheckIcon';
