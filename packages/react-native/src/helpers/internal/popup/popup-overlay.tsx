import { useLayoutEffect, useMemo, type ReactNode, type Ref } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as PopupPrimitives from '../../../primitives/popup';
import { createMotionComponent } from '../motion/create-motion-component';
import type { MotionLayer } from '../motion/motion.types';
import { useSignal } from '../store';
import type { ViewRef } from '../types';
import { toDataAttributes } from '../utils/data-attributes';
import { usePopupSwipeOverlayStyle } from './popup-swipe';
import {
  POPUP_OVERLAY_ENTER,
  POPUP_OVERLAY_EXIT,
  usePopupPresenceMotion,
  type PopupPresenceAnimation,
} from './popup.motion';

/**
 * Motion of a popup overlay: its fade as the popup opens and closes.
 * - `undefined`: fades in over 200 ms and out over 150 ms
 * - `false`: appears and disappears at once
 * - object: a timing for both fades, and `entering` / `exiting` for one
 *
 * In the dialog presentation the overlay also fades with the swipe.
 */
export type PopupOverlayAnimation = PopupPresenceAnimation;

export interface PopupStyledOverlayProps extends Omit<ViewProps, 'style'> {
  ref?: Ref<ViewRef>;
  className?: string;
  style?: StyleProp<ViewStyle>;
  animation?: PopupOverlayAnimation;
}

const MotionPresence = createMotionComponent(View);

const PRESENCE_CLASS_NAME = 'popup__presence';

/**
 * The backdrop of a popup: what dims or blurs the screen behind the
 * content. It is visual only: presses go through it to the popup's layer,
 * which closes the popup. A bottom sheet dims the screen natively, so the
 * overlay renders nothing there.
 *
 * The fade runs on a view around the overlay, so the overlay's own
 * className and `style` (an `opacity-*` class) are never overridden.
 * `underlay` renders behind the overlay inside the fade (the blur of the
 * blur variant).
 */
export function PopupOverlay({
  className,
  style,
  animation,
  underlay,
  ...props
}: PopupStyledOverlayProps & { underlay?: ReactNode }) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);
  const presentation = useSignal(store.config, (config) => config.presentation);

  const { transition, exitDuration } = usePopupPresenceMotion({
    animation,
    enterDefaults: POPUP_OVERLAY_ENTER,
    exitDefaults: POPUP_OVERLAY_EXIT,
    isEntering: phase === 'opening' || phase === 'open',
  });

  // The popup stays mounted for the longest exit of its parts
  useLayoutEffect(
    () => PopupPrimitives.registerPopupExit(store, exitDuration),
    [store, exitDuration]
  );

  const motionLayer = useMemo<MotionLayer>(
    () => ({ base: StyleSheet.absoluteFill, transition }),
    [transition]
  );

  const rSwipeStyle = usePopupSwipeOverlayStyle();

  if (presentation === 'bottom-sheet') {
    return null;
  }

  return (
    <MotionPresence
      className={PRESENCE_CLASS_NAME}
      motionLayer={motionLayer}
      pointerEvents="none"
      {...toDataAttributes({ open: phase === 'open' })}
    >
      {underlay}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          presentation === 'dialog' ? rSwipeStyle : undefined,
        ]}
        pointerEvents="none"
      >
        <View className={className} style={style} {...props} />
      </Animated.View>
    </MotionPresence>
  );
}
