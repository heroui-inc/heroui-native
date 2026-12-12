import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  cubicBezier,
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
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
import { scheduleOnRN } from 'react-native-worklets';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import {
  animateTo,
  mergeMotion,
  pickMotion,
  toSpringPhysics,
  toWorkletMotion,
  useMotionRootDisabled,
  withLayoutMotion,
  type Motion,
  type WorkletMotion,
} from '../../helpers/internal/motion';
import type { ToastStacks } from '../../providers/toast/toast-store';
import type { ToastTimerControls } from '../../providers/toast/types';
import type { ToastPresenceByPlacement } from './toast.base-types';
import { EXPANDED_PILE_SIZE } from './toast.constants';
import type { UseToastRootAnimationOptions } from './toast.types';

// --------------------------------------------------

export const enteringTop = FadeInUp.springify()
  .withInitialValues({
    opacity: 1,
    transform: [{ translateY: -100 }],
  })
  .mass(3);

export const enteringBottom = FadeInDown.springify()
  .withInitialValues({
    opacity: 1,
    transform: [{ translateY: 100 }],
  })
  .mass(3);

/**
 * Distance the default entering animation slides a toast in from, and the
 * default exit slides it out to
 */
const ENTER_OFFSET = 100;

/**
 * Timing of the default exit: v1's keyframe, 150 ms on a curve close to
 * `ease-in`. A `Motion` in `exiting` replaces it.
 */
const EXIT_MOTION: Motion = {
  duration: 150,
  easing: cubicBezier(0.4, 0, 1, 1),
};

/**
 * The default exit: the toast slides towards its screen edge, scales to
 * 0.97 and fades to half. A worklet, so any `Motion` (a curve or a spring)
 * times it, which a `Keyframe` cannot.
 */
function createToastExit(edge: -1 | 1, motion: WorkletMotion) {
  return () => {
    'worklet';
    return {
      initialValues: {
        opacity: 1,
        transform: [{ translateY: 0 }, { scale: 1 }],
      },
      animations: {
        opacity: animateTo(motion, 0.5),
        transform: [
          { translateY: animateTo(motion, edge * ENTER_OFFSET) },
          { scale: animateTo(motion, 0.97) },
        ],
      },
    };
  };
}

/** `entering` / `exiting` given per placement, not as a timing */
function isPresenceByPlacement(
  value: ToastPresenceByPlacement | Motion | undefined
): value is ToastPresenceByPlacement {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('top' in value || 'bottom' in value)
  );
}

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
 * Whether the code runs on the React Native (JS) runtime rather than on the
 * UI runtime. Read from the globals the worklets runtime sets, so it does
 * not depend on a helper that only newer `react-native-worklets` versions
 * export.
 */
function isOnRNRuntime(): boolean {
  'worklet';
  const runtime = globalThis as {
    __RUNTIME_KIND?: number;
    _WORKLET?: boolean;
  };
  return runtime.__RUNTIME_KIND !== undefined
    ? runtime.__RUNTIME_KIND === 1
    : runtime._WORKLET !== true;
}

/**
 * A swipe dismisses when the toast was moved this far, or flicked this fast
 */
const DISMISS_DISTANCE = 50;
const DISMISS_VELOCITY = 500;
/**
 * A drag released while it moves back this fast is taken back: the user
 * changed their mind
 */
const TAKE_BACK_VELOCITY = 200;

/**
 * Axis a drag is locked to once the finger has moved
 */
const DRAG_AXIS_NONE = 0;
const DRAG_AXIS_X = 1;
const DRAG_AXIS_Y = 2;

/**
 * Movement a drag needs before its axis is decided. On Android the first
 * event of a pan reports no movement at all (the translation is counted
 * from the point where the gesture activates), so deciding on that event
 * would lock every drag to the vertical axis.
 */
const DRAG_AXIS_LOCK_DISTANCE = 4;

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

/**
 * Each half of a wiggle pulse. v1's `withTiming` without an easing used
 * Reanimated's default curve, the motion default.
 */
const WIGGLE_MOTION: Motion = { duration: 125 };

/**
 * A toast's moves in the stack (opacity, offset, scale) and in the expanded
 * list. v1 had one 300 ms timing per value; they were always the same.
 */
const STACK_MOTION: Motion = { duration: 300 };

/** The stack's fixed look: fully shown at the front, faded out past it */
const STACK_OPACITY: [number, number] = [1, 0];

/** Offset of a toast behind the front one, towards the screen's middle */
const STACK_OFFSET: [number, number] = [0, 10];

/** Scale of a toast behind the front one */
const STACK_SCALE: [number, number] = [1, 0.97];

/**
 * The spring that returns a dragged toast to its place: v1's `withSpring(0)`
 * (Reanimated's default, stiffness 900, damping 120, mass 4) as a period and
 * no bounce, rounded to 5 ms (418.9 → 420). It starts with the finger's
 * speed.
 */
const SETTLE_SPRING = toSpringPhysics({ duration: 420, bounce: 0 });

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
 * - Expanded stack: while the stack is expanded the newest toasts
 *   (`maxVisibleToasts`) take their own height, show their content and move
 *   to their place in a list (the front toast at the screen edge, the older
 *   ones after it). Toasts older than that stay piled behind the last row of
 *   the list, like the toasts behind the front one of a collapsed stack. A
 *   pull away from the edge expands the stack, a push back towards it
 *   collapses it, and a sideways swipe dismisses one toast of the list.
 */
export function useToastRootAnimation(options: UseToastRootAnimationOptions) {
  const {
    animation,
    index,
    total,
    heights,
    placement = 'top',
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
    isHeightAppOwned = false,
  } = options;

  const { height: screenHeight, width: screenWidth } = useWindowDimensions();

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const isAnimationDisabledValue =
    isAllAnimationsDisabled || animation === false;

  const custom = typeof animation === 'object' ? animation : undefined;

  // Entering and exiting: a preset per placement, or a timing for the
  // default motion
  const enteringOption = custom?.entering;
  const exitingOption = custom?.exiting;
  const enteringPreset = isPresenceByPlacement(enteringOption)
    ? enteringOption[placement]
    : undefined;
  const exitingPreset = isPresenceByPlacement(exitingOption)
    ? exitingOption[placement]
    : undefined;
  const enteringMotion = isPresenceByPlacement(enteringOption)
    ? undefined
    : enteringOption;
  const exitingMotion = isPresenceByPlacement(exitingOption)
    ? undefined
    : exitingOption;

  // The stack's fixed look
  const opacityValue = STACK_OPACITY;
  const translateYValue = STACK_OFFSET;
  const scaleValue = STACK_SCALE;

  /**
   * Timings resolved for worklets: the stack's moves from the top-level
   * timing, the wiggle from its own key (`false` turns it off)
   */
  const topLevel = custom ? pickMotion(custom) : undefined;
  const ownWiggle = custom?.wiggle;
  const timingKey = JSON.stringify([topLevel ?? null, ownWiggle ?? null]);
  const { stackMotion, wiggleMotion } = useMemo(
    () => ({
      stackMotion: toWorkletMotion(mergeMotion(STACK_MOTION, topLevel)),
      wiggleMotion:
        ownWiggle === false
          ? null
          : toWorkletMotion(mergeMotion(WIGGLE_MOTION, ownWiggle)),
    }),
    // `timingKey` captures `topLevel` and `ownWiggle`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timingKey]
  );
  const wiggleScaleValue = WIGGLE_SCALE;

  const enteringMotionKey = JSON.stringify(enteringMotion ?? null);
  const exitingMotionKey = JSON.stringify(exitingMotion ?? null);

  /** A preset, or the default slide (a layout animation only as fallback) */
  const enteringAnimation = useMemo(() => {
    if (enteringPreset) return enteringPreset;
    if (!enteringMotion) {
      return placement === 'top' ? enteringTop : enteringBottom;
    }
    return withLayoutMotion(
      (placement === 'top' ? FadeInUp : FadeInDown)
        .createInstance()
        .withInitialValues({
          opacity: 1,
          transform: [
            {
              translateY: placement === 'top' ? -ENTER_OFFSET : ENTER_OFFSET,
            },
          ],
        }),
      enteringMotion
    );
    // `enteringMotionKey` captures `enteringMotion`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enteringPreset, placement, enteringMotionKey]);

  const exitingAnimation = useMemo(
    () =>
      exitingPreset ??
      createToastExit(
        placement === 'top' ? -1 : 1,
        toWorkletMotion(exitingMotion ?? EXIT_MOTION)
      ),
    // `exitingMotionKey` captures `exitingMotion`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exitingPreset, placement, exitingMotionKey]
  );

  /**
   * The default entering animation is driven by the container's animated
   * style, not by a Reanimated layout animation. With a layout animation, the
   * first toast after the overlay mounts never renders a Liquid Glass
   * background (expo-glass-effect, iOS 26): the effect stays invisible for
   * the lifetime of that toast. A custom `entering` animation, and a toast
   * without animated styles, still use the layout animation.
   */
  const isDefaultEntering = isAnimatedStyleActive && !enteringPreset;

  const enterTranslateY = useSharedValue(
    isDefaultEntering && !isAnimationDisabledValue && !isBehindStack
      ? placement === 'top'
        ? -ENTER_OFFSET
        : ENTER_OFFSET
      : 0
  );

  // The entrance runs once, with the timing the toast mounted with
  const enterMotionRef = useRef(
    enteringMotion ? toWorkletMotion(enteringMotion) : null
  );
  useEffect(() => {
    if (enterTranslateY.get() !== 0) {
      const motion = enterMotionRef.current;
      enterTranslateY.set(
        motion ? animateTo(motion, 0) : withSpring(0, ENTER_SPRING_CONFIG)
      );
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
        isAnimationDisabledValue ||
        wiggleMotion === null
      ) {
        return;
      }
      wiggleScale.set(
        withSequence(
          animateTo(wiggleMotion, wiggleScaleValue),
          animateTo(wiggleMotion, 1),
          animateTo(wiggleMotion, wiggleScaleValue),
          animateTo(wiggleMotion, 1)
        )
      );
    }
  );

  // Gesture state shared values
  const isDragging = useSharedValue(false);
  const gestureTranslateY = useSharedValue(0);
  const gestureTranslateX = useSharedValue(0);
  /**
   * Whether the pan recognised the touch as a drag. A touch that never
   * became one (a tap) must not dismiss or expand anything when it ends.
   */
  const isPanActive = useSharedValue(false);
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
      let isPiled = false;
      let offset = 0;
      let rowHeight: number | undefined;
      let frontId: string | undefined;
      let position: { index: number; total: number } | undefined;
      if (stack) {
        // The stack of this toast's edge of the screen
        const stackValue = stack.get()[placement];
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
          // The newest toasts are the rows of the list. Older ones stay in
          // a pile behind the last row: same place, same height.
          const lastRowIndex = Math.max(
            0,
            stackValue.total - Math.max(1, maxVisibleToasts)
          );
          isPiled = stackIndex < lastRowIndex;
          const anchorIndex = isPiled ? lastRowIndex : stackIndex;
          // Place in the list: after every toast in front of the row
          for (const otherId in stackValue.positions) {
            const otherIndex = stackValue.positions[otherId]!;
            if (otherIndex > anchorIndex) {
              offset += (heightsValue[otherId] ?? 0) + EXPANDED_GAP;
            } else if (isPiled && otherIndex === anchorIndex) {
              rowHeight = heightsValue[otherId];
            }
          }
        }
        // Next in line while the front toast is dragged away
        const draggedId = frontDrag?.get();
        isRevealed =
          !isExpanded &&
          draggedId !== undefined &&
          draggedId !== null &&
          draggedId === stackValue.frontId &&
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
        isPiled,
        offset,
        row: rowHeight,
        front: frontId !== undefined ? heightsValue[frontId] : undefined,
        own: id !== undefined ? heightsValue[id] : undefined,
        position,
      };
    },
    (current) => {
      if (current === null) return;

      if (current.position) lastPosition.set(current.position);
      listOffset.set(current.offset);
      // A row of an expanded stack behaves like the front toast
      const isRow = current.isExpanded && !current.isPiled;
      isContentVisible.set(
        current.isFront || current.isRevealed || isRow ? 1 : 0
      );

      if (current.isFront || isRow) {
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
      // one and its content must not be cut off. Piled behind the last row
      // of an expanded stack: take the height of that row.
      const target = current.isRevealed
        ? (current.own ?? current.front)
        : current.isPiled
          ? (current.row ?? current.front)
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

    // Returns a dragged toast to its place: with a spring that starts at the
    // finger's speed, or at once when animations are disabled
    const settle = (value: SharedValue<number>, velocity = 0) => {
      'worklet';
      value.set(
        isAnimationDisabledValue
          ? 0
          : withSpring(0, { ...SETTLE_SPRING, velocity })
      );
    };

    // The gesture is not an animation: it stays available when animations
    // are disabled (also by the system's Reduce Motion setting), so a toast
    // can always be swiped away and held
    return Gesture.Pan()
      .enabled(isSwipeable)
      .onBegin(() => {
        isDragging.set(true);
        isPanActive.set(false);
        gestureTranslateY.set(0);
        gestureTranslateX.set(0);
        dragAxis.set(DRAG_AXIS_NONE);
        // Keep the toast on screen while the user holds it
        if (id && timers) scheduleOnRN(timers.pause, id);
      })
      .onStart(() => {
        isPanActive.set(true);
        // The drag has started (not just a touch): let the toast behind the
        // front toast show its content while it is moved away
        if (
          frontDrag &&
          stack &&
          id !== undefined &&
          stack.get()[placement].frontId === id &&
          expansion?.value.get() !== 1
        ) {
          frontDrag.set(id);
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
          if (canSwipeSideways) {
            const distanceX = Math.abs(event.translationX);
            const distanceY = Math.abs(translationY);
            // Not moved far enough yet to tell which way the drag goes
            if (Math.max(distanceX, distanceY) < DRAG_AXIS_LOCK_DISTANCE) {
              return;
            }
            dragAxis.set(distanceX > distanceY ? DRAG_AXIS_X : DRAG_AXIS_Y);
          } else {
            dragAxis.set(DRAG_AXIS_Y);
          }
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
        // The toast behind the front one hides its content again, unless
        // this toast goes on to be dismissed
        const endReveal = () => {
          'worklet';
          if (frontDrag && id !== undefined && frontDrag.get() === id) {
            frontDrag.set(null);
          }
        };
        const release = () => {
          'worklet';
          isDragging.set(false);
          endReveal();
          if (id && timers) scheduleOnRN(timers.resume, id);
        };

        // A touch that never became a drag (a tap, or a hold): nothing to
        // decide, whatever small movement or speed it ended with
        if (!isPanActive.get()) {
          settle(gestureTranslateY);
          settle(gestureTranslateX);
          release();
          return;
        }
        isPanActive.set(false);

        const translationY = event.translationY;
        const velocityY = event.velocityY;

        if (dragAxis.get() === DRAG_AXIS_X) {
          const translationX = event.translationX;
          const velocityX = event.velocityX;
          const isFlick = Math.abs(velocityX) > DISMISS_VELOCITY;
          // Released while moving back towards the middle
          const isTakenBack =
            translationX * velocityX < 0 &&
            Math.abs(velocityX) > TAKE_BACK_VELOCITY;

          if (
            id &&
            (isFlick ||
              (Math.abs(translationX) > DISMISS_DISTANCE && !isTakenBack))
          ) {
            const toastId = id;
            if (isAnimationDisabledValue) {
              scheduleOnRN(hideSwiped, toastId);
              return;
            }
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
            settle(gestureTranslateX, velocityX);
            release();
          }
          return;
        }

        // Towards the screen edge the toast sits at: the dismiss direction
        const distanceToEdge =
          placement === 'top' ? -translationY : translationY;
        const velocityToEdge = placement === 'top' ? -velocityY : velocityY;

        // Moved (or flicked) towards the edge, and not released while
        // moving back
        const isSwipedToEdge =
          distanceToEdge > 0 &&
          velocityToEdge > -TAKE_BACK_VELOCITY &&
          (distanceToEdge > DISMISS_DISTANCE ||
            velocityToEdge > DISMISS_VELOCITY);

        if (expansion && expansion.value.get() === 1) {
          // Expanded stack: a push towards the screen edge collapses it
          if (isSwipedToEdge) {
            scheduleOnRN(expansion.set, false);
          }
          settle(gestureTranslateY, velocityY);
          release();
          return;
        }

        // A pull away from the screen edge expands a stack of two or more
        const shouldExpand =
          expansion !== undefined &&
          distanceToEdge < 0 &&
          velocityToEdge < TAKE_BACK_VELOCITY &&
          (-distanceToEdge > EXPAND_DRAG_DISTANCE ||
            -velocityToEdge > EXPAND_DRAG_VELOCITY) &&
          stack !== undefined &&
          stack.get()[placement].total > 1;
        if (shouldExpand) {
          scheduleOnRN(expansion.set, true);
        }

        if (isSwipedToEdge && swipeDirection !== 'horizontal' && id) {
          if (isAnimationDisabledValue) {
            scheduleOnRN(hideSwiped, id);
            return;
          }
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
          // Not dismissed: back to its place
          settle(gestureTranslateY, velocityY);
          release();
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
    isPanActive,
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
    const stacks = isOnRNRuntime() && getStack ? getStack() : stack?.get();
    const stackValue = stacks?.[placement];
    const stackIndex = id !== undefined ? stackValue?.positions[id] : undefined;
    // A hidden toast is out of the stack but still on screen until its
    // exiting animation ends: keep its last position (only read on the UI
    // thread, where it is written)
    const frozenPosition =
      stackValue && stackIndex === undefined && !isOnRNRuntime()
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

    // Expanded stack: the toasts are laid out as a list (`rPositionStyle`),
    // not offset and scaled behind the front one. The first run happens on
    // the JS thread, where the plain value is read (see `stackValue`).
    const isExpanded =
      totalValue > 1 &&
      (isOnRNRuntime()
        ? expansion?.get() === true
        : expansion?.value.get() === 1);

    // Place in the pile behind the last row of an expanded stack: `0` for a
    // row of the list, `1` for the toast right behind the last row, and so on
    const pileDepth = isExpanded
      ? Math.max(0, totalValue - Math.max(1, maxVisibleToasts) - currentIndex)
      : 0;

    // Toasts that are drawn: the stack, plus the pile while it is expanded.
    // The next one fades out, and anything further back is not drawn.
    const visibleCount =
      maxVisibleToasts + (isExpanded ? EXPANDED_PILE_SIZE : 0);
    const opacityInputRange = [
      totalValue - visibleCount,
      totalValue - visibleCount - 1,
    ];

    const opacity =
      currentIndex < totalValue - visibleCount - 1
        ? 0
        : interpolate(currentIndex, opacityInputRange, opacityValue);

    // A piled toast is only a hint that there are more: it takes no touches
    const pointerEvents = opacity <= 0 || pileDepth > 0 ? 'none' : 'auto';

    // Stack position: toasts behind the front one move away and shrink. In
    // an expanded stack the rows stay as they are, and the pile does the
    // same behind the last row.
    const translateY = isExpanded
      ? pileDepth === 0
        ? 0
        : interpolate(
            pileDepth,
            [0, 1],
            [translateYValue[0], translateYValue[1] * sign]
          )
      : interpolate(
          currentIndex,
          inputRange,
          [translateYValue[0], translateYValue[1] * sign],
          {
            extrapolateLeft: Extrapolation.CLAMP,
          }
        );
    const scale = isExpanded
      ? pileDepth === 0
        ? 1
        : interpolate(pileDepth, [0, 1], scaleValue)
      : interpolate(currentIndex, inputRange, scaleValue, {
          extrapolateLeft: Extrapolation.CLAMP,
        });

    // During a drag the gesture moves the toast from its place in the stack
    if (isDragging.get()) {
      return {
        pointerEvents,
        opacity: isAnimationDisabledValue
          ? opacity
          : animateTo(stackMotion, opacity),
        transform: [
          { translateY: enterTranslateY.get() },
          { translateY: translateY + gestureTranslateY.get() },
          { translateX: gestureTranslateX.get() },
          {
            // Slight press-in while the toast is held
            scale: isAnimationDisabledValue
              ? scale * DRAG_SCALE
              : withSpring(scale * DRAG_SCALE),
          },
          { scale: wiggleScale.get() },
        ],
      };
    }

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
      opacity: animateTo(stackMotion, opacity),
      transform: [
        { translateY: enterTranslateY.get() },
        { translateY: animateTo(stackMotion, translateY) },
        // Returns a toast that was dragged sideways and released
        { translateX: animateTo(stackMotion, 0) },
        { scale: animateTo(stackMotion, scale) },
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
      : animateTo(stackMotion, listOffset.get());
    return placement === 'top' ? { top: offset } : { bottom: offset };
  });

  /**
   * Height of the toast root. Kept on the root (which clips its content)
   * while the stack transform lives on a wrapper view: Android clips a scaled
   * view against its unscaled bounds, so scaling the clipping view itself
   * lets a strip of overflowing content show at its bottom edge.
   */
  const rRootStyle = useAnimatedStyle(() =>
    isHeightAppOwned
      ? {}
      : {
          // `auto` lets the front toast lay out (and be measured) at its
          // natural height
          height: isHeightFree.get() ? 'auto' : animatedHeight.get(),
        }
  );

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
  stack: SharedValue<ToastStacks> | undefined;
}) {
  const { isMountedRef, id, stack } = options;

  const { isAllAnimationsDisabled } = useAnimationSettings();

  const exiting = useCallback(() => {
    'worklet';
    // A hidden toast is out of the stack on the UI thread before React
    // unmounts it, so by now the stack tells whether the toast is leaving
    const stacks = stack?.get();
    const isToastLeaving =
      stacks !== undefined &&
      id !== undefined &&
      stacks.top.positions[id] === undefined &&
      stacks.bottom.positions[id] === undefined;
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
