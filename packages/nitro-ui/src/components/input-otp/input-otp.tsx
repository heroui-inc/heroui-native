import {
  createContext,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TextInput, View, type TextInputEdit, type TextInputRef, type ViewRef } from 'nitro-ui-renderer';
import { Platform } from 'nitro-ui-core';
import { cn } from '../../helpers/external/utils';
import { HeroText } from '../../helpers/internal/components';
import { Render } from '../../primitives';
import { useIsOnSurface } from '../surface';
import { useInputOTPCaretBlink, useInputOTPValuePresence } from './input-otp.animation';
import { CARET_HEIGHT, DISPLAY_NAME } from './input-otp.constants';
import { inputOTPClassNames } from './input-otp.styles';
import type {
  InputOTPContextValue,
  InputOTPGroupProps,
  InputOTPRootProps,
  InputOTPSeparatorProps,
  InputOTPSlotBackgroundProps,
  InputOTPSlotCaretProps,
  InputOTPSlotContextValue,
  InputOTPSlotPlaceholderProps,
  InputOTPSlotProps,
  InputOTPSlotValueProps,
  SlotData,
} from './input-otp.types';
import {
  REGEXP_ONLY_CHARS,
  REGEXP_ONLY_DIGITS,
  REGEXP_ONLY_DIGITS_AND_CHARS,
  defaultPasteTransformer,
} from './input-otp.utils';
import { useThemeShadow } from '../../helpers/internal/hooks';

const InputOTPContext = createContext<InputOTPContextValue | null>(null);
const InputOTPSlotContext = createContext<InputOTPSlotContextValue | null>(null);

/** The InputOTP state (value, slots, focus) for custom parts. */
function useInputOTP(): InputOTPContextValue {
  const context = useContext(InputOTPContext);
  if (!context) throw new Error('InputOTP compound components cannot be rendered outside the InputOTP component');
  return context;
}

/** The surrounding slot's state, inside an `InputOTP.Slot`. */
function useInputOTPSlot(): InputOTPSlotContextValue {
  const context = useContext(InputOTPSlotContext);
  if (!context) throw new Error('InputOTP slot parts must be rendered inside InputOTP.Slot');
  return context;
}

/** Fills the root, over the slots, so a tap anywhere focuses it. */
const HIDDEN_INPUT_LAYOUT = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, height: undefined } as const;

// --------------------------------------------------

/**
 * heroui-native's InputOTP on NitroUI. A hidden native input over the slots takes the keyboard,
 * paste and SMS code autofill. Its edits are decided synchronously in `onBeforeTextChange` (the
 * pattern, the length and paste extraction), so a rejected character never shows.
 */
function InputOTPRoot({
  ref,
  maxLength,
  onComplete,
  isDisabled = false,
  isInvalid = false,
  variant,
  pattern,
  inputMode = 'numeric',
  pasteTransformer,
  value: valueProp,
  defaultValue,
  onChange,
  placeholder,
  placeholderTextColor,
  placeholderTextClassName,
  children,
  onFocus,
  onBlur,
  textInputProps,
  animation,
  className,
  ...rest
}: InputOTPRootProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '');
  const value = valueProp !== undefined ? valueProp : uncontrolledValue;
  const [isFocused, setFocused] = useState(false);
  const inputRef = useRef<TextInputRef>(null);

  const regexp = useMemo(() => {
    if (pattern === undefined || pattern === '') return null;
    return typeof pattern === 'string' ? new RegExp(pattern) : pattern;
  }, [pattern]);
  const pasteTransform = useMemo(
    () => pasteTransformer ?? defaultPasteTransformer(maxLength),
    [pasteTransformer, maxLength]
  );

  /** The value an edit from `text` to `proposed` results in: `text` itself rejects it. */
  const decide = useCallback(
    (text: string, proposed: string) => {
      // More than one new character at once is a paste.
      const isPaste = proposed.length > text.length + 1;
      const next = (isPaste ? pasteTransform(proposed) : proposed).slice(0, maxLength);
      if (next.length > 0 && regexp !== null && !regexp.test(next)) return text;
      return next;
    },
    [maxLength, regexp, pasteTransform]
  );
  const onBeforeTextChange = useCallback((edit: TextInputEdit) => decide(edit.text, edit.proposedText), [decide]);

  const latest = useRef({ value, onChange, onComplete, maxLength, isControlled: valueProp !== undefined });
  latest.current = { value, onChange, onComplete, maxLength, isControlled: valueProp !== undefined };

  const commit = useCallback((next: string) => {
    const { value: previous, onChange: change, onComplete: complete, maxLength: length, isControlled } = latest.current;
    if (next === previous) return;
    if (!isControlled) setUncontrolledValue(next);
    change?.(next);
    if (next.length === length) complete?.(next);
  }, []);

  // The native text follows the value (a controlled value, `clear()`, `setValue()`). `setText`
  // emits no edit, so this doesn't loop.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (input && input.text !== value) input.setText(value);
  });

  const focus = useCallback(() => {
    inputRef.current?.focus();
  }, []);
  
  const clear = useCallback(() => {
    inputRef.current?.setText('');
    commit('');
  }, [commit]);

  useImperativeHandle(
    ref,
    () => ({
      setValue: (next: string) => {
        const decided = decide(latest.current.value, next);
        inputRef.current?.setText(decided);
        commit(decided);
      },
      focus,
      blur: () => {
        inputRef.current?.blur();
      },
      clear,
    }),
    [decide, commit, focus, clear]
  );

  const slots = useMemo<SlotData[]>(
    () =>
      Array.from({ length: maxLength }, (_, index) => {
        const char = value[index] ?? null;
        const isActive = isFocused && index === value.length;
        return {
          index,
          char,
          placeholderChar: isActive || char !== null ? null : (placeholder?.[index] ?? null),
          isActive,
          isCaretVisible: isActive && char === null,
        };
      }),
    [isFocused, maxLength, value, placeholder]
  );

  const contextValue = useMemo<InputOTPContextValue>(
    () => ({
      value,
      maxLength,
      isFocused,
      isDisabled,
      isInvalid,
      variant,
      slots,
      placeholderTextColor,
      placeholderTextClassName,
      isAllAnimationsDisabled: animation === 'disable-all',
      focus,
      clear,
      inputRef,
    }),
    [
      value,
      maxLength,
      isFocused,
      isDisabled,
      isInvalid,
      variant,
      slots,
      placeholderTextColor,
      placeholderTextClassName,
      animation,
      focus,
      clear,
    ]
  );

  return (
    <InputOTPContext.Provider value={contextValue}>
      <View className={inputOTPClassNames.root({ className })} {...rest}>
        {children}
        <TextInput
          ref={inputRef}
          defaultValue={value}
          onBeforeTextChange={onBeforeTextChange}
          onTextChanged={(change) => commit(change.text)}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          inputMode={inputMode}
          autoComplete="one-time-code"
          autoCorrect={false}
          autoCapitalize="none"
          readOnly={isDisabled}
          isUserInteractionEnabled={!isDisabled}
          // Invisible but still touchable: iOS only offers Paste for an input that is drawn, so
          // there it keeps a trace of opacity with clear text and caret.
          color="transparent"
          selectionColor="transparent"
          style={{ opacity: Platform.OS === 'ios' ? 0.02 : 0 }}
          layout={HIDDEN_INPUT_LAYOUT}
          {...textInputProps}
        />
      </View>
    </InputOTPContext.Provider>
  );
}

// --------------------------------------------------

function InputOTPGroup({ render, className, children, ...rest }: InputOTPGroupProps) {
  const { slots, maxLength, value, isFocused, isDisabled, isInvalid } = useInputOTP();
  const content =
    typeof children === 'function' ? children({ slots, maxLength, value, isFocused, isDisabled, isInvalid }) : children;
  return (
    <Render.View
      render={render}
      renderState={{ isFocused, isDisabled, isInvalid }}
      className={inputOTPClassNames.group({ className })}
      {...rest}
    >
      {content}
    </Render.View>
  );
}

// --------------------------------------------------

/** Absolute-fill container behind the slot content; give it children for a custom background. */
function InputOTPSlotBackground({ className, ...rest }: InputOTPSlotBackgroundProps) {
  return <View className={inputOTPClassNames.slotBackground({ className })} {...rest} />;
}

// --------------------------------------------------

function InputOTPSlot({ index, variant, background, render, className, style, children, ...rest }: InputOTPSlotProps) {
  const { slots, isDisabled, isInvalid, variant: rootVariant } = useInputOTP();
  if (index < 0 || index >= slots.length) {
    throw new Error(`InputOTP.Slot index ${index} is out of range. Must be between 0 and ${slots.length - 1}.`);
  }
  const slot = slots[index];
  const isActive = slot?.isActive ?? false;
  const isCaretVisible = slot?.isCaretVisible ?? false;
  const isOnSurface = useIsOnSurface();
  const finalVariant = variant ?? rootVariant ?? (isOnSurface ? 'secondary' : 'primary');

  const fieldShadow = useThemeShadow('field');

  const slotContextValue = useMemo<InputOTPSlotContextValue>(
    () => ({ slot, isActive, isCaretVisible, variant: finalVariant }),
    [slot, isActive, isCaretVisible, finalVariant]
  );

  return (
    <InputOTPSlotContext.Provider value={slotContextValue}>
      <Render.View
        render={render}
        renderState={{ isActive, isDisabled, isInvalid }}
        className={inputOTPClassNames.slot({ variant: finalVariant, isActive, isInvalid, isDisabled, className })}
        style={{
          cornerCurve: 'continuous',
          boxShadow: finalVariant === 'primary' ? fieldShadow : undefined,
          ...style,
        }}
        {...rest}
      >
        {background === undefined ? <InputOTPSlotBackground /> : background}
        {children !== undefined ? (
          children
        ) : (
          <>
            <InputOTPSlotPlaceholder />
            <InputOTPSlotValue />
            <InputOTPSlotCaret />
          </>
        )}
      </Render.View>
    </InputOTPSlotContext.Provider>
  );
}

// --------------------------------------------------

/** The slot's placeholder character, while it is empty and not active. */
function InputOTPSlotPlaceholder({ className, children, ...rest }: InputOTPSlotPlaceholderProps) {
  const { slot, isActive } = useInputOTPSlot();
  const { placeholderTextColor, placeholderTextClassName } = useInputOTP();
  const displayChar = children ?? slot?.placeholderChar ?? '';
  if (slot?.char || isActive || !displayChar) return null;
  return (
    <HeroText
      className={inputOTPClassNames.slotPlaceholder({ className: cn(placeholderTextClassName, className) })}
      {...(placeholderTextColor === undefined ? undefined : { color: placeholderTextColor })}
      {...rest}
    >
      {displayChar}
    </HeroText>
  );
}

// --------------------------------------------------

/** The slot's character. It fades and drops in when typed, and fades out when deleted. */
function InputOTPSlotValue({ className, children, animation, ...rest }: InputOTPSlotValueProps) {
  const { slot } = useInputOTPSlot();
  const { isAllAnimationsDisabled } = useInputOTP();
  const wrapperRef = useRef<ViewRef>(null);
  const shown = useInputOTPValuePresence(wrapperRef, {
    char: children ?? slot?.char ?? '',
    isDisabled: isAllAnimationsDisabled || animation === false || animation === 'disabled',
  });
  if (shown === '') return null;
  return (
    <View ref={wrapperRef}>
      <HeroText className={inputOTPClassNames.slotValue({ className })} {...rest}>
        {shown}
      </HeroText>
    </View>
  );
}

// --------------------------------------------------

/** The blinking caret, in the active slot while it is empty. */
function InputOTPSlotCaret({
  ref,
  className,
  animation,
  isAnimatedStyleActive = true,
  layout,
  ...rest
}: InputOTPSlotCaretProps) {
  const { isCaretVisible } = useInputOTPSlot();
  if (!isCaretVisible) return null;
  return (
    <SlotCaretView
      viewRef={ref}
      className={className}
      animation={animation}
      isAnimatedStyleActive={isAnimatedStyleActive}
      layout={layout}
      {...rest}
    />
  );
}

/** The mounted caret, so the blink starts and stops with it. */
function SlotCaretView({
  viewRef,
  className,
  animation,
  isAnimatedStyleActive,
  layout,
  ...rest
}: Omit<InputOTPSlotCaretProps, 'ref'> & { viewRef: InputOTPSlotCaretProps['ref'] }) {
  const { isAllAnimationsDisabled } = useInputOTP();
  const caretRef = useRef<ViewRef>(null);
  useInputOTPCaretBlink(caretRef, {
    animation,
    isDisabled: !isAnimatedStyleActive || isAllAnimationsDisabled,
  });
  useImperativeHandle(viewRef, () => caretRef.current as ViewRef, []);
  const height = typeof animation === 'object' ? (animation.height?.value?.[1] ?? CARET_HEIGHT[1]) : CARET_HEIGHT[1];
  return (
    <View
      ref={caretRef}
      className={inputOTPClassNames.slotCaret({ className })}
      layout={{ height, ...layout }}
      isUserInteractionEnabled={false}
      {...rest}
    />
  );
}

// --------------------------------------------------

function InputOTPSeparator({ className, ...rest }: InputOTPSeparatorProps) {
  return <View className={inputOTPClassNames.separator({ className })} {...rest} />;
}

// --------------------------------------------------

InputOTPRoot.displayName = DISPLAY_NAME.ROOT;
InputOTPGroup.displayName = DISPLAY_NAME.GROUP;
InputOTPSlot.displayName = DISPLAY_NAME.SLOT;
InputOTPSlotBackground.displayName = DISPLAY_NAME.SLOT_BACKGROUND;
InputOTPSlotPlaceholder.displayName = DISPLAY_NAME.SLOT_PLACEHOLDER;
InputOTPSlotValue.displayName = DISPLAY_NAME.SLOT_VALUE;
InputOTPSlotCaret.displayName = DISPLAY_NAME.SLOT_CARET;
InputOTPSeparator.displayName = DISPLAY_NAME.SEPARATOR;

/**
 * Compound InputOTP component, like heroui-native's.
 *
 * @component InputOTP - The container: keeps the value, takes the keyboard through a hidden native
 * input, and gives the parts their state.
 * @component InputOTP.Group - Groups slots; its children can be a function of the slots.
 * @component InputOTP.Slot - One character, by `index`. Renders the placeholder, value and caret
 * unless given children.
 * @component InputOTP.SlotBackground - Absolute-fill layer behind the slot content.
 * @component InputOTP.SlotPlaceholder - The placeholder character of an empty slot.
 * @component InputOTP.SlotValue - The slot's character, animated in and out.
 * @component InputOTP.SlotCaret - The blinking caret of the active empty slot.
 * @component InputOTP.Separator - A dash between groups.
 */
const InputOTP = Object.assign(InputOTPRoot, {
  Group: InputOTPGroup,
  Slot: InputOTPSlot,
  SlotBackground: InputOTPSlotBackground,
  SlotPlaceholder: InputOTPSlotPlaceholder,
  SlotValue: InputOTPSlotValue,
  SlotCaret: InputOTPSlotCaret,
  Separator: InputOTPSeparator,
});

export default InputOTP;
export { REGEXP_ONLY_CHARS, REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS, useInputOTP, useInputOTPSlot };
