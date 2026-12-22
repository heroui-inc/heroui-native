import type { ReactNode, Ref, RefObject } from 'react';
import type { ColorValue, TextInputProps, TextInputRef, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderViewProps } from '../../primitives';

export type InputOTPVariant = 'primary' | 'secondary';

/** One slot's state, from the current value and focus. */
export interface SlotData {
  index: number;
  /** The character in this slot, or null when empty. */
  char: string | null;
  /** The placeholder character to show while empty and not active, or null. */
  placeholderChar: string | null;
  /** The slot the next character goes into, while focused. */
  isActive: boolean;
  /** The caret shows in the active slot while it is empty. */
  isCaretVisible: boolean;
}

export interface InputOTPGroupRenderProps {
  slots: SlotData[];
  maxLength: number;
  value: string;
  isFocused: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
}

/**
 * Root animation, like heroui-native's: `'disable-all'` turns off the slot value and caret
 * animations; `false`/`'disabled'` and `true` leave them to the parts.
 */
export type InputOTPRootAnimation = boolean | 'disabled' | 'disable-all';

/** `false`/`'disabled'` shows values without the fade and drop in/out. */
export type InputOTPSlotValueAnimation = boolean | 'disabled';

/** `false`/`'disabled'` shows a steady caret instead of a blinking one. */
export type InputOTPSlotCaretAnimation =
  | boolean
  | 'disabled'
  | {
      /** [low, high]. @default [0, 1] */
      opacity?: { value?: [number, number]; duration?: number };
      /** [low, high] in points. @default [16, 18] */
      height?: { value?: [number, number]; duration?: number };
    };

export interface InputOTPRef {
  /** Sets the value as if typed: the pattern applies and a full value calls `onComplete`. */
  setValue: (value: string) => void;
  focus: () => void;
  blur: () => void;
  clear: () => void;
}

export interface InputOTPRootProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<InputOTPRef>;
  /** The number of characters. */
  maxLength: number;
  /** Called with the value once every slot is filled. */
  onComplete?: (value: string) => void;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** Slot variant. Defaults to `secondary` on a Surface and `primary` elsewhere. */
  variant?: InputOTPVariant;
  /** Characters that aren't allowed are rejected as they are typed. A string is a RegExp source. */
  pattern?: string | RegExp;
  /** The keyboard. @default 'numeric' */
  inputMode?: TextInputProps['inputMode'];
  /**
   * Turns pasted text into the value (anything over one character at once counts as a paste).
   * Defaults to the first run of exactly `maxLength` digits.
   */
  pasteTransformer?: (pasted: string) => string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** One placeholder character per slot, e.g. `'——————'`. */
  placeholder?: string;
  placeholderTextColor?: ColorValue;
  placeholderTextClassName?: string;
  children?: ReactNode;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Props for the hidden native input that takes the keyboard. */
  textInputProps?: Partial<TextInputProps>;
  animation?: InputOTPRootAnimation;
}

export interface InputOTPGroupProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode | ((props: InputOTPGroupRenderProps) => ReactNode);
  /** Replaces the group View. */
  render?: RenderProp<RenderViewProps>;
}

export interface InputOTPSlotBackgroundProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

export interface InputOTPSlotProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** The slot's position, from 0. */
  index: number;
  variant?: InputOTPVariant;
  /** The layer behind the slot content. Undefined uses `InputOTP.SlotBackground`; null removes it. */
  background?: ReactNode;
  /** Replaces the slot View. */
  render?: RenderProp<RenderViewProps>;
}

export interface InputOTPSlotPlaceholderProps extends Omit<TextProps, 'children'> {
  /** Replaces the slot's placeholder character. */
  children?: string;
}

export interface InputOTPSlotValueProps extends Omit<TextProps, 'children'> {
  /** Replaces the slot's character. */
  children?: string;
  animation?: InputOTPSlotValueAnimation;
}

export interface InputOTPSlotCaretProps extends ViewProps {
  ref?: Ref<ViewRef>;
  animation?: InputOTPSlotCaretAnimation;
  /** When false, the caret doesn't blink, so you can animate it yourself. @default true */
  isAnimatedStyleActive?: boolean;
}

export interface InputOTPSeparatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

export interface InputOTPContextValue extends InputOTPGroupRenderProps {
  variant: InputOTPVariant | undefined;
  placeholderTextColor: ColorValue | undefined;
  placeholderTextClassName: string | undefined;
  isAllAnimationsDisabled: boolean;
  focus: () => void;
  clear: () => void;
  inputRef: RefObject<TextInputRef | null>;
}

export interface InputOTPSlotContextValue {
  slot: SlotData | undefined;
  isActive: boolean;
  isCaretVisible: boolean;
  variant: InputOTPVariant;
}
