import { expectTypeOf } from 'expect-type';
import type { ComponentRef, Ref, RefObject } from 'react';
import type { TextInput, View } from 'react-native';
import type {
  InputRef,
  SearchField,
  SearchFieldContextType,
  SearchFieldProps,
  SearchFieldRef,
  SearchFieldSubscribeOptions,
  useSearchField,
  useSearchFieldSubscription,
} from '../../../index';

it('preserves native methods and exposes typed accepted text on the root and input', () => {
  expectTypeOf<SearchFieldProps['ref']>().toEqualTypeOf<
    Ref<SearchFieldRef> | undefined
  >();
  expectTypeOf<SearchFieldProps['defaultValue']>().toEqualTypeOf<
    string | undefined
  >();
  expectTypeOf<SearchFieldProps['value']>().not.toBeAny();
  expectTypeOf<
    ComponentRef<typeof SearchField>
  >().toEqualTypeOf<SearchFieldRef>();
  expectTypeOf<
    ComponentRef<typeof SearchField.Input>
  >().toEqualTypeOf<InputRef>();
  expectTypeOf<SearchFieldRef>().toMatchTypeOf<ComponentRef<typeof View>>();
  expectTypeOf<InputRef>().toMatchTypeOf<ComponentRef<typeof TextInput>>();
  expectTypeOf<SearchFieldRef['getValue']>().returns.toEqualTypeOf<string>();
  expectTypeOf<SearchFieldRef['subscribe']>().returns.toEqualTypeOf<
    () => void
  >();
  expectTypeOf<
    SearchFieldSubscribeOptions['callback']
  >().parameters.toEqualTypeOf<[string, string]>();
  expectTypeOf<typeof useSearchFieldSubscription>().parameters.toEqualTypeOf<
    [RefObject<SearchFieldRef | null>, SearchFieldSubscribeOptions]
  >();
  expectTypeOf<typeof useSearchField>().returns.not.toBeAny();
  expectTypeOf<
    typeof useSearchField
  >().returns.toEqualTypeOf<SearchFieldContextType>();
});
