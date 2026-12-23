// Compiled by tsc, never run by Jest. Import the package the way consumers do.
import {
  computed,
  createIndexedScope,
  keyedMembership,
  signal,
  untracked,
  type ReadonlySignal,
  type Signal,
  type Source,
} from '@heroui-native/signals';
import { expectTypeOf } from 'expect-type';

type Row = { id: number; label: string };
const rows = signal([{ id: 1, label: 'first' }]);
expectTypeOf(rows).toEqualTypeOf<Signal<Row[]>>();
expectTypeOf(rows.get()[0]).toEqualTypeOf<Row | undefined>();
rows.set((previous) => {
  expectTypeOf(previous).toEqualTypeOf<Row[]>();
  return previous.map((row) => ({ ...row, label: row.label.toUpperCase() }));
});
// @ts-expect-error Required item field missing.
rows.set([{ id: 2 }]);
// @ts-expect-error push returns a length, not the next array.
rows.set((previous) => previous.push({ id: 2, label: 'second' }));
// @ts-expect-error Indexed access must handle an absent row.
rows.peek()[0].label;

const empty = signal([]);
expectTypeOf(empty.get()).toEqualTypeOf<never[]>();
// @ts-expect-error Empty array literals provide no item type.
empty.set([1]);
const ids = signal<number[]>([]);
ids.set((prev) => [...prev, 1]);
expectTypeOf(computed(() => ids.get().map(String))).toEqualTypeOf<
  ReadonlySignal<string[]>
>();
const nested = signal<readonly (readonly number[])[]>([]);
expectTypeOf(nested.get()[0]).toEqualTypeOf<readonly number[] | undefined>();
// @ts-expect-error Nested readonly arrays cannot be mutated.
nested.get()[0]?.push(1);

const pair = signal<readonly [number, string]>([1, 'a']);
expectTypeOf(pair.get()[1]).toEqualTypeOf<string>();
// @ts-expect-error Tuple order must match.
pair.set(['a', 1]);
// @ts-expect-error Tuple length must match.
pair.set([1]);
const exact = signal(['red', 1] as const);
expectTypeOf(untracked(() => exact.get())).toEqualTypeOf<readonly ['red', 1]>();
// @ts-expect-error Const tuple literals must not widen.
exact.set(['blue', 1]);

const optional = signal<readonly Row[] | undefined>(undefined);
optional.set(rows.get());
optional.subscribe((value) => {
  expectTypeOf(value).toEqualTypeOf<readonly Row[] | undefined>();
  // @ts-expect-error A snapshot declared readonly is not mutable.
  value?.pop();
});
const result = computed(() => optional.get()?.map((row) => row.id) ?? []);
expectTypeOf(result).toEqualTypeOf<ReadonlySignal<number[]>>();
// @ts-expect-error Computed results are not writable cells.
result.set([]);

const sources = [signal(1), computed(() => 2)] as const;
createIndexedScope(sources, (value, index) => {
  expectTypeOf(value).toEqualTypeOf<number>();
  expectTypeOf(index).toEqualTypeOf<number>();
});
// @ts-expect-error Values stored in an array are not themselves reactive sources.
createIndexedScope(rows.get(), () => {});
const selection = keyedMembership<readonly string[]>([]);
selection.set((previous) => [...previous, 'a']);
expectTypeOf(selection.members.at('a')).toEqualTypeOf<Source<boolean>>();
// @ts-expect-error Writes must go through selection.set so key cells stay coherent.
selection.source.set(['b']);
// @ts-expect-error Numeric membership keys are not supported.
selection.members.get(0);
// @ts-expect-error The selection must contain strings.
keyedMembership([1, 2]);
