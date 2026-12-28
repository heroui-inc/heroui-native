import { useEffect, useMemo, type ReactNode } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as PopupPrimitives from '../../../primitives/popup';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../contexts/animation-settings-context';
import type { MotionDisableAllAnimation } from '../motion/motion.types';
import { toSpringPhysics } from '../motion/motion.worklets';
import { useMotionRootDisabled } from '../motion/use-motion-transition';
import { useSignal } from '../store';
import { createContext } from '../utils/create-context';

/**
 * The swipe of a popup's content in the dialog presentation, as shared
 * values: the overlay and custom backdrops follow them.
 */
export interface PopupSwipeValues {
  /**
   * `1` while the content rests open. A swipe down moves it toward `2`
   * (off screen, dismissed); a swipe up toward `0`.
   */
  progress: SharedValue<number>;
  /** Whether the content is being dragged */
  isDragging: SharedValue<boolean>;
  /** Whether the content is moving after the finger left it */
  isGestureReleaseAnimationRunning: SharedValue<boolean>;
}

const [PopupSwipeProvider, usePopupSwipeValues] =
  createContext<PopupSwipeValues>({
    name: 'PopupSwipeContext',
  });

export { usePopupSwipeValues };

/**
 * What every styled popup root provides to its parts: the motion switch
 * (`animation="disable-all"`, Reduce Motion, the global setting) and the
 * swipe values of the dialog presentation.
 */
export function PopupRootProviders({
  animation,
  children,
}: {
  animation: MotionDisableAllAnimation | undefined;
  children: ReactNode;
}) {
  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const progress = useSharedValue(1);
  const isDragging = useSharedValue(false);
  const isGestureReleaseAnimationRunning = useSharedValue(false);

  const animationSettingsContextValue = useMemo(
    () => ({ isAllAnimationsDisabled }),
    [isAllAnimationsDisabled]
  );

  const swipeValues = useMemo(
    () => ({ progress, isDragging, isGestureReleaseAnimationRunning }),
    [progress, isDragging, isGestureReleaseAnimationRunning]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <PopupSwipeProvider value={swipeValues}>{children}</PopupSwipeProvider>
    </AnimationSettingsProvider>
  );
}

/**
 * Drag `progress` past which releasing the content dismisses it. At or below
 * it, the content springs back to rest.
 */
const DISMISS_PROGRESS_THRESHOLD = 1.1;

/**
 * The swipe's release springs: a period of 420 ms and no bounce. Both start
 * with the finger's speed.
 */
const RELEASE_SPRING = toSpringPhysics({ duration: 420, bounce: 0 });

/**
 * Swipe to dismiss for content in the dialog presentation: the content
 * follows the finger, then continues with the release speed. A swipe that
 * dismisses ends with the content off screen, so the popup closes without
 * a second exit.
 */
export function usePopupSwipe(options: {
  /** Whether the content can be swiped away */
  isSwipeable: boolean;
}) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);
  const isDismissable = useSignal(
    store.config,
    (config) => config.isDismissable
  );
  const { progress, isDragging, isGestureReleaseAnimationRunning } =
    usePopupSwipeValues();

  const { height: screenHeight } = useWindowDimensions();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const isOpen = phase === 'opening' || phase === 'open';
  const isEnabled =
    options.isSwipeable && isDismissable && isOpen && !isAllAnimationsDisabled;

  const contentY = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const progressAnchor = useSharedValue(1);
  const contentTranslateYAnchor = useSharedValue(0);
  const contentScaleAnchor = useSharedValue(1);
  const gestureTranslationY = useSharedValue(0);

  // Back to rest for the next open, once the popup has closed
  useEffect(() => {
    if (phase === 'closed' || phase === 'opening') {
      progress.set(1);
      isGestureReleaseAnimationRunning.set(false);
      isDragging.set(false);
    }
  }, [phase, progress, isDragging, isGestureReleaseAnimationRunning]);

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

  const panGesture = useMemo(() => {
    const dismissKeyboard = () => {
      Keyboard.dismiss();
    };
    const closeAfterSwipe = () => {
      store.closeImmediately();
      // A controlled parent may refuse the close (unsaved changes). The
      // content is off screen by now: bring it back, or it would be an
      // invisible popup that still takes every press
      setTimeout(() => {
        if (!store.isOpen.get()) {
          return;
        }
        progress.set(
          withSpring(1, RELEASE_SPRING, () => {
            isGestureReleaseAnimationRunning.set(false);
          })
        );
      }, PopupPrimitives.POPUP_CLOSE_ANSWER_TIME);
    };

    return Gesture.Pan()
      .enabled(isEnabled)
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
              if (finished) {
                scheduleOnRN(closeAfterSwipe);
              } else {
                isGestureReleaseAnimationRunning.set(false);
              }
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
      });
  }, [
    store,
    contentScale,
    contentScaleAnchor,
    contentTranslateY,
    contentTranslateYAnchor,
    contentY,
    isEnabled,
    isDragging,
    isGestureReleaseAnimationRunning,
    progress,
    progressAnchor,
    screenHeight,
    gestureTranslationY,
  ]);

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
      opacity: 1,
      transform: [
        { translateY: contentTranslateY.get() },
        { scale: contentScale.get() },
      ],
    };
  });

  return { contentY, contentHeight, panGesture, rDragContainerStyle };
}

/**
 * Opacity of an overlay that follows the swipe of the dialog presentation:
 * full while the content rests or is dragged up, fading as it is swiped
 * away.
 */
export function usePopupSwipeOverlayStyle() {
  const { progress } = usePopupSwipeValues();

  return useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [1, 2], [1, 0], Extrapolation.CLAMP),
  }));
}
