import type { SharedValue } from 'react-native-reanimated';
import {
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import { EASE_IN_OUT_QUAD } from '../motion/motion.utils';
import type { MotionPresenceDefaults } from '../motion/use-motion-presence';
import { useMotionPresence } from '../motion/use-motion-presence';
import type { PopupOverlayAnimation } from '../types/animation';

/**
 * The overlay's fade in the popover presentation. v1 used the presets'
 * durations with their default curve.
 */
const OVERLAY_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 200, easing: EASE_IN_OUT_QUAD },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 150, easing: EASE_IN_OUT_QUAD },
  },
};

/**
 * Motion of popup overlays (Dialog, Select, Popover, Menu).
 *
 * - popover presentation: a fade as the overlay mounts and unmounts
 *   (`entering` / `exiting`, timed by `animation`)
 * - dialog and bottom-sheet presentations: the opacity follows `progress`
 *   (0 idle, 1 open, 2 closing), which the content and its swipe drive; it
 *   stays full while the content is dragged or springs back
 */
export function usePopupOverlayAnimation(options: {
  /** Animation progress shared value (0=idle, 1=open, 2=close) */
  progress?: SharedValue<number>;
  /** Dragging state shared value */
  isDragging?: SharedValue<boolean>;
  /** Gesture release animation running state shared value (optional, for components with swipe gestures) */
  isGestureReleaseAnimationRunning?: SharedValue<boolean>;
  /** Animation configuration for overlay */
  animation?: PopupOverlayAnimation;
}) {
  const { progress, isDragging, isGestureReleaseAnimationRunning, animation } =
    options;

  const { isAllAnimationsDisabled } = useAnimationSettings();

  const isOff = isAllAnimationsDisabled || animation === false;

  const { entering, exiting } = useMotionPresence({
    animation,
    defaults: OVERLAY_PRESENCE,
    isAllAnimationsDisabled,
  });

  const rContainerStyle = useAnimatedStyle(() => {
    if (progress?.get() === undefined) {
      return {};
    }

    if (isOff) {
      return {
        opacity: progress.get() > 0 ? 1 : 0,
      };
    }

    if (
      (isDragging?.get() || isGestureReleaseAnimationRunning?.get()) &&
      progress.get() <= 1
    ) {
      return {
        opacity: 1,
      };
    }

    return {
      opacity: interpolate(progress.get(), [0, 1, 2], [0, 1, 0]),
    };
  });

  return {
    /** Progress-based animated style (for bottom-sheet/dialog) */
    rContainerStyle,
    /** Entering animation (for popover presentation) */
    entering,
    /** Exiting animation (for popover presentation) */
    exiting,
  };
}
