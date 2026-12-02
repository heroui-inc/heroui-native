import { useLayoutEffect, useRef } from 'react';
import { AnimationCurve, Image, View, type ColorValue, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import check from '../../../assets/check.svg';
import checkThin from '../../../assets/check-thin.svg';

const DEFAULT_SIZE = 18;
const ENTER_DELAY = 0.1;

export interface AnimatedCheckIconProps {
  isSelected?: boolean;
  size?: number;
  /** heroui-native strokes the path at any width; the bundled icon comes in 2.5 and 1.5. @default 2.5 */
  strokeWidth?: number;
  color?: ColorValue;
  /** @default 150 */
  enterDuration?: number;
  /** @default 150 */
  exitDuration?: number;
  /** Shows the final state without animating. */
  isAnimationDisabled?: boolean;
}

/**
 * heroui-native's AnimatedCheckIcon draws the check stroke from left to right (an animated
 * dash offset). An image can't animate its stroke, so the same reveal is a moving clip: the
 * clip box slides in from the left while the icon inside slides the opposite way, keeping it
 * still on screen. Both are native translations with the same curve, started together.
 */
export function AnimatedCheckIcon({
  isSelected = false,
  size = DEFAULT_SIZE,
  strokeWidth = 2.5,
  color,
  enterDuration = 150,
  exitDuration = 150,
  isAnimationDisabled = false,
}: AnimatedCheckIconProps) {
  const foreground = useCSSVariable('--color-foreground');
  const tintColor = color ?? (typeof foreground === 'string' ? foreground : undefined);
  const clip = useRef<ViewRef>(null);
  const icon = useRef<ViewRef>(null);
  const isMounted = useRef(false);

  useLayoutEffect(() => {
    const window = clip.current;
    const content = icon.current;
    if (!window || !content) return;
    const offset = isSelected ? 0 : -size;
    const reveal = () => {
      window.setTranslation(offset, 0, 0);
      content.setTranslation(-offset, 0, 0);
    };
    if (!isMounted.current || isAnimationDisabled) {
      isMounted.current = true;
      reveal();
      return;
    }
    const duration = (isSelected ? enterDuration : exitDuration) / 1000;
    const curve = isSelected ? AnimationCurve.EaseOut : AnimationCurve.Linear;
    const delay = isSelected ? ENTER_DELAY : 0;
    const animators = [
      window.animate(duration, curve, () => window.setTranslation(offset, 0, 0)),
      content.animate(duration, curve, () => content.setTranslation(-offset, 0, 0)),
    ];
    for (const animator of animators) animator.startAnimation(delay);
    return () => animators.forEach((animator) => animator.stopAnimation(true));
  }, [isSelected, size, enterDuration, exitDuration, isAnimationDisabled]);

  return (
    <View ref={clip} layout={{ width: size, height: size, overflow: 'hidden' }}>
      <View ref={icon}>
        <Image
          image={strokeWidth <= 2 ? checkThin : check}
          resizeMode="contain"
          layout={{ width: size, height: size }}
          style={{ tintColor }}
        />
      </View>
    </View>
  );
}
