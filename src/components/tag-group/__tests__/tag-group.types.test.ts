/**
 * Type tests for the TagGroup's public API, checked by `yarn typecheck`
 * (the assertions are no-ops at runtime). Imports are type-only, so Jest
 * never loads the styled TagGroup (Reanimated, uniwind).
 */
import { expectTypeOf } from 'expect-type';
import type { Ref, RefObject } from 'react';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../../helpers/internal/types';
import type {
  TagGroupItemContextValue,
  TagGroupItemLabelProps,
  TagGroupItemProps,
  TagGroupItemRemoveButtonProps,
  TagGroupListProps,
  TagGroupProps,
  TagGroupRootContextValue,
  TagGroupRootRef,
  TagGroupSubscribeOptions,
  TagGroupValue,
} from '../tag-group.types';

type TagGroupModule = typeof import('..');
type TagGroupComponent = TagGroupModule['TagGroup'];

type User = { id: string; name: string };

/** Never called: holds expressions that are only type-checked. */
function typeOnly(TagGroup: TagGroupComponent, users: User[]) {
  // No selection (default).
  TagGroup({});
  // Single: a string value.
  TagGroup({
    selectionMode: 'single',
    value: 'a',
    onValueChange: (value) =>
      expectTypeOf(value).toEqualTypeOf<string | undefined>(),
  });
  // Multiple: a string array.
  TagGroup({
    selectionMode: 'multiple',
    defaultValue: ['a'],
    onValueChange: (value) => expectTypeOf(value).toEqualTypeOf<string[]>(),
  });
  TagGroup({ disabledValues: ['a'], onRemove: (value) => value.length });

  // @ts-expect-error multiple mode takes an array
  TagGroup({ selectionMode: 'multiple', value: 'a' });
  // @ts-expect-error single mode takes a string
  TagGroup({ selectionMode: 'single', value: ['a'] });
  // @ts-expect-error no value without a selection mode
  TagGroup({ value: 'a' });

  TagGroup.List({
    items: users,
    keyExtractor: (user) => user.id,
    renderItem: ({ item, index }) => {
      expectTypeOf(item).toEqualTypeOf<User>();
      expectTypeOf(index).toEqualTypeOf<number>();
      return null;
    },
  });
  // @ts-expect-error keyExtractor must return a string
  TagGroup.List({ items: users, keyExtractor: (user) => user });

  TagGroup.Item({ value: 'a', children: 'News' });
  // @ts-expect-error Read item state in a child component with useTagGroupItem.
  TagGroup.Item({ value: 'a', children: () => 'News' });
  // @ts-expect-error a tag needs a value
  TagGroup.Item({});
}

describe('TagGroup types', () => {
  it('types the ref methods', () => {
    expectTypeOf<TagGroupRootRef>().toMatchTypeOf<ViewRef>();
    expectTypeOf<
      TagGroupRootRef['getValue']
    >().returns.toEqualTypeOf<TagGroupValue>();
    expectTypeOf<TagGroupRootRef['subscribe']>()
      .parameter(0)
      .toEqualTypeOf<TagGroupSubscribeOptions>();
    expectTypeOf(typeOnly).toBeFunction();
  });

  it('types useTagGroupSubscription', () => {
    expectTypeOf<
      TagGroupModule['useTagGroupSubscription']
    >().parameters.toEqualTypeOf<
      [RefObject<TagGroupRootRef | null>, TagGroupSubscribeOptions]
    >();
  });

  it('accepts `ref` as a prop on every part (no forwardRef)', () => {
    expectTypeOf<TagGroupProps['ref']>().toEqualTypeOf<
      Ref<TagGroupRootRef> | undefined
    >();
    expectTypeOf<TagGroupListProps['ref']>().toEqualTypeOf<
      Ref<ViewRef> | undefined
    >();
    expectTypeOf<TagGroupItemProps['ref']>().toEqualTypeOf<
      Ref<PressableRef> | undefined
    >();
    expectTypeOf<TagGroupItemLabelProps['ref']>().toEqualTypeOf<
      Ref<TextRef> | undefined
    >();
    expectTypeOf<TagGroupItemRemoveButtonProps['ref']>().toEqualTypeOf<
      Ref<PressableRef> | undefined
    >();
  });

  it('exposes plain values from the hooks, never the store', () => {
    // Signals and store settings are internal: a new key here (`config`,
    // a signal, a setter) must be a deliberate public API change.
    type UseTagGroup = ReturnType<TagGroupModule['useTagGroup']>;
    type UseTagGroupItem = ReturnType<TagGroupModule['useTagGroupItem']>;

    expectTypeOf<UseTagGroup>().not.toBeAny();
    expectTypeOf<UseTagGroupItem>().not.toBeAny();
    expectTypeOf<UseTagGroup>().toEqualTypeOf<TagGroupRootContextValue>();
    expectTypeOf<keyof UseTagGroup>().toEqualTypeOf<
      | 'selectionMode'
      | 'value'
      | 'onValueChange'
      | 'disabledValues'
      | 'isDisabled'
      | 'isInvalid'
      | 'isRequired'
    >();
    expectTypeOf<UseTagGroupItem>().toEqualTypeOf<TagGroupItemContextValue>();
    expectTypeOf<keyof UseTagGroupItem>().toEqualTypeOf<
      | 'value'
      | 'nativeID'
      | 'isSelected'
      | 'isDisabled'
      | 'allowsRemoving'
      | 'size'
      | 'variant'
    >();
    expectTypeOf<keyof TagGroupRootRef>().toEqualTypeOf<
      keyof ViewRef | 'getValue' | 'subscribe'
    >();
    expectTypeOf<TagGroupValue>().not.toBeAny();
  });
});
