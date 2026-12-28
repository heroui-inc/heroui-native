import {
  Dimensions,
  Keyboard,
  Platform,
  type KeyboardEvent,
} from 'react-native';
import { signal, type ReadonlySignal } from '../../helpers/internal/store';
import KeyboardControllerPackage from '../../optional/keyboard-controller';

export interface PopupKeyboardFrame {
  /** Top edge of the keyboard on the screen; `undefined` while it is hidden */
  top: number | undefined;
  /** How long the keyboard takes to reach this frame, in milliseconds */
  duration: number;
}

/** A keyboard move without a duration of its own (Android) */
const DEFAULT_DURATION = 250;

const HIDDEN: PopupKeyboardFrame = {
  top: undefined,
  duration: DEFAULT_DURATION,
};

const frame = signal<PopupKeyboardFrame>(HIDDEN);

/** The keyboard's end frame, kept current while a popup root is mounted */
export const popupKeyboardFrame: ReadonlySignal<PopupKeyboardFrame> = frame;

function setFrame(top: number | undefined, duration: number | undefined) {
  const current = frame.get();
  const nextDuration = duration && duration > 0 ? duration : DEFAULT_DURATION;
  if (current.top !== top || current.duration !== nextDuration) {
    frame.set({ top, duration: nextDuration });
  }
}

function handleShow(event: KeyboardEvent) {
  const { screenY, height } = event.endCoordinates;
  setFrame(height > 0 ? screenY : undefined, event.duration);
}

function handleHide(event?: KeyboardEvent) {
  setFrame(undefined, event?.duration);
}

let retainCount = 0;
let release: (() => void) | null = null;

function subscribe() {
  const subscriptions: { remove: () => void }[] = [];

  if (Platform.OS === 'ios') {
    // `Will` events carry the end frame before the keyboard moves
    subscriptions.push(
      Keyboard.addListener('keyboardWillShow', handleShow),
      Keyboard.addListener('keyboardWillChangeFrame', handleShow),
      Keyboard.addListener('keyboardWillHide', handleHide)
    );
  } else {
    subscriptions.push(
      Keyboard.addListener('keyboardDidShow', handleShow),
      Keyboard.addListener('keyboardDidHide', handleHide)
    );

    /**
     * React Native has no `Will` events on Android, so the popup would move
     * after the keyboard. `react-native-keyboard-controller` has them: when
     * the app installed it, the popup starts with the keyboard. Its event
     * has the height only; React Native's `Did` event then confirms the
     * frame.
     */
    const keyboardEvents = KeyboardControllerPackage?.KeyboardEvents;
    if (keyboardEvents?.addListener) {
      subscriptions.push(
        keyboardEvents.addListener(
          'keyboardWillShow',
          (event: { height: number; duration: number }) => {
            if (event.height > 0) {
              setFrame(
                Dimensions.get('window').height - event.height,
                event.duration
              );
            }
          }
        ),
        keyboardEvents.addListener(
          'keyboardWillHide',
          (event: { duration: number }) => setFrame(undefined, event.duration)
        )
      );
    }
  }

  // A keyboard that is already up when the first popup mounts
  const metrics = Keyboard.metrics?.();
  if (metrics && metrics.height > 0) {
    setFrame(metrics.screenY, undefined);
  }

  return () => {
    subscriptions.forEach((subscription) => subscription.remove());
    frame.set(HIDDEN);
  };
}

/**
 * Listens to the keyboard while at least one popup root is mounted. The
 * returned function releases it.
 */
export function retainPopupKeyboard(): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  retainCount += 1;
  if (retainCount === 1) {
    release = subscribe();
  }

  let isReleased = false;
  return () => {
    if (isReleased) return;
    isReleased = true;
    retainCount -= 1;
    if (retainCount === 0) {
      release?.();
      release = null;
    }
  };
}
