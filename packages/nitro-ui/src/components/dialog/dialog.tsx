import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  Keyboard,
  PanGestureRecognizer,
  View,
  useRootContext,
  type ViewRef,
} from 'nitro-ui-renderer';
import { Portal, usePortalBackHandler } from 'heroui-nitro-teleport';
import { useUniwind } from 'uniwind';
import { HeroText } from '../../helpers/internal/components';
import { usePress } from '../../primitives';
import { CloseButton } from '../close-button';
import {
  CONTENT_HIDDEN_SCALE,
  DISMISS_PROGRESS_THRESHOLD,
  DISPLAY_NAME,
  ENTER_DURATION,
  EXIT_DURATION,
  OVERLAY_SHADOW,
} from './dialog.constants';
import { dialogClassNames } from './dialog.styles';
import type {
  DialogCloseProps,
  DialogContentProps,
  DialogContextValue,
  DialogDescriptionProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogProgress,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerChild,
  DialogTriggerProps,
} from './dialog.types';

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('Dialog.Trigger, Portal, Overlay, Content, Close, Title and Description must be inside Dialog');
  }
  return context;
}

function createProgress(): DialogProgress {
  let value = 0;
  const listeners = new Set<(value: number) => void>();
  return {
    get: () => value,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener(next));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

// --------------------------------------------------

function DialogRoot({ children, isOpen: controlledIsOpen, isDefaultOpen = false, onOpenChange }: DialogRootProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(isDefaultOpen);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : uncontrolledIsOpen;
  const latestOnOpenChange = useRef(onOpenChange);
  latestOnOpenChange.current = onOpenChange;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledIsOpen(next);
      latestOnOpenChange.current?.(next);
    },
    [isControlled]
  );
  const [progress] = useState(createProgress);
  // Present from opening until the content has animated out.
  const [isPresent, setPresent] = useState(isOpen);
  if (isOpen && !isPresent) setPresent(true);
  // A dialog reopened while it was animating out stays: the old exit no longer applies.
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const onExitComplete = useCallback(() => {
    if (!isOpenRef.current) setPresent(false);
  }, []);
  const value = useMemo(
    () => ({ isOpen, isPresent, onOpenChange: setOpen, onExitComplete, progress }),
    [isOpen, isPresent, setOpen, onExitComplete, progress]
  );
  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>;
}

// --------------------------------------------------

function DialogTrigger({ asChild = false, children, ...rest }: DialogTriggerProps) {
  const { onOpenChange } = useDialog();
  const open = useCallback(() => onOpenChange(true), [onOpenChange]);
  const gestureRecognizers = usePress({ onPress: open, scale: false });
  if (asChild && isValidElement(children)) {
    const child = children as DialogTriggerChild;
    return cloneElement(child, {
      onPress: () => {
        child.props.onPress?.();
        open();
      },
    });
  }
  return (
    <View gestureRecognizers={gestureRecognizers} {...rest}>
      {children}
    </View>
  );
}

// --------------------------------------------------

/**
 * Renders the dialog in a portal host, by default the `root` one: the full-window layer above the
 * navigation, presented bottom sheets and native modals. It stays until the content's exit
 * animation has finished. Android Back closes the dialog.
 */
function DialogPortal({ children, className, style, layout, hostName = 'root' }: DialogPortalProps) {
  const { isPresent } = useDialog();
  if (!isPresent) return null;
  return (
    <Portal hostName={hostName} className={dialogClassNames.portal({ className })} style={style} layout={layout}>
      <DialogBackHandler />
      {children}
    </Portal>
  );
}

function DialogBackHandler() {
  const { onOpenChange } = useDialog();
  usePortalBackHandler(() => {
    onOpenChange(false);
    return true;
  });
  return null;
}

// --------------------------------------------------

function DialogOverlay({ className, variant, closeOnPress = true, ...rest }: DialogOverlayProps) {
  const { isOpen, onOpenChange, progress } = useDialog();
  const ref = useRef<ViewRef>(null);

  useLayoutEffect(() => {
    const view = ref.current;
    if (!view) return;
    view.opacity = 0;
    view.animate(ENTER_DURATION, AnimationCurve.EaseOut, () => (view.opacity = 1)).startAnimation();
  }, []);
  useLayoutEffect(() => {
    const view = ref.current;
    if (isOpen || !view) return;
    view.animate(EXIT_DURATION, AnimationCurve.EaseIn, () => (view.opacity = 0)).startAnimation();
  }, [isOpen]);
  // Fades as the content is dragged away, and back when it is released.
  useEffect(
    () =>
      progress.subscribe((value) => {
        const view = ref.current;
        if (view) view.opacity = value <= 1 ? value : Math.max(0, 2 - value);
      }),
    [progress]
  );

  const gestureRecognizers = usePress({ onPress: () => onOpenChange(false), scale: false });
  return (
    <View
      ref={ref}
      className={dialogClassNames.overlay({ variant, className })}
      gestureRecognizers={closeOnPress ? gestureRecognizers : undefined}
      {...rest}
    />
  );
}

// --------------------------------------------------

function DialogContent({ className, style, children, isSwipeable = true, ...rest }: DialogContentProps) {
  const { isOpen, onOpenChange, onExitComplete, progress } = useDialog();
  const controller = useRootContext();
  const ref = useRef<ViewRef>(null);
  const isSwipedAway = useRef(false);
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');

  useLayoutEffect(() => {
    const view = ref.current;
    if (!view) return;
    view.opacity = 0;
    view.setScale(CONTENT_HIDDEN_SCALE, CONTENT_HIDDEN_SCALE, 1);
    view
      .animate(ENTER_DURATION, AnimationCurve.EaseOut, () => {
        view.opacity = 1;
        view.setScale(1, 1, 1);
      })
      .startAnimation();
    progress.set(1);
  }, [progress]);
  useLayoutEffect(() => {
    const view = ref.current;
    if (isOpen || !view || isSwipedAway.current) return;
    const exit = view.animate(EXIT_DURATION, AnimationCurve.EaseIn, () => {
      view.opacity = 0;
      view.setScale(CONTENT_HIDDEN_SCALE, CONTENT_HIDDEN_SCALE, 1);
    });
    exit.addCompletion(onExitComplete);
    exit.startAnimation();
  }, [isOpen, onExitComplete]);

  // heroui-native's swipe to dismiss: dragging down moves and shrinks the content and fades the
  // backdrop; past the threshold it leaves and the dialog closes, otherwise it springs back.
  const pan = useMemo(() => {
    if (!isSwipeable) return undefined;
    const gesture = new PanGestureRecognizer();
    let top = 0;
    gesture.onPan = (recognizer) => {
      const view = ref.current;
      if (!view) return;
      const screenHeight = controller.view.getFrame().height;
      switch (recognizer.state) {
        case GestureRecognizerState.Began:
          top = view.getFrameInWindow().y;
          break;
        case GestureRecognizerState.Changed: {
          // In the window's coordinates: the content itself moves with the drag.
          const drag = recognizer.translation(controller.view).y;
          const room = Math.max(screenHeight - top, 1);
          if (drag >= 0) {
            const value = Math.min(1 + drag / room, 2);
            const scale = 1 - 0.05 * (value - 1);
            view.setTranslation(0, drag, 0);
            view.setScale(scale, scale, 1);
            progress.set(value);
          } else {
            view.setTranslation(0, Math.max(-50, (-50 * -drag) / screenHeight), 0);
            view.setScale(1, 1, 1);
            progress.set(Math.max(1 + drag / Math.max(top, 1), 0));
          }
          break;
        }
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed: {
          if (progress.get() > DISMISS_PROGRESS_THRESHOLD) {
            isSwipedAway.current = true;
            void Keyboard.dismiss();
            const room = screenHeight - top;
            const away = view.animate(0.25, AnimationCurve.EaseIn, () => {
              view.setTranslation(0, room, 0);
              view.setScale(0.9, 0.9, 1);
              view.opacity = 0;
            });
            away.addCompletion(onExitComplete);
            away.startAnimation();
            onOpenChange(false);
          } else {
            view
              .animateSpring(0.35, 0.85, () => {
                view.setTranslation(0, 0, 0);
                view.setScale(1, 1, 1);
              })
              .startAnimation();
            progress.set(1);
          }
          break;
        }
        default:
          break;
      }
    };
    return gesture;
  }, [isSwipeable, controller, progress, onOpenChange, onExitComplete]);
  useEffect(() => () => pan?.dispose(), [pan]);

  return (
    <View
      ref={ref}
      className={dialogClassNames.content({ className })}
      style={{ cornerCurve: 'continuous', boxShadow: isDark ? undefined : OVERLAY_SHADOW, ...style }}
      gestureRecognizers={pan ? [pan] : undefined}
      {...rest}
    >
      {children}
    </View>
  );
}

// --------------------------------------------------

function DialogClose({ onPress, ...rest }: DialogCloseProps) {
  const { onOpenChange } = useDialog();
  return (
    <CloseButton
      onPress={() => {
        onOpenChange(false);
        onPress?.();
      }}
      {...rest}
    />
  );
}

// --------------------------------------------------

function DialogTitle({ className, ...rest }: DialogTitleProps) {
  return <HeroText className={dialogClassNames.label({ className })} {...rest} />;
}

function DialogDescription({ className, ...rest }: DialogDescriptionProps) {
  return <HeroText className={dialogClassNames.description({ className })} {...rest} />;
}

// --------------------------------------------------

DialogRoot.displayName = DISPLAY_NAME.ROOT;
DialogTrigger.displayName = DISPLAY_NAME.TRIGGER;
DialogPortal.displayName = DISPLAY_NAME.PORTAL;
DialogOverlay.displayName = DISPLAY_NAME.OVERLAY;
DialogContent.displayName = DISPLAY_NAME.CONTENT;
DialogClose.displayName = DISPLAY_NAME.CLOSE;
DialogTitle.displayName = DISPLAY_NAME.TITLE;
DialogDescription.displayName = DISPLAY_NAME.DESCRIPTION;

/**
 * Compound Dialog component, heroui-native's Dialog on a native full-window overlay.
 *
 * @component Dialog - Open state (`isOpen` / `isDefaultOpen` / `onOpenChange`).
 * @component Dialog.Trigger - Opens the dialog; `asChild` uses its child (e.g. a Button).
 * @component Dialog.Portal - The full-window layer above the app, sheets and native modals.
 * @component Dialog.Overlay - The backdrop; closes the dialog when pressed.
 * @component Dialog.Content - The panel; swipe it down to dismiss.
 * @component Dialog.Close - A CloseButton that closes the dialog.
 * @component Dialog.Title - The dialog's title.
 * @component Dialog.Description - The dialog's description.
 */
const Dialog = Object.assign(DialogRoot, {
  Trigger: DialogTrigger,
  Portal: DialogPortal,
  Overlay: DialogOverlay,
  Content: DialogContent,
  Close: DialogClose,
  Title: DialogTitle,
  Description: DialogDescription,
});

export default Dialog;
export { useDialog };
