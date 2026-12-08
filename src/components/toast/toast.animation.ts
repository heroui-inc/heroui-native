import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
  Keyframe,
  LinearTransition,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { isRNRuntime, scheduleOnRN } from 'react-native-worklets';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import { useCombinedAnimationDisabledState } from '../../helpers/internal/hooks';
import {
  getAnimationValueMergedConfig,
  getAnimationValueProperty,
  getIsAnimationDisabledValue,
  getRootAnimationState,
} from '../../helpers/internal/utils';
import type { ToastStackState } from '../../providers/toast/toast-store';
import type { ToastTimerControls } from '../../providers/toast/types';
import type { UseToastRootAnimationOptions } from './toast.types';

// --------------------------------------------------

export const enteringTop = FadeInUp.springify()
  .withInitialValues({
    opacity: 1,
    transform: [{ translateY: -100 }],
  })
  .mass(3);

export const exitingTop = new Keyframe({
  0: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
  },
  100: {
    opacity: 0.5,
    transform: [{ translateY: -100 }, { scale: 0.97 }],
    easing: Easing.bezier(0.4, 0, 1, 1),
  },
}).duration(150);

export const enteringBottom = FadeInDown.springify()
  .withInitialValues({
    opacity: 1,
    transform: [{ translateY: 100 }],
  })
  .mass(3);

export const exitingBottom = new Keyframe({
  0: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
  },
  100: {
    opacity: 0.5,
    transform: [{ translateY: 100 }, { scale: 0.97 }],
    easing: Easing.bezier(0.4, 0, 1, 1),
  },
}).duration(150);

/**
 * Distance the default entering animation slides a toast in from
 */
const ENTER_OFFSET = 100;

/**
 * Spring of the default entering animation (same motion as `enteringTop` /
 * `enteringBottom`)
 */
const ENTER_SPRING_CONFIG = { mass: 3 };

/**
 * Spring used when a toast takes the height of the front toast
 */
const HEIGHT_SPRING_CONFIG = {
  damping: 100,
  stiffness: 1200,
  mass: 3,
};

/**
 * Layout transition of the toast root: animates the root to its new size
 * when its content changes (e.g. `toast.update()`), with the same spring as
 * the stack height.
 */
const ROOT_LAYOUT_TRANSITION = LinearTransition.springify()
  .damping(HEIGHT_SPRING_CONFIG.damping)
  .stiffness(HEIGHT_SPRING_CONFIG.stiffness)
  .mass(HEIGHT_SPRING_CONFIG.mass);

/**
 * Scale of a toast while it is dragged
 */
const DRAG_SCALE = 0.995;

/**
 * Space between two toasts while the stack is expanded
 */
const EXPANDED_GAP = 8;

/**
 * How far (or how fast) the stack has to be pulled away from the screen edge
 * to expand
 */
const EXPAND_DRAG_DISTANCE = 24;
const EXPAND_DRAG_VELOCITY = 500;

/**
 * Axis a drag is locked to once the finger has moved
 */
const DRAG_AXIS_NONE = 0;
const DRAG_AXIS_X = 1;
const DRAG_AXIS_Y = 2;

/**
 * A toast swiped sideways keeps moving at the speed it was released with
 * until it is off the screen, and is only hidden then: its exiting animation
 * (towards the screen edge) never shows. The speed has a lower bound, so a
 * toast released slowly still leaves promptly.
 */
const SWIPE_OUT_MIN_SPEED = 1400;
const SWIPE_OUT_MIN_DURATION = 80;
const SWIPE_OUT_MAX_DURATION = 320;
/** How far past the screen width it travels, so its shadow is gone too */
const SWIPE_OUT_OVERSHOOT = 48;

/**
 * Fade of the parts of a toast (title, description, action) when its content
 * changes while it is shown (`toast.update()`, a promise toast that
 * settles): the old part fades out as the new one fades in over it.
 */
const PART_ENTERING = FadeIn.duration(200);
const PART_EXIT_DURATION = 150;
/**
 * How long a part that leaves together with its toast is kept as it is. Long
 * enough for any exiting animation of the toast, which removes it.
 */
const PART_LEAVE_HOLD_DURATION = 1000;

/**
 * Wiggle animation: the toast pulses twice to this scale and back
 */
const WIGGLE_SCALE = 1.025;
const WIGGLE_TIMING_CONFIG = { duration: 125 };

/**
 * Fade of the content when a toast moves behind the front toast or back to
 * the front, and when the front toast starts being dragged
 */
const CONTENT_TIMING_CONFIG = { duration: 150 };

// --------------------------------------------------

/**
 * Animation hook for Toast root component.
 *
 * Everything here runs on the UI thread from shared values, so a toast does
 * not re-render when the toasts around it change:
 * - Stack position: opacity, translateY and scale from the toast's live index
 *   in the stack (`stack` from the provider, `index` / `total` outside it).
 * - Height: the front toast keeps its natural height, the toasts behind it
 *   spring to the front toast's height.
 * - Content: the content of toasts behind the front one is faded out, so
 *   only their surface shows in the stack. While the front toast is dragged,
 *   the toast right behind it takes its own height and shows its content.
 * - Swipe to dismiss with a rubber-band effect against the dismiss direction:
 *   towards the screen edge, sideways, or both (`swipeDirection`).
 * - Expanded stack: while the stack is expanded every toast takes its own
 *   height, shows its content and moves to its place in a list (the front
 *   toast at the screen edge, the older ones after it). A pull away from the
 *   edge expands the stack, a push back towards it collapses it, and a
 *   sideways swipe dismisses one toast of the list.
 */
export function useToastRootAnimation(options: UseToastRootAnimationOptions) {
  const {
    animation,
    index,
    total,
    heights,
    placement,
    hide,
    id,
    isSwipeable = true,
    swipeDirection = 'vertical',
    maxVisibleToasts = 3,
    stack,
    getStack,
    frontDrag,
    timers,
    wiggle,
    expansion,
    dismiss,
    isBehindStack = false,
    isAnimatedStyleActive = true,
    isRowLayout = false,
  } = options;

  const { height: screenHeight, width: screenWidth } = useWindowDimensions();

  const { animationConfig, isAnimationDisabled } =
    getRootAnimationState(animation);

  const isAllAnimationsDisabled = useCombinedAnimationDisabledState(animation);

  const isAnimationDisabledValue = getIsAnimationDisabledValue({
    isAnimationDisabled,
    isAllAnimationsDisabled,
  });

  // Entering animation
  const enteringTopValue = getAnimationValueProperty({
    animationValue: animationConfig?.entering,
    property: 'top',
    defaultValue: enteringTop,
  });

  const enteringBottomValue = getAnimationValueProperty({
    animationValue: animationConfig?.entering,
    property: 'bottom',
    defaultValue: enteringBottom,
  });

  // Exiting animation
  const exitingTopValue = getAnimationValueProperty({
    animationValue: animationConfig?.exiting,
    property: 'top',
    defaultValue: exitingTop,
  });

  const exitingBottomValue = getAnimationValueProperty({
    animationValue: animationConfig?.exiting,
    property: 'bottom',
    defaultValue: exitingBottom,
  });

  // Opacity animation
  const opacityValue = getAnimationValueProperty({
    animationValue: animationConfig?.opacity,
    property: 'value',
    defaultValue: [1, 0] as [number, number],
  });

  const opacityTimingConfig = getAnimationValueMergedConfig({
    animationValue: animationConfig?.opacity,
    property: 'timingConfig',
    defaultValue: { duration: 300 },
  });

  // TranslateY animation
  const translateYValue = getAnimationValueProperty({
    animationValue: animationConfig?.translateY,
    property: 'value',
    defaultValue: [0, 10] as [number, number],
  });

  const translateYTimingConfig = getAnimationValueMergedConfig({
    animationValue: animationConfig?.translateY,
    property: 'timingConfig',
    defaultValue: { duration: 300 },
  });

  // Scale animation
  const scaleValue = getAnimationValueProperty({
    animationValue: animationConfig?.scale,
    property: 'value',
    defaultValue: [1, 0.97] as [number, number],
  });

  const scaleTimingConfig = getAnimationValueMergedConfig({
    animationValue: animationConfig?.scale,
    property: 'timingConfig',
    defaultValue: { duration: 300 },
  });

  // Wiggle animation
  const wiggleScaleValue = getAnimationValueProperty({
    animationValue: animationConfig?.wiggle,
    property: 'value',
    defaultValue: WIGGLE_SCALE,
  });

  const wiggleTimingConfig = getAnimationValueMergedConfig({
    animationValue: animationConfig?.wiggle,
    property: 'timingConfig',
    defaultValue: WIGGLE_TIMING_CONFIG,
  });

  const enteringAnimation =
    placement === 'top' ? enteringTopValue : enteringBottomValue;
  const exitingAnimation =
    placement === 'top' ? exitingTopValue : exitingBottomValue;

  /**
   * The default entering animation is driven by the container's animated
   * style, not by a Reanimated layout animation. With a layout animation, the
   * first toast after the overlay mounts never renders a Liquid Glass
   * background (expo-glass-effect, iOS 26): the effect stays invisible for
   * the lifetime of that toast. A custom `entering` animation, and a toast
   * without animated styles, still use the layout animation.
   */
  const isDefaultEntering =
    isAnimatedStyleActive &&
    enteringAnimation === (placement === 'top' ? enteringTop : enteringBottom);

  const enterTranslateY = useSharedValue(
    isDefaultEntering && !isAnimationDisabledValue && !isBehindStack
      ? placement === 'top'
        ? -ENTER_OFFSET
        : ENTER_OFFSET
      : 0
  );

  useEffect(() => {
    if (enterTranslateY.get() !== 0) {
      enterTranslateY.set(withSpring(0, ENTER_SPRING_CONFIG));
    }
  }, [enterTranslateY]);

  /**
   * Extra scale of the wiggle animation, multiplied into the stack scale.
   * A new wiggle request for this toast pulses it twice; a request that
   * arrives during a wiggle starts over from the current scale.
   */
  const wiggleScale = useSharedValue(1);

  useAnimatedReaction(
    () => wiggle?.get(),
    (event, previous) => {
      // `previous` is null on the first run: a request made before this
      // toast mounted (e.g. for an earlier toast with the same ID) is not
      // for it
      if (
        !event ||
        previous === null ||
        previous === undefined ||
        event.token === previous.token ||
        event.id !== id ||
        isAnimationDisabledValue
      ) {
        return;
      }
      wiggleScale.set(
        withSequence(
          withTiming(wiggleScaleValue, wiggleTimingConfig),
          withTiming(1, wiggleTimingConfig),
          withTiming(wiggleScaleValue, wiggleTimingConfig),
          withTiming(1, wiggleTimingConfig)
        )
      );
    }
  );

  // Gesture state shared values
  const isDragging = useSharedValue(false);
  const gestureTranslateY = useSharedValue(0);
  const gestureTranslateX = useSharedValue(0);
  /**
   * Axis the current drag is locked to. A drag only goes sideways where a
   * sideways swipe dismisses the toast; otherwise it is vertical.
   */
  const dragAxis = useSharedValue(DRAG_AXIS_NONE);

  /**
   * Height handling. The front toast lays out at its natural height
   * (`isHeightFree`); every toast behind it springs an explicit height to the
   * front toast's natural height, so a smaller toast in front hides the
   * taller ones behind it. Natural heights are recorded in `heights`. All of
   * this runs on the UI thread from `useAnimatedReaction`, without React
   * re-renders.
   */
  const isHeightFree = useSharedValue(true);
  const animatedHeight = useSharedValue(0);

  /**
   * Whether the content of the toast is shown (`1`) or faded out (`0`). Shown
   * for the front toast, and for the toast right behind it while the front
   * toast is dragged (`frontDrag`), so it is readable as the front one is
   * swiped away.
   */
  const isContentVisible = useSharedValue(1);

  /**
   * Last stack position of the toast while it was in the stack. A hidden
   * toast leaves the stack on the UI thread before React unmounts it and its
   * exiting animation starts; until then (and during the exit) it keeps this
   * position instead of animating to a fallback one.
   */
  const lastPosition = useSharedValue<{ index: number; total: number } | null>(
    null
  );

  /**
   * Distance of the toast from the screen edge while the stack is expanded:
   * the heights of the toasts in front of it plus the gaps. `0` while the
   * stack is collapsed.
   */
  const listOffset = useSharedValue(0);

  useAnimatedReaction(
    () => {
      const heightsValue = heights.get();
      let isFront: boolean;
      let isRevealed = false;
      let isExpanded = false;
      let offset = 0;
      let frontId: string | undefined;
      let position: { index: number; total: number } | undefined;
      if (stack) {
        const stackValue = stack.get();
        const stackIndex =
          id !== undefined ? stackValue.positions[id] : undefined;
        // Hidden (or not in the stack yet): keep the content opacity and the
        // height it has, so it exits exactly as it was shown
        if (stackIndex === undefined) return null;
        frontId = stackValue.frontId;
        isFront = stackValue.frontId === id;
        position = { index: stackIndex, total: stackValue.total };
        isExpanded = expansion?.value.get() === 1 && stackValue.total > 1;
        if (isExpanded) {
          // Place in the list: after every toast in front of this one
          for (const otherId in stackValue.positions) {
            if (stackValue.positions[otherId]! > stackIndex) {
              offset += (heightsValue[otherId] ?? 0) + EXPANDED_GAP;
            }
          }
        }
        // Next in line while the front toast is dragged away
        isRevealed =
          !isExpanded &&
          frontDrag?.get() === 1 &&
          stackIndex === stackValue.total - 2;
      } else {
        // Rendered outside the provider: the newest measured toast is in front
        const heightIds = Object.keys(heightsValue);
        frontId = heightIds[heightIds.length - 1];
        isFront = index === total.get() - 1;
      }
      return {
        isFront,
        isRevealed,
        isExpanded,
        offset,
        front: frontId !== undefined ? heightsValue[frontId] : undefined,
        own: id !== undefined ? heightsValue[id] : undefined,
        position,
      };
    },
    (current) => {
      if (current === null) return;

      if (current.position) lastPosition.set(current.position);
      listOffset.set(current.offset);
      isContentVisible.set(
        current.isFront || current.isRevealed || current.isExpanded ? 1 : 0
      );

      // In an expanded stack every toast behaves like the front one
      if (current.isFront || current.isExpanded) {
        if (isHeightFree.get()) return;

        // Coming back to the front (or expanding): spring to its own natural
        // height, then release the explicit height so content changes can
        // resize it.
        if (current.own === undefined || isAnimationDisabledValue) {
          isHeightFree.set(true);
          return;
        }
        animatedHeight.set(
          withSpring(current.own, HEIGHT_SPRING_CONFIG, (finished) => {
            if (finished) isHeightFree.set(true);
          })
        );
        return;
      }

      // Stacked: take the front toast's height. Revealed by a drag of the
      // front toast: take its own height, as it is about to become the front
      // one and its content must not be cut off.
      const target = current.isRevealed
        ? (current.own ?? current.front)
        : current.front;
      if (target === undefined) return;

      if (isHeightFree.get()) {
        // Pin the current natural height first so switching from `auto` to
        // an explicit height does not jump.
        animatedHeight.set(current.own ?? target);
        isHeightFree.set(false);
      }

      animatedHeight.set(
        isAnimationDisabledValue
          ? target
          : withSpring(target, HEIGHT_SPRING_CONFIG)
      );
    }
    // No dependency array: on native, Reanimated re-registers the reaction
    // whenever the captured closure changes.
  );

  /**
   * Height of the root that is not content: its borders. Measured while the
   * height is free and added to the content height measured while stacked.
   */
  const rootChromeHeight = useSharedValue(0);

  /**
   * Latest layout heights of the root and of the content view
   */
  const rootLayoutHeightRef = useRef<number | undefined>(undefined);
  const contentLayoutHeightRef = useRef<number | undefined>(undefined);

  /**
   * Writes the natural height of this toast to `heights` on the UI thread.
   * An unchanged height does not notify the animated styles that read it.
   *
   * While the height is free, the root is at its natural height. While the
   * toast is stacked, the root has the front toast's height, so the natural
   * height comes from the content view instead: its content is hidden then
   * and laid out at its own height (see `rContentStyle`). This keeps the
   * height right when a stacked toast changes its content, e.g. after
   * `toast.update()`.
   */
  const recordLayoutHeight = useCallback(() => {
    if (id === undefined) return;
    const rootHeight = rootLayoutHeightRef.current;
    const contentHeight = contentLayoutHeightRef.current;
    heights.modify((value) => {
      'worklet';
      let naturalHeight: number | undefined;
      if (isHeightFree.get()) {
        naturalHeight = rootHeight;
        if (
          rootHeight !== undefined &&
          contentHeight !== undefined &&
          isContentVisible.get() === 1
        ) {
          rootChromeHeight.set(rootHeight - contentHeight);
        }
      } else if (isContentVisible.get() === 0 && contentHeight !== undefined) {
        naturalHeight = contentHeight + rootChromeHeight.get();
      }
      if (naturalHeight === undefined || value[id] === naturalHeight) {
        return value;
      }
      return { ...value, [id]: naturalHeight };
    }, false);
  }, [heights, id, isHeightFree, isContentVisible, rootChromeHeight]);

  /**
   * Records the height measured synchronously at mount. Every toast mounts
   * at its natural height, so the value is valid even for a toast that
   * mounts behind the stack.
   */
  const recordMountHeight = useCallback(
    (measuredHeight: number) => {
      if (id === undefined) return;
      rootLayoutHeightRef.current = measuredHeight;
      heights.modify((value) => {
        'worklet';
        if (value[id] === measuredHeight) return value;
        return { ...value, [id]: measuredHeight };
      }, false);
    },
    [heights, id]
  );

  /**
   * Keeps the natural height up to date when the toast changes size after
   * mount
   */
  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      rootLayoutHeightRef.current = event.nativeEvent.layout.height;
      recordLayoutHeight();
    },
    [recordLayoutHeight]
  );

  /**
   * Keeps the natural height up to date when the content changes size
   * while the toast is stacked behind the front one
   */
  const onContentLayout = useCallback(
    (event: LayoutChangeEvent) => {
      contentLayoutHeightRef.current = event.nativeEvent.layout.height;
      recordLayoutHeight();
    },
    [recordLayoutHeight]
  );

  /**
   * Gesture objects are memoized: a new `Gesture.Pan()` on every render makes
   * `GestureDetector` reattach its native handler.
   */
  const panGesture = useMemo(() => {
    // Hides a toast that was swiped away. Through the provider `onHide`
    // gets the `'swipe'` reason.
    const hideSwiped = (toastId: string) => {
      if (dismiss) {
        dismiss(toastId, 'swipe');
      } else {
        hide?.(toastId);
      }
    };

    // Delays the hide call based on velocity so the decay animation can play
    const delayedHide = (toastId: string, velocity: number) => {
      const velocityBasedTimeout = Math.min(200, Math.abs(velocity));
      setTimeout(() => hideSwiped(toastId), velocityBasedTimeout);
    };

    return Gesture.Pan()
      .enabled(!isAnimationDisabledValue && isSwipeable)
      .onBegin(() => {
        isDragging.set(true);
        gestureTranslateY.set(0);
        gestureTranslateX.set(0);
        dragAxis.set(DRAG_AXIS_NONE);
        // Keep the toast on screen while the user holds it
        if (id && timers) scheduleOnRN(timers.pause, id);
      })
      .onStart(() => {
        // The drag has started (not just a touch): let the toast behind the
        // front toast show its content while it is moved away
        if (
          frontDrag &&
          stack &&
          stack.get().frontId === id &&
          expansion?.value.get() !== 1
        ) {
          frontDrag.set(1);
        }
      })
      .onChange((event) => {
        if (!isDragging.get()) return;

        const translationY = event.translationY;
        const maxDragDistance = screenHeight;
        const rubberEffectDistance = 40;
        const isStackExpanded = expansion?.value.get() === 1;

        // The first movement decides the axis. Sideways only where a
        // sideways swipe dismisses the toast: in an expanded stack, or when
        // `swipeDirection` allows it.
        if (dragAxis.get() === DRAG_AXIS_NONE) {
          const canSwipeSideways =
            isStackExpanded || swipeDirection !== 'vertical';
          dragAxis.set(
            canSwipeSideways &&
              Math.abs(event.translationX) > Math.abs(translationY)
              ? DRAG_AXIS_X
              : DRAG_AXIS_Y
          );
        }

        if (dragAxis.get() === DRAG_AXIS_X) {
          gestureTranslateX.set(event.translationX);
          return;
        }

        // Towards the screen edge (up for top placement, down for bottom)
        // the toast follows the finger and can be swiped away, unless the
        // stack is expanded or only sideways swipes dismiss. Everything
        // else gets the rubber effect.
        const isTowardsEdge =
          placement === 'top' ? translationY < 0 : translationY > 0;

        if (
          isTowardsEdge &&
          !isStackExpanded &&
          swipeDirection !== 'horizontal'
        ) {
          gestureTranslateY.set(translationY);
          return;
        }

        gestureTranslateY.set(
          Math.sign(translationY) *
            interpolate(
              Math.abs(translationY),
              [0, maxDragDistance],
              [0, rubberEffectDistance],
              Extrapolation.CLAMP
            )
        );
      })
      .onFinalize((event) => {
        const translationY = event.translationY;
        const velocityY = event.velocityY;
        const dismissThreshold = 50;
        const velocityThreshold = 500;

        // Dismiss when the distance is over 50px or the velocity is over 500
        const shouldDismiss =
          Math.abs(translationY) > dismissThreshold ||
          Math.abs(velocityY) > velocityThreshold;

        const isDismissDirection =
          placement === 'top' ? translationY < 0 : translationY > 0;

        if (dragAxis.get() === DRAG_AXIS_X) {
          const translationX = event.translationX;
          const velocityX = event.velocityX;
          const isFlick = Math.abs(velocityX) > velocityThreshold;

          if ((Math.abs(translationX) > dismissThreshold || isFlick) && id) {
            // Carry on to the side it was swiped (or flicked) to, at the
            // release speed, until it is off the screen; hide it only then.
            // It stays there until it unmounts, so `isDragging` is not reset.
            const side = (isFlick ? velocityX : translationX) < 0 ? -1 : 1;
            const target = side * (screenWidth + SWIPE_OUT_OVERSHOOT);
            const speed = Math.max(Math.abs(velocityX), SWIPE_OUT_MIN_SPEED);
            const duration = Math.min(
              SWIPE_OUT_MAX_DURATION,
              Math.max(
                SWIPE_OUT_MIN_DURATION,
                (Math.abs(target - translationX) / speed) * 1000
              )
            );
            const toastId = id;
            gestureTranslateX.set(
              withTiming(
                target,
                { duration, easing: Easing.linear },
                (finished) => {
                  // Not finished: the toast was caught again mid-flight
                  if (finished) scheduleOnRN(hideSwiped, toastId);
                }
              )
            );
          } else {
            gestureTranslateX.set(withSpring(0));
            isDragging.set(false);
            frontDrag?.set(0);
            if (id && timers) scheduleOnRN(timers.resume, id);
          }
          return;
        }

        if (expansion && expansion.value.get() === 1) {
          // Expanded stack: a push towards the screen edge collapses it
          if (shouldDismiss && isDismissDirection) {
            scheduleOnRN(expansion.set, false);
          }
          gestureTranslateY.set(withSpring(0));
          isDragging.set(false);
          if (id && timers) scheduleOnRN(timers.resume, id);
          return;
        }

        // A pull away from the screen edge expands a stack of two or more
        const shouldExpand =
          expansion !== undefined &&
          !isDismissDirection &&
          (Math.abs(translationY) > EXPAND_DRAG_DISTANCE ||
            Math.abs(velocityY) > EXPAND_DRAG_VELOCITY) &&
          stack !== undefined &&
          stack.get().total > 1;
        if (shouldExpand) {
          scheduleOnRN(expansion.set, true);
        }

        if (
          shouldDismiss &&
          isDismissDirection &&
          swipeDirection !== 'horizontal' &&
          id
        ) {
          // Continue the motion with the release velocity
          gestureTranslateY.set(
            withDecay(
              {
                velocity: velocityY * 1.5,
                clamp:
                  placement === 'top'
                    ? [Number.NEGATIVE_INFINITY, 0]
                    : [0, Number.POSITIVE_INFINITY],
              },
              () => {
                isDragging.set(false);
              }
            )
          );
          // Delay the hide call so the decay animation can play
          scheduleOnRN(delayedHide, id, velocityY);
        } else {
          // Animate back to 0
          gestureTranslateY.set(withSpring(0));
          isDragging.set(false);
          // Not dismissed: hide the content of the toast behind it again
          frontDrag?.set(0);
          if (id && timers) scheduleOnRN(timers.resume, id);
        }
      });
  }, [
    gestureTranslateY,
    hide,
    dismiss,
    id,
    isAnimationDisabledValue,
    isDragging,
    isSwipeable,
    swipeDirection,
    placement,
    screenHeight,
    screenWidth,
    gestureTranslateX,
    dragAxis,
    stack,
    frontDrag,
    timers,
    expansion,
  ]);

  const rContainerStyle = useAnimatedStyle(() => {
    const sign = placement === 'top' ? 1 : -1;

    // Live stack position; falls back to the props outside the provider.
    // The first run happens on the JS thread at mount: read the plain store
    // snapshot there, since `stack.get()` on the JS thread blocks on a
    // synchronous call to the UI thread after every stack change.
    const stackValue = isRNRuntime() && getStack ? getStack() : stack?.get();
    const stackIndex = id !== undefined ? stackValue?.positions[id] : undefined;
    // A hidden toast is out of the stack but still on screen until its
    // exiting animation ends: keep its last position (only read on the UI
    // thread, where it is written)
    const frozenPosition =
      stackValue && stackIndex === undefined && !isRNRuntime()
        ? lastPosition.get()
        : null;
    const totalValue = frozenPosition
      ? frozenPosition.total
      : stackValue
        ? stackValue.total
        : total.get();
    const currentIndex = frozenPosition
      ? frozenPosition.index
      : (stackIndex ?? index);

    const inputRange = [totalValue - 1, totalValue - 2];
    const opacityInputRange = [
      totalValue - maxVisibleToasts,
      totalValue - maxVisibleToasts - 1,
    ];

    const opacity = interpolate(currentIndex, opacityInputRange, opacityValue);

    const pointerEvents = opacity <= 0 ? 'none' : 'auto';

    // Expanded stack: the toasts are laid out as a list (`rPositionStyle`),
    // not offset and scaled behind the front one. The first run happens on
    // the JS thread, where the plain value is read (see `stackValue`).
    const isExpanded =
      totalValue > 1 &&
      (isRNRuntime()
        ? expansion?.get() === true
        : expansion?.value.get() === 1);

    // During a drag the gesture drives translateY and scale
    if (isDragging.get()) {
      return {
        pointerEvents,
        opacity: isAnimationDisabledValue
          ? opacity
          : withTiming(opacity, opacityTimingConfig),
        transform: [
          { translateY: enterTranslateY.get() },
          { translateY: gestureTranslateY.get() },
          { translateX: gestureTranslateX.get() },
          {
            // Slight press-in while the toast is held
            scale: isAnimationDisabledValue
              ? DRAG_SCALE
              : withSpring(DRAG_SCALE),
          },
          { scale: wiggleScale.get() },
        ],
      };
    }

    // Stack position: toasts behind the front one move away and shrink
    const translateY = isExpanded
      ? 0
      : interpolate(
          currentIndex,
          inputRange,
          [translateYValue[0], translateYValue[1] * sign],
          {
            extrapolateLeft: Extrapolation.CLAMP,
          }
        );
    const scale = isExpanded
      ? 1
      : interpolate(currentIndex, inputRange, scaleValue, {
          extrapolateLeft: Extrapolation.CLAMP,
        });

    if (isAnimationDisabledValue) {
      return {
        pointerEvents,
        opacity,
        transform: [
          { translateY: enterTranslateY.get() },
          { translateY },
          { translateX: 0 },
          { scale },
          { scale: wiggleScale.get() },
        ],
      };
    }

    return {
      pointerEvents,
      opacity: withTiming(opacity, opacityTimingConfig),
      transform: [
        { translateY: enterTranslateY.get() },
        { translateY: withTiming(translateY, translateYTimingConfig) },
        // Returns a toast that was dragged sideways and released
        { translateX: withTiming(0, translateYTimingConfig) },
        { scale: withTiming(scale, scaleTimingConfig) },
        { scale: wiggleScale.get() },
      ],
    };
  });

  /**
   * Place of the toast in the list of an expanded stack: its distance from
   * the screen edge. Animated as a layout property (`top` / `bottom`) of the
   * outermost view rather than as a transform, so the toast is laid out
   * where it is drawn and receives touches there.
   */
  const rPositionStyle = useAnimatedStyle(() => {
    const offset = isAnimationDisabledValue
      ? listOffset.get()
      : withTiming(listOffset.get(), translateYTimingConfig);
    return placement === 'top' ? { top: offset } : { bottom: offset };
  });

  /**
   * Height of the toast root. Kept on the root (which clips its content)
   * while the stack transform lives on a wrapper view: Android clips a scaled
   * view against its unscaled bounds, so scaling the clipping view itself
   * lets a strip of overflowing content show at its bottom edge.
   */
  const rRootStyle = useAnimatedStyle(() => ({
    // `auto` lets the front toast lay out (and be measured) at its natural height
    height: isHeightFree.get() ? 'auto' : animatedHeight.get(),
  }));

  /**
   * Content of the toast: faded out while the toast is stacked behind the
   * front one, where it is also not touchable.
   */
  const rContentStyle = useAnimatedStyle(() => {
    const contentOpacity = isContentVisible.get();
    // Hidden behind the front toast: the content stops filling the root
    // (which has the front toast's height) and takes its own height, so the
    // natural height of the toast can be measured while it is stacked. A
    // column root sizes the content on the main axis, a row root on the
    // cross axis.
    const isReleased = contentOpacity === 0 && !isHeightFree.get();
    return {
      pointerEvents: contentOpacity === 0 ? 'none' : 'auto',
      opacity: isAnimationDisabledValue
        ? contentOpacity
        : withTiming(contentOpacity, CONTENT_TIMING_CONFIG),
      flexGrow: isReleased && !isRowLayout ? 0 : 1,
      alignSelf: isReleased && isRowLayout ? 'flex-start' : 'stretch',
    };
  });

  return {
    rContainerStyle,
    rPositionStyle,
    rRootStyle,
    rContentStyle,
    onLayout,
    onContentLayout,
    recordMountHeight,
    layoutTransition: isAnimationDisabledValue
      ? undefined
      : ROOT_LAYOUT_TRANSITION,
    isAllAnimationsDisabled,
    entering:
      isAnimationDisabledValue || isDefaultEntering
        ? undefined
        : enteringAnimation,
    exiting: isAnimationDisabledValue ? undefined : exitingAnimation,
    panGesture,
  };
}

// --------------------------------------------------

/**
 * Animation hook for Toast.Progress.
 *
 * The indicator follows the auto-dismiss timer of the toast instead of
 * running an animation of its own: every time the timer starts, stops or
 * restarts, the indicator jumps to the time that is left and, while the
 * timer runs, shrinks to nothing over exactly that time. So it stops when
 * the toast is held or dragged, the stack is expanded or the app is in the
 * background, and starts over after an update or a wiggle.
 */
export function useToastProgressAnimation(options: {
  id: string | undefined;
  timers: ToastTimerControls | undefined;
}) {
  const { id, timers } = options;

  /** Part of the duration that is left, from `1` down to `0` */
  const progress = useSharedValue(1);
  /** `0` while the toast has no timer (persistent or loading) */
  const hasTimer = useSharedValue(0);

  useEffect(() => {
    if (!timers || id === undefined) return;

    return timers.watch(id, (state) => {
      if (!state) {
        cancelAnimation(progress);
        hasTimer.set(0);
        return;
      }

      hasTimer.set(1);
      progress.set(
        state.total > 0 ? Math.min(1, state.remaining / state.total) : 0
      );
      if (state.isRunning) {
        progress.set(
          withTiming(0, {
            duration: state.remaining,
            easing: Easing.linear,
            // The bar shows how much time is left; it is not decoration
            reduceMotion: ReduceMotion.Never,
          })
        );
      }
    });
  }, [id, timers, progress, hasTimer]);

  const rIndicatorStyle = useAnimatedStyle(() => ({
    opacity: hasTimer.get(),
    transform: [{ scaleX: progress.get() }],
  }));

  return { rIndicatorStyle };
}

// --------------------------------------------------

/**
 * Entering and exiting animations of a part of the toast that appears,
 * changes or goes away while the toast is shown. The title and description
 * are keyed by their text, so a new text mounts a new element.
 *
 * - A new part fades in, unless it is part of the first render of the
 *   toast.
 * - A part that is replaced or removed fades out, unless the toast itself
 *   is leaving: then it stays as it is and the toast's own exiting animation
 *   takes it along with the rest.
 */
export function useToastPartTransition(options: {
  isMountedRef: RefObject<boolean> | undefined;
  id: string | undefined;
  stack: SharedValue<ToastStackState> | undefined;
}) {
  const { isMountedRef, id, stack } = options;

  const { isAllAnimationsDisabled } = useAnimationSettings();

  const exiting = useCallback(() => {
    'worklet';
    // A hidden toast is out of the stack on the UI thread before React
    // unmounts it, so by now the stack tells whether the toast is leaving
    const isToastLeaving =
      stack !== undefined &&
      id !== undefined &&
      stack.get().positions[id] === undefined;
    return {
      initialValues: { opacity: 1 },
      animations: {
        opacity: isToastLeaving
          ? withTiming(1, { duration: PART_LEAVE_HOLD_DURATION })
          : withTiming(0, { duration: PART_EXIT_DURATION }),
      },
    };
  }, [stack, id]);

  if (isAllAnimationsDisabled) {
    return { entering: undefined, exiting: undefined };
  }

  return {
    entering: isMountedRef?.current ? PART_ENTERING : undefined,
    exiting,
  };
}
