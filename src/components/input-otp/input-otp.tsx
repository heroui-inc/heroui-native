import {
  createContext as createReactContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { HeroText, ThemeBackground } from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  useMotionLoop,
  useMotionPresence,
  useMotionRootDisabled,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext, toDataAttributes } from '../../helpers/internal/utils';
import * as InputOTPPrimitives from '../../primitives/input-otp';
import {
  CARET_KEYFRAMES,
  CARET_LOOP,
  DISPLAY_NAME,
  SLOT_VALUE_FADE_IN,
  SLOT_VALUE_FADE_OUT,
  SLOT_VALUE_PRESENCE,
} from './input-otp.constants';
import { inputOTPClassNames, inputOTPStyleSheet } from './input-otp.styles';
import type {
  InputOTPGroupProps,
  InputOTPGroupRef,
  InputOTPGroupRenderProps,
  InputOTPRef,
  InputOTPRootProps,
  InputOTPSeparatorProps,
  InputOTPSeparatorRef,
  InputOTPSlotBackgroundProps,
  InputOTPSlotCaretProps,
  InputOTPSlotCaretRef,
  InputOTPSlotContextValue,
  InputOTPSlotPlaceholderProps,
  InputOTPSlotPlaceholderRef,
  InputOTPSlotProps,
  InputOTPSlotRef,
  InputOTPSlotValueProps,
  InputOTPSlotValueRef,
} from './input-otp.types';

const AnimatedText = Animated.createAnimatedComponent(HeroText);

const [InputOTPSlotProvider, useInputOTPSlot] =
  createContext<InputOTPSlotContextValue>({
    name: 'InputOTPSlotContext',
  });

/**
 * The slot's state as data attributes, shared with its background,
 * placeholder, value and caret
 */
const InputOTPSlotDataContext = createReactContext(
  toDataAttributes({
    active: false,
    filled: false,
    invalid: false,
    disabled: false,
  })
);

const useInputOTP = InputOTPPrimitives.useInputOTPContext;

const REGEXP_ONLY_CHARS = InputOTPPrimitives.REGEXP_ONLY_CHARS;
const REGEXP_ONLY_DIGITS = InputOTPPrimitives.REGEXP_ONLY_DIGITS;
const REGEXP_ONLY_DIGITS_AND_CHARS =
  InputOTPPrimitives.REGEXP_ONLY_DIGITS_AND_CHARS;

// --------------------------------------------------

const InputOTPRoot = forwardRef<InputOTPRef, InputOTPRootProps>(
  (props, ref) => {
    const { className, animation, ...restProps } = props;

    const rootClassName = inputOTPClassNames.root({ className });

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const animationSettingsContextValue = useMemo(
      () => ({
        isAllAnimationsDisabled,
      }),
      [isAllAnimationsDisabled]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <InputOTPPrimitives.Root
          ref={ref}
          className={rootClassName}
          {...restProps}
        />
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const InputOTPGroup = forwardRef<InputOTPGroupRef, InputOTPGroupProps>(
  (props, ref) => {
    const { className, children, ...restProps } = props;

    const { slots, maxLength, value, isFocused, isDisabled, isInvalid } =
      useInputOTP();

    const groupClassName = inputOTPClassNames.group({ className });

    const renderProps: InputOTPGroupRenderProps = {
      slots,
      maxLength,
      value,
      isFocused,
      isDisabled,
      isInvalid,
    };

    const content =
      typeof children === 'function' ? children(renderProps) : children;

    return (
      <InputOTPPrimitives.Group
        ref={ref}
        className={groupClassName}
        {...restProps}
      >
        {content}
      </InputOTPPrimitives.Group>
    );
  }
);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the slot
 * content. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
const InputOTPSlotBackground = forwardRef<ViewRef, InputOTPSlotBackgroundProps>(
  ({ className, fallbackColor = 'field', ...props }, ref) => {
    const dataAttributes = useContext(InputOTPSlotDataContext);
    const slotBackgroundClassName = inputOTPClassNames.slotBackground({
      className,
    });

    return (
      <ThemeBackground
        ref={ref}
        className={slotBackgroundClassName}
        fallbackColor={fallbackColor}
        {...props}
        {...dataAttributes}
      />
    );
  }
);

// --------------------------------------------------

const InputOTPSlot = forwardRef<InputOTPSlotRef, InputOTPSlotProps>(
  (props, ref) => {
    const {
      className,
      style,
      index,
      variant,
      background,
      children,
      ...restProps
    } = props;

    const {
      slots,
      isDisabled,
      isInvalid,
      variant: groupVariant,
    } = useInputOTP();

    const slot = slots[index];
    const isActive = slot?.isActive ?? false;
    const isCaretVisible = slot?.isCaretVisible ?? false;
    const isFilled = slot?.char != null;

    const finalVariant = variant ?? groupVariant ?? 'primary';

    const slotClassName = inputOTPClassNames.slot({
      variant: finalVariant,
      className,
    });

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          active: isActive,
          filled: isFilled,
          invalid: isInvalid,
          disabled: isDisabled,
        }),
      [isActive, isFilled, isInvalid, isDisabled]
    );

    const slotContextValue = useMemo<InputOTPSlotContextValue>(
      () => ({
        slot,
        isActive,
        isCaretVisible,
        variant: finalVariant,
      }),
      [slot, isActive, isCaretVisible, finalVariant]
    );

    /**
     * Background layer rendered behind the slot content. `undefined` falls
     * back to the theme-aware default — the fallback color follows the
     * variant (primary → field token, secondary → default token); `null`
     * removes it.
     */
    const backgroundElement =
      background === undefined ? (
        <InputOTPSlotBackground
          fallbackColor={finalVariant === 'secondary' ? 'default' : 'field'}
        />
      ) : (
        background
      );

    return (
      <InputOTPSlotProvider value={slotContextValue}>
        <InputOTPSlotDataContext.Provider value={dataAttributes}>
          <InputOTPPrimitives.Slot
            ref={ref}
            index={index}
            className={slotClassName}
            style={[inputOTPStyleSheet.slotRoot, style]}
            {...restProps}
            {...dataAttributes}
          >
            {backgroundElement}
            {children !== undefined ? (
              children
            ) : (
              <>
                <InputOTPSlotPlaceholder />
                <InputOTPSlotValue />
                <InputOTPSlotCaret />
              </>
            )}
          </InputOTPPrimitives.Slot>
        </InputOTPSlotDataContext.Provider>
      </InputOTPSlotProvider>
    );
  }
);

// --------------------------------------------------

/**
 * Component that displays the placeholder character for an InputOTP slot
 * Used when the slot is empty and should show a placeholder
 */
const InputOTPSlotPlaceholder = forwardRef<
  InputOTPSlotPlaceholderRef,
  InputOTPSlotPlaceholderProps
>((props, ref) => {
  const { className, style, children, ...restProps } = props;

  const { slot, isActive } = useInputOTPSlot();
  const dataAttributes = useContext(InputOTPSlotDataContext);
  const { placeholderTextColor, placeholderTextClassName } = useInputOTP();

  const displayChar = children ?? slot?.placeholderChar ?? '';

  if (slot?.char || isActive || !displayChar) {
    return null;
  }

  const slotPlaceholderTextStyle = placeholderTextColor
    ? { color: placeholderTextColor }
    : undefined;

  const slotPlaceholderTextClassName = placeholderTextClassName
    ? placeholderTextClassName
    : undefined;

  const slotPlaceholderClassName = inputOTPClassNames.slotPlaceholder({
    className: [slotPlaceholderTextClassName, className],
  });

  return (
    <HeroText
      ref={ref}
      className={slotPlaceholderClassName}
      style={[slotPlaceholderTextStyle, style]}
      {...restProps}
      {...dataAttributes}
    >
      {displayChar}
    </HeroText>
  );
});

// --------------------------------------------------

/**
 * Component that displays the actual character value for an InputOTP slot
 * Used when the slot has a value and should display it with animations
 */
const InputOTPSlotValue = forwardRef<
  InputOTPSlotValueRef,
  InputOTPSlotValueProps
>((props, ref) => {
  const { className, children, animation, ...restProps } = props;

  const { slot } = useInputOTPSlot();
  const dataAttributes = useContext(InputOTPSlotDataContext);

  const displayChar = children ?? slot?.char ?? '';

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { entering, exiting } = useMotionPresence({
    animation,
    defaults: SLOT_VALUE_PRESENCE,
    isAllAnimationsDisabled,
  });

  // The fade around the flip follows it on and off
  const isFadeOff = isAllAnimationsDisabled || animation === false;

  const slotValueClassName = inputOTPClassNames.slotValue({
    className,
  });

  if (!displayChar) {
    return null;
  }

  return (
    <Animated.View
      entering={isFadeOff ? undefined : SLOT_VALUE_FADE_IN}
      exiting={isFadeOff ? undefined : SLOT_VALUE_FADE_OUT}
    >
      <AnimatedText
        ref={ref}
        entering={entering}
        exiting={exiting}
        className={slotValueClassName}
        maxFontSizeMultiplier={1.6}
        {...restProps}
        {...dataAttributes}
      >
        {displayChar}
      </AnimatedText>
    </Animated.View>
  );
});

// --------------------------------------------------

const InputOTPSlotCaret = forwardRef<
  InputOTPSlotCaretRef,
  InputOTPSlotCaretProps
>((props, ref) => {
  const {
    className,
    animation,
    pointerEvents = 'none',
    style,
    ...restProps
  } = props;
  const { isCaretVisible } = useInputOTPSlot();
  const dataAttributes = useContext(InputOTPSlotDataContext);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  /**
   * The blink runs on a view around the caret that fills the slot, so it
   * scales around the slot's center and classes on the caret keep their
   * opacity and transform.
   */
  const blinkStyle = useMotionLoop({
    animation,
    keyframes: CARET_KEYFRAMES,
    defaults: CARET_LOOP,
    isAllAnimationsDisabled,
  });

  const slotCaretClassName = inputOTPClassNames.slotCaret({ className });

  if (!isCaretVisible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[inputOTPStyleSheet.caretTrack, blinkStyle]}
    >
      <View
        ref={ref}
        className={slotCaretClassName}
        style={style}
        pointerEvents={pointerEvents}
        {...restProps}
        {...dataAttributes}
      />
    </Animated.View>
  );
});

// --------------------------------------------------

const InputOTPSeparator = forwardRef<
  InputOTPSeparatorRef,
  InputOTPSeparatorProps
>((props, ref) => {
  const { className, ...restProps } = props;

  const separatorClassName = inputOTPClassNames.separator({ className });

  return (
    <InputOTPPrimitives.Separator
      ref={ref}
      className={separatorClassName}
      {...restProps}
    />
  );
});

// --------------------------------------------------

// Display names
InputOTPRoot.displayName = DISPLAY_NAME.ROOT;
InputOTPGroup.displayName = DISPLAY_NAME.GROUP;
InputOTPSlot.displayName = DISPLAY_NAME.SLOT;
InputOTPSlotBackground.displayName = DISPLAY_NAME.SLOT_BACKGROUND;
InputOTPSlotPlaceholder.displayName = DISPLAY_NAME.SLOT_PLACEHOLDER;
InputOTPSlotValue.displayName = DISPLAY_NAME.SLOT_VALUE;
InputOTPSlotCaret.displayName = DISPLAY_NAME.SLOT_CARET;
InputOTPSeparator.displayName = DISPLAY_NAME.SEPARATOR;

/**
 * Compound InputOTP component with sub-components
 *
 * @component InputOTP - Main container for OTP input. Manages the input state,
 * handles text changes, and provides context to child components. Carries
 * `data-focused`, `data-disabled`, `data-invalid` and `data-complete`.
 *
 * @component InputOTP.Group - Container for grouping multiple slots together.
 * Use this to visually group related slots (e.g., groups of 3 digits).
 *
 * @component InputOTP.Slot - Individual slot that displays a single character
 * or placeholder. Each slot must have a unique index matching its position
 * in the OTP sequence. Carries `data-active`, `data-filled`,
 * `data-invalid` and `data-disabled`; its background, placeholder, value
 * and caret carry them too.
 *
 * @component InputOTP.SlotBackground - Absolute-fill background container
 * behind the slot content. With no children, the active library theme decides
 * the content (glass theme renders a blur layer). Accepts children to host
 * custom content such as gradients with the container's positioning and
 * clipping applied. Replaceable via the `background` prop on InputOTP.Slot.
 *
 * @component InputOTP.SlotPlaceholder - Text component that displays the
 * placeholder character for a slot when it's empty. Used by default in Slot
 * if no children provided.
 *
 * @component InputOTP.SlotValue - Text component that displays the actual
 * character value for a slot with animations. Used by default in Slot
 * if no children provided.
 *
 * @component InputOTP.SlotCaret - Animated caret indicator that shows the
 * current input position. Place this inside a Slot to show where the user
 * is currently typing.
 *
 * @component InputOTP.Separator - Visual separator between groups of slots.
 * Use this to visually separate different groups of OTP digits.
 *
 * Props flow from InputOTP to sub-components via context (value, isDisabled,
 * isInvalid, slots). The component handles focus management, text input,
 * and validation automatically.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/input-otp
 */
const InputOTP = Object.assign(InputOTPRoot, {
  /** @optional Container for grouping multiple slots together */
  Group: InputOTPGroup,
  /** @optional Individual slot that displays a single character or placeholder */
  Slot: InputOTPSlot,
  /** @optional Theme-aware background container behind the slot content */
  SlotBackground: InputOTPSlotBackground,
  /** @optional Text component that displays the placeholder character for a slot */
  SlotPlaceholder: InputOTPSlotPlaceholder,
  /** @optional Text component that displays the actual character value for a slot */
  SlotValue: InputOTPSlotValue,
  /** @optional Animated caret indicator for the current input position */
  SlotCaret: InputOTPSlotCaret,
  /** @optional Visual separator between groups of slots */
  Separator: InputOTPSeparator,
});

export default InputOTP;
export {
  REGEXP_ONLY_CHARS,
  REGEXP_ONLY_DIGITS,
  REGEXP_ONLY_DIGITS_AND_CHARS,
  useInputOTP,
  useInputOTPSlot,
};
