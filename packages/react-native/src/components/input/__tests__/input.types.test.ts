import { expectTypeOf } from 'expect-type';
import type { ComponentRef, Ref, RefObject } from 'react';
import type { TextInput, TextInputProps, View } from 'react-native';
import type {
  Input,
  InputBackgroundProps,
  InputProps,
  InputRef,
  InputSubscribeOptions,
  useInputSubscription,
} from '../../../index';

it('exposes the native instance and keeps native text events', () => {
  expectTypeOf<InputProps['ref']>().toEqualTypeOf<Ref<InputRef> | undefined>();
  expectTypeOf<InputRef['getValue']>().returns.toEqualTypeOf<string>();
  expectTypeOf<InputSubscribeOptions['callback']>().parameters.toEqualTypeOf<
    [string, string]
  >();
  expectTypeOf<typeof useInputSubscription>().parameters.toEqualTypeOf<
    [RefObject<InputRef | null>, InputSubscribeOptions]
  >();
  expectTypeOf<ComponentRef<typeof Input>>().toEqualTypeOf<InputRef>();
  expectTypeOf<InputRef>().toMatchTypeOf<ComponentRef<typeof TextInput>>();
  expectTypeOf<InputBackgroundProps['ref']>().toEqualTypeOf<
    Ref<ComponentRef<typeof View>> | undefined
  >();
  expectTypeOf<InputProps['onChange']>().toEqualTypeOf<
    TextInputProps['onChange']
  >();
  expectTypeOf<InputProps['onChangeText']>().toEqualTypeOf<
    TextInputProps['onChangeText']
  >();
});
