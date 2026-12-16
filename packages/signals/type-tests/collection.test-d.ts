import { collection, type Source } from '@heroui-native/signals';
import { expectTypeOf } from 'expect-type';
type Item = { id: number; name: string; enabled: boolean };
const products = collection<Item>({ key: 'id' });
expectTypeOf(products.get(1)).toEqualTypeOf<Readonly<Item> | undefined>();
expectTypeOf(products.at(1)).toEqualTypeOf<
  Source<Readonly<Item> | undefined>
>();
products.update(1, { enabled: true });
products.move(1, null);
// @ts-expect-error string lookup on numeric ID
products.get('1');
// @ts-expect-error ID is immutable
products.update(1, { id: 2 });
// @ts-expect-error invalid field value
products.update(1, { enabled: 1 });
const item = products.get(1);
if (item) {
  // @ts-expect-error read-only snapshot
  item.name = 'changed';
}
// @ts-expect-error require a string or number
collection<Item, 'enabled'>({ key: 'enabled' });
const byName = collection<Item, 'name'>({ key: 'name' });
byName.get('one');
// @ts-expect-error name is a string
byName.get(1);

const enabled = products.field(1, 'enabled');
expectTypeOf(enabled.get()).toEqualTypeOf<boolean | undefined>();
expectTypeOf(enabled.set(true)).toEqualTypeOf<boolean>();
products.set(1, 'name', 'new');
// @ts-expect-error the key is not a mutable field
products.field(1, 'id');
// @ts-expect-error cannot overwrite the index key
products.set(1, 'id', 2);
// @ts-expect-error wrong value for this property
products.set(1, 'enabled', 'true');
// @ts-expect-error a missing row does not make a required property optional
enabled.set(undefined);
// @ts-expect-error unknown field
products.field(1, 'missing');
// @ts-expect-error custom index key
byName.set('one', 'name', 'two');
