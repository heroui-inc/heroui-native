import { useEffect, useMemo } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import {
  scaleFadeLayoutAnimation,
  toSpringPhysics,
} from '../motion/motion.worklets';
import {
  useMotionPresence,
  type MotionPresenceDefaults,
} from '../motion/use-motion-presence';
import type { PopupDialogContentAnimation } from '../types/animation';

export interface UsePopupDialogContentAnimationProps {
  /**
   * Whether the dialog is open
   */
  isOpen: boolean;
  /**
   * Progress shared value (0 = closed, 1 = open, 2 = closing)
   */
  progress: SharedValue<number>;
  /**
   * Whether user is currently dragging
   */
  isDragging: SharedValue<boolean>;
  /**
   * Gesture release animation running state shared value
   */
  isGestureReleaseAnimationRunning: SharedValue<boolean>;
  /**
   * Callback when dialog open state changes
   */
  onOpenChange: (open: boolean) => void;
  /**
   * Animation configuration for content
   */
  animation?: PopupDialogContentAnimation;
  /**
   * Whether the dialog content can be swiped to dismiss
   * @default true
   */
  isSwipeable?: boolean;
}

/**
 * Drag `progress` past which releasing the content dismisses it. At or below
 * it, the content springs back to rest.
 */
const DISMISS_PROGRESS_THRESHOLD = 1.1;

/**
 * The content's entrance and exit: it grows from 0.96 and fades in, and
 * shrinks back and fades out. v1's `Easing.out(Easing.ease)` and
 * `Easing.in(Easing.ease)` are CSS `ease-out` and `ease-in`.
 */
const CONTENT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    build: (motion) =>
      scaleFadeLayoutAnimation(
        { opacity: 0, scale: 0.96 },
        { opacity: 1, scale: 1 },
        motion
      ),
    motion: { duration: 200, easing: 'ease-out' },
  },
  exiting: {
    build: (motion) =>
      scaleFadeLayoutAnimation(
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 0.96 },
        motion
      ),
    motion: { duration: 150, easing: 'ease-in' },
  },
};

/**
 * The swipe's release springs: v1's (stiffness 900, damping 120, mass 4,
 * Reanimated's default) as a period and no bounce, 420 ms. Both now start
 * with the finger's speed.
 */
const RELEASE_SPRING = toSpringPhysics({ duration: 420, bounce: 0 });

export const usePopupDialogContentAnimation = ({
  isOpen,
  progress,
  isDragging,
  isGestureReleaseAnimationRunning,
  onOpenChange,
  animation,
  isSwipeable = true,
}: UsePopupDialogContentAnimationProps) => {
  const { height: screenHeight } = useWindowDimensions();

  const { isAllAnimationsDisabled } = useAnimationSettings();

  const isAnimationDisabledValue =
    isAllAnimationsDisabled || animation === false;

  const { entering, exiting } = useMotionPresence({
    animation,
    defaults: CONTENT_PRESENCE,
    isAllAnimationsDisabled,
  });

  const contentY = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const progressAnchor = useSharedValue(1);
  const contentTranslateYAnchor = useSharedValue(0);
  const contentScaleAnchor = useSharedValue(1);
  const gestureTranslationY = useSharedValue(0);

  useEffect(() => {
    if (isOpen) {
      progress.set(1);
    }
    // A swipe closes at `progress` 2. Back to idle once the dialog has
    // closed (or the content unmounted): earlier, the content would come
    // back for a frame
    return () => {
      if (progress.get() > 1) {
        progress.set(0);
      }
    };
  }, [isOpen, progress]);

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  const contentTranslateY = useDerivedValue(() => {
    const maxDragDistance = screenHeight - contentY.get();

    if (progress.get() >= 1) {
      return interpolate(
        progress.get(),
        [1, 2],
        [0, maxDragDistance],
        Extrapolation.CLAMP
      );
    }

    const absoluteGestureTranslationY = Math.abs(gestureTranslationY.get());

    return interpolate(
      absoluteGestureTranslationY,
      [0, screenHeight],
      [0, -50],
      Extrapolation.CLAMP
    );
  });

  const contentScale = useDerivedValue(() => {
    return interpolate(progress.get(), [1, 2], [1, 0.95], Extrapolation.CLAMP);
  });

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(isSwipeable && isOpen && !isAnimationDisabledValue)
        .onStart(() => isDragging.set(true))
        .onUpdate((event) => {
          if (!isDragging.get()) return;

          const maxDragDistance = screenHeight - contentY.get();

          gestureTranslationY.set(event.translationY);

          if (event.translationY > 0) {
            const progressValue = 1 + event.translationY / maxDragDistance;
            progress.set(Math.max(1, Math.min(progressValue, 2)));
          } else if (event.translationY < 0) {
            const progressValue =
              1 - Math.abs(event.translationY) / contentY.get();
            progress.set(Math.max(0, Math.min(progressValue, 1)));
          }
        })
        .onFinalize((event) => {
          const maxDragDistance = screenHeight - contentY.get();
          // The finger's speed in progress units per second. Both sides map
          // the drag linearly (`progress = 1 + translationY / distance`):
          // above 1 the distance is the way down off screen, below 1 the
          // way up to the top
          const velocity =
            progress.get() >= 1
              ? maxDragDistance > 0
                ? event.velocityY / maxDragDistance
                : 0
              : contentY.get() > 0
                ? event.velocityY / contentY.get()
                : 0;

          progressAnchor.set(progress.get());
          contentTranslateYAnchor.set(contentTranslateY.get());
          contentScaleAnchor.set(contentScale.get());

          if (progress.get() > DISMISS_PROGRESS_THRESHOLD) {
            isGestureReleaseAnimationRunning.set(true);
            scheduleOnRN(dismissKeyboard);
            // Closes when the content is off screen. Not finished: the
            // content was caught again on its way out, so it stays open
            progress.set(
              withSpring(2, { ...RELEASE_SPRING, velocity }, (finished) => {
                isGestureReleaseAnimationRunning.set(false);
                if (finished) scheduleOnRN(onOpenChange, false);
              })
            );
            isDragging.set(false);
          } else {
            isGestureReleaseAnimationRunning.set(true);
            progress.set(
              withSpring(1, { ...RELEASE_SPRING, velocity }, () => {
                isGestureReleaseAnimationRunning.set(false);
              })
            );
            isDragging.set(false);
          }
        }),
    [
      contentScale,
      contentScaleAnchor,
      contentTranslateY,
      contentTranslateYAnchor,
      contentY,
      isOpen,
      isDragging,
      isGestureReleaseAnimationRunning,
      isSwipeable,
      onOpenChange,
      progress,
      progressAnchor,
      screenHeight,
      isAnimationDisabledValue,
      gestureTranslationY,
    ]
  );

  const rDragContainerStyle = useAnimatedStyle(() => {
    const releaseProgress = progressAnchor.get();

    /**
     * Released without dismissing (an upward drag, or a short downward one):
     * `progress` springs from the release point back to 1, and the content
     * eases from where it was let go back to rest. The fraction is computed
     * directly because the release point can sit on either side of 1, which
     * a single ascending `interpolate` input range cannot express.
     */
    if (
      isGestureReleaseAnimationRunning.get() &&
      releaseProgress <= DISMISS_PROGRESS_THRESHOLD
    ) {
      const releaseDistance = releaseProgress - 1;
      const remaining =
        releaseDistance === 0
          ? 0
          : Math.min(Math.max((progress.get() - 1) / releaseDistance, 0), 1);

      return {
        opacity: 1,
        transform: [
          { translateY: contentTranslateYAnchor.get() * remaining },
          { scale: 1 + (contentScaleAnchor.get() - 1) * remaining },
        ],
      };
    }

    if (isGestureReleaseAnimationRunning.get()) {
      return {
        opacity: interpolate(
          progress.get(),
          [1, progressAnchor.get(), 1.5, 1.75],
          [1, 1, 1, 0]
        ),
        transform: [
          {
            translateY: interpolate(
              progress.get(),
              [
                progressAnchor.get(),
                1,
                progressAnchor.get(),
                progressAnchor.get() + 0.1,
                2,
              ],
              [
                contentTranslateYAnchor.get(),
                0,
                contentTranslateYAnchor.get(),
                contentTranslateYAnchor.get() + 50,
                contentTranslateYAnchor.get() - 150,
              ]
            ),
          },
          {
            scale: interpolate(
              progress.get(),
              [progressAnchor.get(), 1, progressAnchor.get(), 2],
              [contentScaleAnchor.get(), 1, contentScaleAnchor.get(), 0.75]
            ),
          },
        ],
      };
    }

    return {
      transform: [
        {
          translateY: contentTranslateY.get(),
        },
        {
          scale: contentScale.get(),
        },
      ],
    };
  });

  return {
    contentY,
    contentHeight,
    panGesture,
    rDragContainerStyle,
    entering,
    exiting,
  };
};
