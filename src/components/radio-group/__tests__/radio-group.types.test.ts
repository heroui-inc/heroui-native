import { expectTypeOf } from 'expect-type';
import type { ComponentProps, Ref, RefObject } from 'react';
import type {
  RadioGroup,
  RadioGroupRootRef,
  RadioGroupSubscribeOptions,
  RadioGroupValue,
  useRadioGroup,
  useRadioGroupItem,
  useRadioGroupSubscription,
} from '..';
import type { PressableRef, ViewRef } from '../../../helpers/internal/types';

type Props = ComponentProps<typeof RadioGroup>;
type ItemProps = ComponentProps<typeof RadioGroup.Item>;

it('supports both selection modes and preserves native refs', () => {
  expectTypeOf<RadioGroupValue>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Props['value']>().toEqualTypeOf<RadioGroupValue>();
  expectTypeOf<Props['defaultValue']>().toEqualTypeOf<RadioGroupValue>();
  expectTypeOf<Props['onValueChange']>().toEqualTypeOf<
    ((next: string) => void) | undefined
  >();
  expectTypeOf<Props['ref']>().toEqualTypeOf<
    Ref<RadioGroupRootRef> | undefined
  >();
  expectTypeOf<ItemProps['ref']>().toEqualTypeOf<
    Ref<PressableRef> | undefined
  >();
  expectTypeOf<RadioGroupRootRef>().toMatchTypeOf<ViewRef>();
  expectTypeOf<
    RadioGroupRootRef['getValue']
  >().returns.toEqualTypeOf<RadioGroupValue>();
  expectTypeOf<RadioGroupRootRef['subscribe']>().toEqualTypeOf<
    (options: RadioGroupSubscribeOptions) => () => void
  >();
});

it('types accepted changes and exposes plain hook values', () => {
  expectTypeOf<
    RadioGroupSubscribeOptions['callback']
  >().parameters.toEqualTypeOf<[RadioGroupValue, RadioGroupValue]>();
  expectTypeOf<typeof useRadioGroupSubscription>().parameters.toEqualTypeOf<
    [RefObject<RadioGroupRootRef | null>, RadioGroupSubscribeOptions]
  >();
  expectTypeOf<
    ReturnType<typeof useRadioGroup>['value']
  >().toEqualTypeOf<RadioGroupValue>();
  expectTypeOf<
    ReturnType<typeof useRadioGroup>['onValueChange']
  >().toEqualTypeOf<(value: string) => void>();
  expectTypeOf<ReturnType<typeof useRadioGroupItem>>().not.toBeAny();
});
