// Input behavior inspired by https://github.com/yjose/input-otp-native
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { HeroTextInput } from '../../helpers/internal/components';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as Render from '../render';
import {
  LengthContext,
  StoreContext,
  useRoot,
  useSlotState,
  useStore,
} from './input-otp.hooks';
import type {
  GroupProps,
  RootProps,
  SeparatorProps,
  SlotProps,
} from './input-otp.types';

function Root(props: RootProps) {
  const {
    maxLength,
    isDisabled = false,
    isInvalid = false,
    inputMode = 'numeric',
    children,
    textInputProps,
    style,
    className,
  } = props;
  const { store, inputRef, value, isFocused } = useRoot(props);

  const dataAttributes = toDataAttributes({
    focused: isFocused,
    disabled: isDisabled,
    invalid: isInvalid,
    complete: value.length === maxLength,
  });

  return (
    <StoreContext.Provider value={store}>
      <LengthContext.Provider value={maxLength}>
        <Pressable
          onPress={store.actions.focus}
          disabled={isDisabled}
          accessible={false}
          accessibilityRole="none"
          style={style}
          className={className}
          {...dataAttributes}
        >
          {children}
          <HeroTextInput
            ref={inputRef}
            style={[
              StyleSheet.absoluteFill,
              /**
               * On iOS if the input has an opacity of 0, we can't paste text into it.
               * This is a workaround to allow pasting text into the input.
               */
              Platform.select({
                ios: {
                  opacity: 0.02,
                  color: 'transparent',
                },
                android: {
                  opacity: 0,
                },
              }),
            ]}
            value={value}
            {...store.handlers}
            maxLength={maxLength}
            inputMode={inputMode}
            /**
             * On iOS if the input has an opacity of 0, we can't paste text into it.
             * As we're setting the opacity to 0.02, we need to hide the caret.
             */
            caretHidden={Platform.OS === 'ios'}
            autoComplete={
              Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'
            }
            autoCorrect={false}
            autoCapitalize="none"
            textContentType="oneTimeCode"
            accessible
            accessibilityRole="text"
            accessibilityLabel={`One-time passcode input, ${maxLength} digits`}
            accessibilityHint={`Enter ${maxLength} digit verification code`}
            accessibilityState={{ disabled: isDisabled }}
            accessibilityValue={{
              text: `${value.length} of ${maxLength} digits entered`,
            }}
            editable={!isDisabled}
            {...textInputProps}
          />
        </Pressable>
      </LengthContext.Provider>
    </StoreContext.Provider>
  );
}
Root.displayName = 'HeroUINative.Primitive.InputOTP.Root';

// --------------------------------------------------

function Group({
  accessible = false,
  accessibilityRole = 'none',
  ...props
}: GroupProps) {
  useStore();

  const Component = props.render ? Render.View : View;

  return (
    <Component
      accessible={accessible}
      accessibilityRole={accessibilityRole}
      {...props}
    />
  );
}

Group.displayName = 'HeroUINative.Primitive.InputOTP.Group';

// --------------------------------------------------

function Slot({ index, ...props }: SlotProps) {
  const { slot, maxLength } = useSlotState(index);
  return (
    <SlotView {...props} index={index} char={slot.char} maxLength={maxLength} />
  );
}

function SlotView({
  index,
  char,
  maxLength,
  accessible = false,
  accessibilityRole = 'none',
  accessibilityLabel,
  ...props
}: SlotProps & {
  char: string | null;
  maxLength: number;
}) {
  const computedAccessibilityLabel =
    accessibilityLabel ??
    (accessible
      ? `Digit ${index + 1} of ${maxLength}${char ? `, value ${char}` : ', empty'}`
      : undefined);
  const Component = props.render ? Render.View : View;

  return (
    <Component
      accessible={accessible}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={computedAccessibilityLabel}
      {...props}
    />
  );
}

Slot.displayName = 'HeroUINative.Primitive.InputOTP.Slot';

// --------------------------------------------------

function Separator({
  accessible = false,
  accessibilityRole = 'none',
  ...props
}: SeparatorProps) {
  useStore();

  return (
    <View
      accessible={accessible}
      accessibilityRole={accessibilityRole}
      {...props}
    />
  );
}

Separator.displayName = 'HeroUINative.Primitive.InputOTP.Separator';

// --------------------------------------------------

export { Group, Root, Separator, Slot, SlotView };
