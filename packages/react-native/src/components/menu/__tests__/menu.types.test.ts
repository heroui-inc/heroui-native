import { expectTypeOf } from 'expect-type';
import type { ReactNode, Ref, RefObject } from 'react';
import type {
  MenuGroupProps,
  MenuGroupRef,
  MenuGroupSubscribeOptions,
  MenuGroupValue,
  MenuItemProps,
  useMenuGroup,
  useMenuGroupSubscription,
  useMenuItem,
} from '../../../index';

it('narrows the group value and callback by mode', () => {
  type Single = Extract<MenuGroupProps, { selectionMode: 'single' }>;
  type Multiple = Extract<MenuGroupProps, { selectionMode: 'multiple' }>;
  expectTypeOf<Single['value']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Multiple['defaultValue']>().toEqualTypeOf<
    string[] | undefined
  >();
  expectTypeOf<NonNullable<Single['onValueChange']>>()
    .parameter(0)
    .toEqualTypeOf<string | undefined>();
  expectTypeOf<NonNullable<Multiple['onValueChange']>>()
    .parameter(0)
    .toEqualTypeOf<string[]>();
  expectTypeOf<{
    selectionMode: 'none';
    value: string;
  }>().not.toMatchTypeOf<MenuGroupProps>();
  expectTypeOf<MenuItemProps['value']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<MenuItemProps['children']>().toEqualTypeOf<ReactNode>();
});

it('exposes a native group ref and typed public snapshots', () => {
  expectTypeOf<MenuGroupProps['ref']>().toEqualTypeOf<
    Ref<MenuGroupRef> | undefined
  >();
  expectTypeOf<MenuGroupRef['measure']>().toBeFunction();
  expectTypeOf<
    MenuGroupRef['getValue']
  >().returns.toEqualTypeOf<MenuGroupValue>();
  expectTypeOf<MenuGroupValue>().not.toBeAny();
  expectTypeOf<
    MenuGroupSubscribeOptions['callback']
  >().parameters.toEqualTypeOf<[MenuGroupValue, MenuGroupValue]>();
  expectTypeOf<typeof useMenuGroupSubscription>().parameters.toEqualTypeOf<
    [RefObject<MenuGroupRef | null>, MenuGroupSubscribeOptions]
  >();
  expectTypeOf<ReturnType<typeof useMenuItem>>().not.toBeAny();
  expectTypeOf<ReturnType<typeof useMenuGroup>>().not.toBeAny();
});
