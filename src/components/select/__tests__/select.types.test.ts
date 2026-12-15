import { expectTypeOf } from 'expect-type';
import type { ReactNode, Ref, RefObject } from 'react';
import type {
  SelectItemIndicatorProps,
  SelectItemProps,
  SelectOption,
  SelectRef,
  SelectRootProps,
  SelectSubscribeOptions,
  SelectValue,
  useSelect,
  useSelectItem,
  useSelectSubscription,
} from '../../../index';

it('preserves option objects and narrows callbacks by selection mode', () => {
  type Multiple = SelectRootProps<'multiple'>;
  expectTypeOf<SelectRootProps['value']>().toEqualTypeOf<
    { value: string; label: string } | undefined
  >();
  expectTypeOf<Multiple['defaultValue']>().toEqualTypeOf<
    SelectOption[] | undefined
  >();
  expectTypeOf<NonNullable<Multiple['onValueChange']>>()
    .parameter(0)
    .toEqualTypeOf<SelectOption[]>();
  expectTypeOf<NonNullable<SelectRootProps['onValueChange']>>()
    .parameter(0)
    .toEqualTypeOf<SelectOption>();
  expectTypeOf<SelectItemProps['children']>().toEqualTypeOf<ReactNode>();
  expectTypeOf<SelectItemProps['value']>().toEqualTypeOf<string>();
  expectTypeOf<SelectItemIndicatorProps>().not.toHaveProperty('forceMount');
});

it('exposes a native ref and typed accepted values', () => {
  expectTypeOf<SelectRootProps['ref']>().toEqualTypeOf<
    Ref<SelectRef> | undefined
  >();
  expectTypeOf<SelectRef['measure']>().toBeFunction();
  expectTypeOf<SelectRef['getValue']>().returns.toEqualTypeOf<SelectValue>();
  expectTypeOf<SelectValue>().not.toBeAny();
  expectTypeOf<SelectSubscribeOptions['callback']>().parameters.toEqualTypeOf<
    [SelectValue, SelectValue]
  >();
  expectTypeOf<typeof useSelectSubscription>().parameters.toEqualTypeOf<
    [RefObject<SelectRef | null>, SelectSubscribeOptions]
  >();
  expectTypeOf<ReturnType<typeof useSelect>>().not.toBeAny();
  expectTypeOf<ReturnType<typeof useSelectItem>>().not.toBeAny();
});
