import { expectTypeOf } from 'expect-type';
import type { ComponentProps, Ref, RefObject } from 'react';
import type {
  CheckboxGroup,
  CheckboxGroupRootRef,
  CheckboxGroupSubscribeOptions,
  CheckboxGroupValue,
  useCheckboxGroup,
  useCheckboxGroupItem,
  useCheckboxGroupSubscription,
} from '..';
import type { PressableRef, ViewRef } from '../../../helpers/internal/types';

type Props = ComponentProps<typeof CheckboxGroup>;
type ItemProps = ComponentProps<typeof CheckboxGroup.Item>;

it('supports both selection modes and preserves native refs', () => {
  expectTypeOf<CheckboxGroupValue>().toEqualTypeOf<string[]>();
  expectTypeOf<Props['value']>().toEqualTypeOf<string[] | undefined>();
  expectTypeOf<Props['defaultValue']>().toEqualTypeOf<string[] | undefined>();
  expectTypeOf<Props['onValueChange']>().toEqualTypeOf<
    ((next: string[]) => void) | undefined
  >();
  expectTypeOf<Props['ref']>().toEqualTypeOf<
    Ref<CheckboxGroupRootRef> | undefined
  >();
  expectTypeOf<ItemProps['value']>().toEqualTypeOf<string>();
  expectTypeOf<ItemProps['ref']>().toEqualTypeOf<
    Ref<PressableRef> | undefined
  >();
  expectTypeOf<CheckboxGroupRootRef>().toMatchTypeOf<ViewRef>();
  expectTypeOf<
    CheckboxGroupRootRef['getValue']
  >().returns.toEqualTypeOf<CheckboxGroupValue>();
  expectTypeOf<CheckboxGroupRootRef['subscribe']>().toEqualTypeOf<
    (options: CheckboxGroupSubscribeOptions) => () => void
  >();
});

it('types accepted changes and exposes plain hook values', () => {
  expectTypeOf<
    CheckboxGroupSubscribeOptions['callback']
  >().parameters.toEqualTypeOf<[string[], string[]]>();
  expectTypeOf<typeof useCheckboxGroupSubscription>().parameters.toEqualTypeOf<
    [RefObject<CheckboxGroupRootRef | null>, CheckboxGroupSubscribeOptions]
  >();
  expectTypeOf<
    ReturnType<typeof useCheckboxGroup>['value']
  >().toEqualTypeOf<CheckboxGroupValue>();
  expectTypeOf<
    ReturnType<typeof useCheckboxGroup>['onValueChange']
  >().toEqualTypeOf<(value: string[]) => void>();
  expectTypeOf<ReturnType<typeof useCheckboxGroupItem>>().not.toBeAny();
});
