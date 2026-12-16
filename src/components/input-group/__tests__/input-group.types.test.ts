import { expectTypeOf } from 'expect-type';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import type {
  InputGroup,
  InputGroupInputProps,
  InputProps,
  InputRef,
} from '../../../index';

it('keeps layout refs native and the complete Input API on the field', () => {
  type NativeView = ComponentRef<typeof View>;
  expectTypeOf<ComponentRef<typeof InputGroup>>().toEqualTypeOf<NativeView>();
  expectTypeOf<
    ComponentRef<typeof InputGroup.Prefix>
  >().toEqualTypeOf<NativeView>();
  expectTypeOf<
    ComponentRef<typeof InputGroup.Suffix>
  >().toEqualTypeOf<NativeView>();
  expectTypeOf<
    ComponentRef<typeof InputGroup.Input>
  >().toEqualTypeOf<InputRef>();
  expectTypeOf<InputGroupInputProps>().toEqualTypeOf<InputProps>();
});
