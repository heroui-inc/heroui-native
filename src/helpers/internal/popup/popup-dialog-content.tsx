import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { useWindowDimensions, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PopupContentProps } from '../../../primitives/popup';
import * as PopupPrimitives from '../../../primitives/popup';
import { PortalGestureRoot } from '../components/portal-gesture-root';
import { createMotionComponent } from '../motion/create-motion-component';
import type {
  MotionDefaults,
  MotionLayer,
  MotionStyle,
} from '../motion/motion.types';
import { NO_TRANSITION } from '../motion/use-motion-transition';
import { useSignal } from '../store';
import type { ViewRef } from '../types';
import { toDataAttributes } from '../utils/data-attributes';
import { usePopupSwipe } from './popup-swipe';
import {
  usePopupPresenceMotion,
  type PopupPresenceAnimation,
  type PopupPresenceChannel,
} from './popup.motion';

/**
 * Content of the dialog presentation: it transitions from its hidden look
 * (the component's `data-open` classes) over 200 ms, and leaves over
 * 150 ms.
 */
export const POPUP_DIALOG_ENTER: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 200, easing: 'ease-out' },
  transform: { duration: 200, easing: 'ease-out' },
};

export const POPUP_DIALOG_EXIT: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 150, easing: 'ease-in' },
  transform: { duration: 150, easing: 'ease-in' },
};

/** Space kept between the content and the keyboard, and the screen's top */
const KEYBOARD_GAP = 12;

export interface PopupDialogContentProps
  extends Omit<PopupContentProps, 'style' | 'ref'> {
  ref?: Ref<ViewRef>;
  className?: string;
  style?: MotionStyle;
  /**
   * Motion of the content's entrance and exit. The content carries
   * `data-open`: `data-[open=false]:` classes are its hidden look.
   */
  animation?: PopupPresenceAnimation;
  /**
   * Whether the content can be swiped away. A popup that is not
   * dismissable (`isDismissable={false}` on the root) cannot be swiped,
   * and neither can one whose motion is off (`animation={false}`,
   * `'disable-all'`, Reduce Motion).
   * @default true
   */
  isSwipeable?: boolean;
  /**
   * Whether the content moves up to stay clear of the keyboard, and limits
   * its height to the space above it
   * @default true
   */
  avoidKeyboard?: boolean;
  /** Static library styles of the content that className may override */
  base?: ViewStyle;
  children?: ReactNode;
}

const MotionContent = createMotionComponent(PopupPrimitives.Content);

/**
 * Content of a popup in the dialog presentation: a card laid out by its
 * portal (centered by default) that can be swiped away and stays clear of
 * the keyboard.
 *
 * The card carries `data-open`; its entrance and exit are CSS transitions
 * between the two looks. The swipe is finger-driven, so it runs on the UI
 * thread around the card.
 */
export function PopupDialogContent({
  ref,
  className,
  style,
  animation,
  isSwipeable = true,
  avoidKeyboard = true,
  base,
  children,
  ...props
}: PopupDialogContentProps) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);
  const keyboard = useSignal(PopupPrimitives.popupKeyboardFrame);
  const { height: windowHeight } = useWindowDimensions();
  const safeAreaInsets = useSafeAreaInsets();

  const isEntering = phase === 'opening' || phase === 'open';
  const isShown = phase === 'open';

  const { transition, exitDuration } = usePopupPresenceMotion({
    animation,
    enterDefaults: POPUP_DIALOG_ENTER,
    exitDefaults: POPUP_DIALOG_EXIT,
    isEntering,
  });

  // The popup stays mounted for the longest exit of its parts
  useLayoutEffect(
    () => PopupPrimitives.registerPopupExit(store, exitDuration),
    [store, exitDuration]
  );

  // Mounted with the hidden look: the next commit shows it
  useEffect(() => {
    if (phase === 'opening') {
      store.markPlaced();
    }
  }, [store, phase]);

  const { contentY, contentHeight, panGesture, rDragContainerStyle } =
    usePopupSwipe({ isSwipeable: isSwipeable && animation !== false });

  const dragContainerRef = useRef<ViewRef>(null);

  /** How far the content moved up for the keyboard */
  const [keyboardShift, setKeyboardShift] = useState(0);
  const keyboardShiftRef = useRef(keyboardShift);
  keyboardShiftRef.current = keyboardShift;

  const keyboardTop = avoidKeyboard ? keyboard.top : undefined;

  const measure = useCallback(() => {
    dragContainerRef.current?.measureInWindow((_x, y, _width, height) => {
      // Where the content rests without the shift
      const restY = y + keyboardShiftRef.current;
      contentY.set(restY);
      contentHeight.set(height);

      let shift = 0;
      if (keyboardTop !== undefined && keyboardTop < windowHeight) {
        const overlap = windowHeight - keyboardTop;
        const neededToClear = restY + height + KEYBOARD_GAP - keyboardTop;
        const roomAbove = restY - safeAreaInsets.top - KEYBOARD_GAP;
        // Centered in the space that is left when there is room for it,
        // and always clear of the keyboard; never above the screen's top
        shift = Math.max(
          0,
          Math.min(Math.max(overlap / 2, neededToClear), roomAbove)
        );
      }
      if (Math.abs(shift - keyboardShiftRef.current) >= 0.5) {
        setKeyboardShift(shift);
      }
    });
  }, [contentY, contentHeight, keyboardTop, windowHeight, safeAreaInsets.top]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  const motionLayer = useMemo<MotionLayer>(
    () => ({
      // The content shrinks with the room it is given: the space above
      // the keyboard, the safe area, its portal
      base: base ? { ...STYLES.shrink, ...base } : STYLES.shrink,
      transition,
    }),
    [base, transition]
  );

  const keyboardStyle = useMemo<ViewStyle>(
    () =>
      ({
        transform: [{ translateY: -keyboardShift }],
        transitionProperty: 'transform',
        transitionDuration: keyboard.duration,
        transitionTimingFunction: 'ease-out',
      }) as ViewStyle,
    [keyboardShift, keyboard.duration]
  );

  // The space above the keyboard, for content that would not fit in it.
  // With the keyboard down the content is limited by its portal alone (it
  // shrinks into it), so classes on the portal decide how far it may
  // reach, up to the whole screen
  const maxHeight =
    keyboardTop !== undefined && keyboardTop < windowHeight
      ? keyboardTop - safeAreaInsets.top - KEYBOARD_GAP * 2
      : undefined;

  return (
    <PortalGestureRoot>
      <GestureDetector gesture={panGesture}>
        <Animated.View
          ref={dragContainerRef}
          onLayout={measure}
          pointerEvents="box-none"
          collapsable={false}
          style={[
            STYLES.shrink,
            keyboardStyle,
            exitDuration > 0 ? undefined : NO_TRANSITION,
            maxHeight === undefined ? undefined : { maxHeight },
          ]}
        >
          <Animated.View
            style={[STYLES.shrink, rDragContainerStyle]}
            pointerEvents="box-none"
          >
            <MotionContent
              ref={ref}
              role="dialog"
              className={className}
              style={style}
              motionLayer={motionLayer}
              pointerEvents={isEntering ? 'auto' : 'none'}
              {...props}
              {...toDataAttributes({ open: isShown })}
            >
              {children}
            </MotionContent>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </PortalGestureRoot>
  );
}

const STYLES = {
  // Every view from the portal down to the content shrinks with the room
  // there is; React Native's default is not to
  shrink: { flexShrink: 1 } as ViewStyle,
};
