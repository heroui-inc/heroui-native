import {
  batch,
  collection,
  computed,
  createIndexedScope,
  signal,
} from '../src';
import { countSubscribers } from '../src/testing';
type Row = { id: number; price: number };
const rows = () => collection<Row>({ key: 'id' });
const row = (id: number) => ({ id, price: id });

it('tracks keys independently, including missing IDs, with no positional subscriptions', () => {
  const list = rows();
  const calls = jest.fn(() => list.get(0)?.price);
  const value = computed(calls);
  const onValue = jest.fn(),
    onSize = jest.fn();
  const a = value.subscribe(onValue),
    b = list.size.subscribe(onSize);
  list.add(row(0));
  list.add(row(1));
  list.move(1, null);
  list.update(1, { price: 99 });
  expect(calls).toHaveBeenCalledTimes(2);
  const old = list.get(0);
  if (!old) throw Error('Expected row 0');
  expect(list.replace(old)).toBe(false);
  list.update(0, { price: 3 });
  expect(old.price).toBe(0);
  expect(onValue.mock.calls).toEqual([[0], [3]]);
  expect(onSize.mock.calls).toEqual([[1], [2]]);
  a.dispose();
  b.dispose();
  list.remove(0);
  expect(value.get()).toBeUndefined();
  expect(calls).toHaveBeenCalledTimes(4);
});

it('preserves identities across deletion, slot reuse and reinsertion', () => {
  const list = rows();
  const a = list.at(1),
    b = list.at(1);
  const left = jest.fn(),
    right = jest.fn();
  const first = a.subscribe(left),
    second = b.subscribe(right);
  list.add(row(1));
  list.remove(1);
  list.add(row(2));
  expect(a.get()).toBeUndefined();
  first.dispose();
  first.dispose();
  list.add(row(1));
  expect(left.mock.calls).toEqual([[row(1)], [undefined]]);
  expect(right.mock.calls).toEqual([[row(1)], [undefined], [row(1)]]);
  second.dispose();
  expect(countSubscribers(b)).toBe(0);
  expect(list.at(1)).not.toBe(b);
  list.update(1, { price: 100 });
  expect(a.peek()?.price).toBe(100);
});

it('batches coherent row, size and order snapshots and tolerates reentrant edits', () => {
  const list = rows();
  const view = computed(() => [
    list.size.get(),
    list.get(1)?.price,
    list.toArray().map((r) => r.id),
  ]);
  const log = jest.fn();
  const link = view.subscribe(log);
  batch(() => {
    list.add(row(1));
    list.add(row(2));
    list.move(2, null);
    list.update(1, { price: 10 });
  });
  expect(log.mock.calls).toEqual([[[2, 10, [2, 1]]]]);
  const sub = list.at(2).subscribe((v) => {
    if (!v) list.add(row(3));
  });
  list.remove(2);
  expect(view.get()).toEqual([2, 10, [1, 3]]);
  link.dispose();
  sub.dispose();
});

it('keeps live reads aligned when a selector switches keys', () => {
  const list = rows();
  const id = signal(1);
  const selected = computed(() => list.get(id.get())?.price);
  const change = jest.fn();
  const sub = selected.subscribe(change);
  list.add(row(1));
  list.add(row(2));
  id.set(2);
  list.update(1, { price: 42 });
  list.update(2, { price: 20 });
  expect(change.mock.calls).toEqual([[1], [2], [20]]);
  sub.dispose();
});

it('uses index scopes and removes inactive handles', () => {
  const list = rows();
  const source = list.at(0);
  const log = jest.fn();
  const scope = createIndexedScope([source], log);
  scope.register();
  list.add(row(0));
  expect(log).toHaveBeenCalledWith(row(0), 0);
  scope.dispose();
  list.remove(0);
  expect(log).toHaveBeenCalledTimes(1);
  expect(list.at(0)).not.toBe(source);
});

it('handles sparse string IDs, duplicate inserts, invalid patches and unknown anchors', () => {
  const list = collection<{ sku: string; price: number }, 'sku'>({
    key: 'sku',
  });
  const item = { sku: '__proto__', price: 1 };
  list.add(item);
  expect(() => list.add(item)).toThrow('Duplicate');
  expect(() => list.update(item.sku, { ...item })).toThrow('immutable');
  expect(list.get(item.sku)).toBe(item);
  expect(list.move(item.sku, 'missing')).toBe(false);
  expect(list.move(item.sku, item.sku)).toBe(false);
  expect(list.move(item.sku, null)).toBe(false);
  expect(list.remove('missing')).toBe(false);
  expect(list.update('missing', { price: 1 })).toBe(false);
  expect(list.replace({ sku: 'missing', price: 2 })).toBe(false);
  expect(() => list.forEach((r) => list.remove(r.sku))).toThrow(
    'during iteration'
  );
  expect(list.size.get()).toBe(0);
});

it('matches an ordered reference across page boundaries and recycled slots', () => {
  const list = rows(),
    order: number[] = [];
  for (let i = 0; i < 2300; i++) {
    order.push(i);
    list.add(row(i));
  }
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647);
  for (let i = 0; i < 4000; i++) {
    const pos = random() % order.length;
    const id = order[pos]!;
    order.splice(pos, 1);
    if (i % 3 === 0) {
      list.remove(id);
      const next = 3000 + i;
      order.push(next);
      list.add(row(next));
    } else {
      const to = random() % (order.length + 1);
      list.move(id, to === 0 ? null : order[to - 1]!);
      order.splice(to, 0, id);
    }
  }
  expect(list.toArray().map((r) => r.id)).toEqual(order);
  for (const id of order) list.remove(id);
  expect(list.toArray()).toEqual([]);
  list.add(row(0));
  expect(list.toArray()).toEqual([row(0)]);
});

it('tracks ordered IDs separately from row values, including same-size batches', () => {
  const list = rows();
  const read = jest.fn(() => list.ids());
  const order = computed(read);
  const changes = jest.fn();
  const sub = order.subscribe(changes);
  batch(() => {
    list.add(row(0));
    list.add(row(1));
  });
  list.update(1, { price: 9 });
  expect(read).toHaveBeenCalledTimes(2);
  list.move(1, null);
  batch(() => {
    list.remove(0);
    list.add(row(2));
  });
  expect(changes.mock.calls).toEqual([[[0, 1]], [[1, 0]], [[1, 2]]]);
  sub.dispose();
});

it('preserves every published snapshot when a caller reuses a patch', () => {
  const list = rows();
  const initial = Object.freeze(row(7));
  list.add(initial);
  const patch = { price: 0 };
  const saved: Readonly<Row>[] = [];
  const sub = list.at(7).subscribe((value) => saved.push(value!));
  for (let i = 0; i < 4; i++) {
    patch.price = i;
    expect(list.update(7, patch)).toBe(true);
  }
  patch.price = 42;
  expect(saved.map((item) => item.price)).toEqual([0, 1, 2, 3]);
  expect(list.get(7)).toBe(saved[3]);
  expect(initial.price).toBe(7);
  sub.dispose();
});

it('does not write a patch into a recycled slot during a reentrant getter', () => {
  const list = rows();
  list.add(row(1));
  const patch = {
    get price() {
      list.remove(1);
      list.add(row(2));
      return 42;
    },
  };
  expect(list.update(1, patch)).toBe(false);
  expect(list.toArray()).toEqual([row(2)]);
});

it('fills snapshots in order at page boundaries and after recycling', () => {
  const list = rows();
  expect(list.ids()).toEqual([]);
  expect(list.toArray()).toEqual([]);
  for (let i = 0; i < 257; i++) list.add(row(i));
  const before = list.toArray();
  list.move(256, null);
  list.remove(255);
  list.add(row(500));
  const ids = [256, ...Array.from({ length: 255 }, (_, i) => i), 500];
  expect(list.ids()).toEqual(ids);
  expect(list.toArray()).toEqual(ids.map(row));
  expect(before.map((r) => r.id)).toEqual(
    Array.from({ length: 257 }, (_, i) => i)
  );
});

it('keeps detached and batched readers current after a full revision cycle', () => {
  const list = rows();
  list.add(row(0));
  list.add(row(1));
  list.add(row(2));
  const cold = computed(() => list.ids());
  const live = computed(() => list.toArray());
  expect(cold.get()).toEqual([0, 1, 2]);
  const notify = jest.fn();
  const link = live.subscribe(notify);
  batch(() => {
    for (let i = 0; i < 2 ** 18; i++)
      list.move(0, i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : null);
  });
  expect(cold.get()).toEqual([1, 0, 2]);
  expect(notify.mock.calls).toEqual([[[row(1), row(0), row(2)]]]);
  link.dispose();
});

it('writes a field in place and only wakes that field, its row and collection readers', () => {
  const list = collection<Row & { name: string }>({ key: 'id' });
  const item = { id: 1, price: 1, name: 'one' };
  list.add(item);
  list.add({ id: 2, price: 2, name: 'two' });
  const rowsBefore = list.toArray();
  const price = list.field(1, 'price');
  const onRow = jest.fn(),
    onPrice = jest.fn(),
    onOther = jest.fn();
  const view = computed(() => list.get(1)?.price);
  const fromArray = computed(() => list.toArray()[0]?.price);
  const onView = jest.fn();
  expect(fromArray.get()).toBe(1);
  const links = [
    list.at(1).subscribe(onRow),
    price.subscribe(onPrice),
    list.field(1, 'name').subscribe(onOther),
    list.field(2, 'price').subscribe(onOther),
    list.at(2).subscribe(onOther),
    list.size.subscribe(onOther),
    computed(() => list.ids()).subscribe(onOther),
    view.subscribe(onView),
  ];
  expect(list.set(1, 'price', 2)).toBe(true);
  expect(list.peek(1)).toBe(item);
  expect(rowsBefore[0]?.price).toBe(2);
  expect(onRow.mock.calls[0][0]).toBe(item);
  expect(price.set(2)).toBe(false);
  expect(price.peek()).toBe(2);
  expect(fromArray.get()).toBe(2);
  batch(() => {
    price.set(3);
    expect(view.get()).toBe(3);
    list.set(1, 'price', 4);
  });
  expect(onPrice.mock.calls).toEqual([[2], [4]]);
  expect(onView.mock.calls).toEqual([[2], [4]]);
  expect(onRow).toHaveBeenCalledTimes(2);
  expect(onOther).not.toHaveBeenCalled();
  for (const link of links) link.dispose();
  expect(countSubscribers(price)).toBe(0);
  expect(list.field(1, 'price')).not.toBe(price);
});

it('keeps field handles and detached selectors current through replacements and slot recycling', () => {
  const list = rows();
  const price = list.field(1, 'price');
  const detached = computed(() => list.at(1).get()?.price);
  const log = jest.fn();
  const link = price.subscribe(log);
  expect(price.get()).toBeUndefined();
  expect(price.set(8)).toBe(false);
  const item = row(1);
  list.add(item);
  expect(detached.get()).toBe(1);
  price.set(2);
  expect(detached.get()).toBe(2);
  list.update(1, { price: 2 });
  list.replace({ id: 1, price: 3 });
  list.remove(1);
  list.add(row(2));
  expect(price.set(7)).toBe(false);
  expect(list.peek(2)?.price).toBe(2);
  expect(detached.get()).toBeUndefined();
  list.add(item);
  expect(price.set(5)).toBe(true);
  expect(detached.get()).toBe(5);
  expect(log.mock.calls).toEqual([[1], [2], [3], [undefined], [2], [5]]);
  link.dispose();
});

it('rejects key and inherited writes and preserves Object.is semantics', () => {
  const list = rows();
  list.add(row(0));
  // @ts-expect-error keys are never writable
  expect(() => list.set(0, 'id', 1)).toThrow('immutable');
  // @ts-expect-error reject inherited properties even through untyped callers
  expect(() => list.set(0, '__proto__', {})).toThrow('inherited');
  const price = list.field(0, 'price');
  expect(price.set(-0)).toBe(true);
  expect(price.set(NaN)).toBe(true);
  expect(price.set(NaN)).toBe(false);
  expect(() => list.forEach(() => price.set(5))).toThrow('during iteration');
  expect(list.get(0)?.price).toBe(5);
});

it('handles reentrant field edits and lets disposed handles read current data', () => {
  const list = rows();
  list.add(row(1));
  const a = list.field(1, 'price'),
    b = list.field(1, 'price');
  const next = jest.fn((value: number | undefined) => {
    if (value === 5) a.set(6);
  });
  const sub = a.subscribe(next);
  const other = jest.fn();
  const second = b.subscribe(other);
  a.set(5);
  expect(next.mock.calls).toEqual([[5], [6]]);
  expect(other.mock.calls).toEqual([[5], [6]]);
  sub.dispose();
  second.dispose();
  b.set(9);
  expect(a.get()).toBe(9);
  expect(next).toHaveBeenCalledTimes(2);
});

it('leaves frozen inputs unchanged on failed writes and allows immutable updates', () => {
  const list = rows();
  const item = Object.freeze(row(1));
  list.add(item);
  const price = list.field(1, 'price');
  const listener = jest.fn();
  const link = price.subscribe(listener);
  expect(() => price.set(8)).toThrow(TypeError);
  expect(listener).not.toHaveBeenCalled();
  expect(list.peek(1)).toBe(item);
  list.update(1, { price: 8 });
  expect(listener.mock.calls).toEqual([[8]]);
  expect(item.price).toBe(1);
  link.dispose();
});

it('keeps a numeric total when a row is absent, removed or reinserted', () => {
  const products = collection<Row & { quantity: number }>({ key: 'id' });
  const price = products.field(1, 'price');
  const quantity = products.field(1, 'quantity');
  const total = computed(() => (price.get() ?? 0) * (quantity.get() ?? 0));
  const log = jest.fn();
  const link = total.subscribe(log);
  expect(total.get()).toBe(0);
  products.add({ id: 1, price: 10, quantity: 2 });
  price.set(25);
  products.remove(1);
  products.add({ id: 1, price: 3, quantity: 4 });
  quantity.set(0);
  expect(log.mock.calls).toEqual([[20], [50], [0], [12], [0]]);
  link.dispose();
});

it('keeps row selectors fresh across full revision cycles without waking siblings', () => {
  const list = rows();
  list.add(row(0));
  list.add(row(1));
  const read = jest.fn(() => list.get(1)?.price);
  const other = computed(read);
  const otherLink = other.subscribe(jest.fn());
  const source = list.at(0);
  const cold = computed(() => source.get()?.price);
  const live = computed(() => list.get(0)?.price);
  const notify = jest.fn();
  const link = live.subscribe(notify);
  for (let cycle = 0; cycle < 2; cycle++) {
    expect(cold.get()).toBe(cycle);
    batch(() => {
      for (let i = 0; i < 2 ** 18 - 1; i++) list.set(0, 'price', 3 + (i % 2));
      list.set(0, 'price', cycle + 1);
    });
    expect(cold.get()).toBe(cycle + 1);
    expect(live.get()).toBe(cycle + 1);
  }
  expect(notify.mock.calls).toEqual([[1], [2]]);
  expect(read).toHaveBeenCalledTimes(1);
  link.dispose();
  otherLink.dispose();
  list.remove(0);
  list.add(row(2));
  expect(cold.get()).toBeUndefined();
  list.add(row(0));
  expect(cold.get()).toBe(0);
});
