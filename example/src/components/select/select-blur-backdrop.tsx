import { useSelect, useSelectAnimation } from 'heroui-native';
import { StyleSheet } from 'react-native';
import {
  Extrapolation,
  interpolate,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../../contexts/app-theme-context';
import { AnimatedBlurView } from '../animated-blur-view';

type Props = {
  maxIntensity?: number;
};

/**
 * A blurred backdrop for a Select in the dialog presentation. The blur
 * comes in as the select opens, goes as it closes, and thins while the
 * content is swiped away. It takes no presses: the select's own layer
 * closes it on a press outside the content.
 */
export const SelectBlurBackdrop = ({ maxIntensity }: Props) => {
  const { isDark } = useAppTheme();
  const { isOpen } = useSelect();
  const { progress } = useSelectAnimation();

  // 0 closed, 1 open
  const openness = useDerivedValue(() =>
    withTiming(isOpen ? 1 : 0, { duration: isOpen ? 200 : 150 })
  );

  const blurIntensity = useDerivedValue(() => {
    const max = maxIntensity ?? (isDark ? 75 : 50);
    // `progress` rests at 1 and goes to 2 as the content is swiped away
    const swipedAway = interpolate(
      progress.get(),
      [1, 2],
      [1, 0],
      Extrapolation.CLAMP
    );
    return max * openness.get() * swipedAway;
  });

  return (
    <AnimatedBlurView
      blurIntensity={blurIntensity}
      tint={isDark ? 'dark' : 'light'}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
};
