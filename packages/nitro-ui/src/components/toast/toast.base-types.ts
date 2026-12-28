/** Toast variant types */
export type ToastVariant = 'default' | 'accent' | 'success' | 'warning' | 'danger';

/** Toast placement types */
export type ToastPlacement = 'top' | 'bottom';

type StackValue = {
  /** [front, one step back] (opacity: [last visible, first hidden]) */
  value?: [number, number];
  /** @default { duration: 300 } (ms) */
  timingConfig?: { duration?: number };
};

/**
 * Toast root animation, like heroui-native's: `false`/`'disabled'`/`'disable-all'` turn every toast
 * animation off. The stack values set how a toast moves as it goes back in the stack. The stack
 * runs natively, so heroui-native's Reanimated `entering`/`exiting` builders don't apply here.
 */
export type ToastRootAnimation =
  | boolean
  | 'disabled'
  | 'disable-all'
  | {
      /** Fade past the visible stack. @default [1, 0] */
      opacity?: StackValue;
      /** Offset per step back, away from the screen edge. @default [0, 10] */
      translateY?: StackValue;
      /** Scale per step back. @default [1, 0.97] */
      scale?: StackValue;
    };

/** Config shared by `ToastProvider` `defaultProps`, `toast.show()` and `Toast` */
export interface ToastBaseConfig {
  /** @default 'default' */
  variant?: ToastVariant;
  /** @default 'top' */
  placement?: ToastPlacement;
  /** Swipe toward the screen edge to dismiss. @default true */
  isSwipeable?: boolean;
  animation?: ToastRootAnimation;
}
