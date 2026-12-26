import React, { useEffect, useState } from 'react';
import Animated, {
  useAnimatedProps,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Path, type PathProps } from 'react-native-svg';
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

interface CheckMotion {
  draw: WorkletMotion;
  erase: WorkletMotion;
}

interface CheckIconProps extends IconSizeProps {
  isSelected?: boolean;
  strokeWidth?: number;
  color?: string;
  /**
   * How the stroke draws in (`draw`) and erases (`erase`). It is an SVG
   * prop, which CSS transitions cannot drive, so it animates with a worklet.
   */
  motion: CheckMotion;
}

/** How much of the stroke is hidden: none of it when selected */
const getDashOffset = (isSelected: boolean) => (isSelected ? 0 : STROKE_DASH);

interface AnimatedStrokeProps extends PathProps {
  /** What the plain path showed: the first animation starts there */
  from: boolean;
  isSelected: boolean;
  motion: CheckMotion;
}

const AnimatedStroke: React.FC<AnimatedStrokeProps> = ({
  from,
  isSelected,
  motion,
  ...pathProps
}) => {
  const dashOffset = useSharedValue(getDashOffset(from));

  useEffect(() => {
    dashOffset.set(
      animateTo(
        isSelected ? motion.draw : motion.erase,
        getDashOffset(isSelected)
      )
    );
  }, [dashOffset, isSelected, motion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.get(),
  }));

  return <AnimatedPath {...pathProps} animatedProps={animatedProps} />;
};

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

  // A check that has not changed yet is a plain path: the worklets that
  // animate it cost more to mount than the rest of the icon, and most checks
  // in a long list never change
  const [initial] = useState(isSelected);
  const [hasChanged, setHasChanged] = useState(false);
  if (!hasChanged && isSelected !== initial) {
    setHasChanged(true);
  }

  const pathProps: PathProps = {
    d: 'M4 9.5L8 13L14 6',
    stroke: color ?? themeColorForeground,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeDasharray: STROKE_DASH,
  };

  return (
    <Svg
      width={width}
      height={height}
      style={[style, { width, height }]}
      viewBox={`0 0 ${DEFAULT_SIZE} ${DEFAULT_SIZE}`}
      fill="none"
    >
      {hasChanged ? (
        <AnimatedStroke
          {...pathProps}
          from={initial}
          isSelected={isSelected}
          motion={motion}
        />
      ) : (
        <Path {...pathProps} strokeDashoffset={getDashOffset(isSelected)} />
      )}
    </Svg>
  );
};

AnimatedCheckIcon.displayName = 'HeroUINative.AnimatedCheckIcon';
