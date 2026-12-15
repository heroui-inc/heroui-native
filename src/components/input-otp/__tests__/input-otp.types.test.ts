import { expectTypeOf } from 'expect-type';
import type { ComponentRef, ReactNode, Ref, RefObject } from 'react';
import type { Text, View } from 'react-native';
import type {
  InputOTPGroupProps,
  InputOTPRef,
  InputOTPRootProps,
  InputOTPSeparatorProps,
  InputOTPSlotBackgroundProps,
  InputOTPSlotCaretProps,
  InputOTPSlotPlaceholderProps,
  InputOTPSlotProps,
  InputOTPSlotValueProps,
  InputOTPSubscribeOptions,
  useInputOTP,
  useInputOTPSlot,
  useInputOTPSubscription,
} from '../../../index';

it('declares native refs directly on InputOTP part props', () => {
  type ViewRefProp = Ref<ComponentRef<typeof View>> | undefined;
  type TextRefProp = Ref<ComponentRef<typeof Text>> | undefined;

  expectTypeOf<InputOTPGroupProps['ref']>().toEqualTypeOf<ViewRefProp>();
  expectTypeOf<InputOTPSlotProps['ref']>().toEqualTypeOf<ViewRefProp>();
  expectTypeOf<
    InputOTPSlotBackgroundProps['ref']
  >().toEqualTypeOf<ViewRefProp>();
  expectTypeOf<InputOTPSlotCaretProps['ref']>().toEqualTypeOf<ViewRefProp>();
  expectTypeOf<InputOTPSeparatorProps['ref']>().toEqualTypeOf<ViewRefProp>();

  expectTypeOf<
    InputOTPSlotPlaceholderProps['ref']
  >().toEqualTypeOf<TextRefProp>();
  expectTypeOf<InputOTPSlotValueProps['ref']>().toEqualTypeOf<TextRefProp>();
});

it('preserves text editing and exposes typed accepted changes with JSX group children', () => {
  expectTypeOf<InputOTPRootProps['ref']>().toEqualTypeOf<
    Ref<InputOTPRef> | undefined
  >();
  expectTypeOf<InputOTPGroupProps['children']>().toEqualTypeOf<ReactNode>();
  expectTypeOf<InputOTPRef['getValue']>().returns.toEqualTypeOf<string>();
  expectTypeOf<InputOTPRef['setValue']>().parameters.toEqualTypeOf<[string]>();
  expectTypeOf<InputOTPSubscribeOptions['callback']>().parameters.toEqualTypeOf<
    [string, string]
  >();
  expectTypeOf<typeof useInputOTPSubscription>().parameters.toEqualTypeOf<
    [RefObject<InputOTPRef | null>, InputOTPSubscribeOptions]
  >();
  expectTypeOf<
    ReturnType<typeof useInputOTP>['value']
  >().toEqualTypeOf<string>();
  expectTypeOf<
    ReturnType<typeof useInputOTPSlot>['isActive']
  >().toEqualTypeOf<boolean>();
});
