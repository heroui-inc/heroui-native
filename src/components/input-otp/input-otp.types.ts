import type { TextProps, ViewProps } from 'react-native';
import type { ThemeColor } from '../../helpers/external/hooks';
import type {
  Motion,
  MotionDisableAllAnimation,
  MotionLoopAnimation,
  MotionPresence,
} from '../../helpers/internal/motion';
import type { TextRef, ViewRef } from '../../helpers/internal/types';
import type * as InputOTPPrimitivesTypes from '../../primitives/input-otp/input-otp.types';

/**
 * Render function props for InputOTP.Group children
 */
export interface InputOTPGroupRenderProps {
  /** Array of slot data for each position */
  slots: InputOTPPrimitivesTypes.SlotData[];
  /** Maximum length of the OTP */
  maxLength: number;
  /** Current OTP value */
  value: string;
  /** Whether the input is currently focused */
  isFocused: boolean;
  /** Whether the input is disabled */
  isDisabled: boolean;
  /** Whether the input is in an invalid state */
  isInvalid: boolean;
}

/**
 * Props for the InputOTP.Root component
 * Extends the primitive RootProps
 */
export interface InputOTPRootProps extends InputOTPPrimitivesTypes.RootProps {
  /**
   * Classes for the root. Each state is a data attribute: `data-focused`,
   * `data-disabled`, `data-invalid`, `data-complete` (every slot filled).
   *
   * @example
   * <InputOTP className="data-[complete=true]:opacity-80" />
   */
  className?: string;
  /**
   * Animation configuration for InputOTP
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Ref type for InputOTP.Root component
 */
export type InputOTPRef = InputOTPPrimitivesTypes.RootRef;

/**
 * Props for the InputOTP.Group component
 * Extends the primitive GroupProps
 */
export interface InputOTPGroupProps
  extends Omit<InputOTPPrimitivesTypes.GroupProps, 'children'> {
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Children elements to be rendered inside the group, or a render function
   * that receives slot data and other context values
   */
  children?:
    | React.ReactNode
    | ((props: InputOTPGroupRenderProps) => React.ReactNode);
}

/**
 * Ref type for InputOTP.Group component
 */
export type InputOTPGroupRef = InputOTPPrimitivesTypes.GroupRef;

/**
 * Props for the InputOTP.SlotBackground sub-component.
 * Generic absolute-fill container behind the slot content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type InputOTPSlotBackgroundProps = ViewProps & {
  /**
   * Classes for the background. It carries the slot's `data-active`,
   * `data-filled`, `data-invalid`, `data-disabled`.
   */
  className?: string;
  /**
   * Theme color token forwarded to the theme content as the opaque fallback
   * on platforms without native blur (Android / web)
   * @default 'field'
   */
  fallbackColor?: ThemeColor;
};

/**
 * Props for the InputOTP.Slot component
 * Extends the primitive SlotProps
 */
export interface InputOTPSlotProps extends InputOTPPrimitivesTypes.SlotProps {
  /**
   * Variant style for the slot
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';
  /**
   * Classes for the slot. Each state is a data attribute: `data-active`
   * (where the next character goes), `data-filled`, `data-invalid`,
   * `data-disabled`; the slot's background, placeholder, value and caret
   * carry them too.
   *
   * @example
   * <InputOTP.Slot index={0} className="data-[filled=true]:border-accent" />
   */
  className?: string;
  /**
   * Background layer rendered behind the slot content.
   * - `undefined` (default): renders `InputOTP.SlotBackground`, whose
   *   content is decided by the active library theme; the fallback color
   *   follows the variant (primary → field token, secondary → default token)
   * - custom node: replaces the default layer entirely (wrap content in
   *   `InputOTP.SlotBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Ref type for InputOTP.Slot component
 */
export type InputOTPSlotRef = InputOTPPrimitivesTypes.SlotRef;

/**
 * Context value for InputOTP.Slot component
 */
export interface InputOTPSlotContextValue {
  /** Slot data for the current slot */
  slot: InputOTPPrimitivesTypes.SlotData | undefined;
  /** Whether this slot is currently active (where cursor is) */
  isActive: boolean;
  /** Whether to show fake caret (when active but empty) */
  isCaretVisible: boolean;
  /** Variant style for the slot */
  variant?: 'primary' | 'secondary';
}

/**
 * Props for the InputOTP.SlotPlaceholder component
 */
export interface InputOTPSlotPlaceholderProps extends TextProps {
  /**
   * Text content to display (optional, defaults to slot.placeholderChar)
   */
  children?: string;
  /**
   * Classes for the placeholder. It carries the slot's `data-active`,
   * `data-filled`, `data-invalid`, `data-disabled`.
   */
  className?: string;
}

/**
 * Ref type for InputOTP.SlotPlaceholder component
 */
export type InputOTPSlotPlaceholderRef = TextRef;

/**
 * Motion of a slot's character as it is typed and deleted.
 * - `undefined`: default motion: it flips in (`FlipInXDown`) and out
 *   (`FlipOutXDown`) over 250 ms, with a short fade
 * - `false`: it appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the default flips, or your own `entering` / `exiting`
 *   presets, which keep their own timing
 *
 * @example
 * <InputOTP.SlotValue animation={{ entering: ZoomIn, exiting: ZoomOut }} />
 */
export type InputOTPSlotValueAnimation =
  | false
  | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>);

/**
 * Props for the InputOTP.SlotValue component
 */
export interface InputOTPSlotValueProps extends TextProps {
  /**
   * Text content to display (optional, defaults to slot.char)
   */
  children?: string;
  /**
   * Classes for the character. It carries the slot's `data-active`,
   * `data-filled`, `data-invalid`, `data-disabled`.
   *
   * @example
   * <InputOTP.SlotValue className="data-[invalid=true]:text-danger" />
   */
  className?: string;
  /** How the character flips in and out, see {@link InputOTPSlotValueAnimation} */
  animation?: InputOTPSlotValueAnimation;
}

/**
 * Ref type for InputOTP.SlotValue component
 */
export type InputOTPSlotValueRef = TextRef;

/**
 * Motion of the caret: it fades out and shrinks a little, then back, for
 * as long as it shows.
 * - `undefined`: default motion: 500 ms each way
 * - `false`: a steady caret
 * - object: `{ duration, easing }` for one way
 *
 * @default { duration: 500 }
 *
 * @example
 * <InputOTP.SlotCaret animation={{ duration: 700 }} />
 */
export type InputOTPSlotCaretAnimation = MotionLoopAnimation;

/**
 * Props for the InputOTP.SlotCaret component
 */
export interface InputOTPSlotCaretProps extends ViewProps {
  /**
   * Classes for the caret. The blink runs on a view around it, so
   * `opacity-*` and transform classes work here. It carries the slot's
   * `data-active`, `data-filled`, `data-invalid`, `data-disabled`.
   */
  className?: string;
  /** How the caret blinks, see {@link InputOTPSlotCaretAnimation} */
  animation?: InputOTPSlotCaretAnimation;
}

/**
 * Ref type for InputOTP.SlotCaret component
 */
export type InputOTPSlotCaretRef = ViewRef;

/**
 * Props for the InputOTP.Separator component
 * Extends the primitive SeparatorProps
 */
export interface InputOTPSeparatorProps
  extends InputOTPPrimitivesTypes.SeparatorProps {
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Ref type for InputOTP.Separator component
 */
export type InputOTPSeparatorRef = InputOTPPrimitivesTypes.SeparatorRef;
