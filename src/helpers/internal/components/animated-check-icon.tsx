import React from 'react';
import Animated, {
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../external/hooks';
import { animateTo, type WorkletMotion } from '../motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DEFAULT_SIZE = 18;

interface CheckIconProps {
  isSelected?: boolean;
  size?: number;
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
  size = DEFAULT_SIZE,
  strokeWidth = 2.5,
  color,
  motion,
}) => {
  const themeColorForeground = useThemeColor('foreground');

  const checkProgress = useDerivedValue(() => {
    const target = isSelected ? 1 : 0;
    if (!motion) {
      return target;
    }
    return animateTo(isSelected ? motion.draw : motion.erase, target);
  });

  const animatedCheckProps = useAnimatedProps(() => ({
    strokeDasharray: size,
    strokeDashoffset: size * (1 - checkProgress.get()),
  }));

  return (
    <Svg
      width={size}
      height={size}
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
