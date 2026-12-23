import {
  batch,
  computed,
  createScope,
  signal,
  subscriptionGroup,
  type ReadonlySignal,
  type Signal,
  type Subscription,
} from '@heroui-native/signals';
import { expectTypeOf } from 'expect-type';

const callback = signal<() => string>(() => 'initial');
callback.set((previous) => () => previous().toUpperCase());
// @ts-expect-error Direct functions run as updaters and would store a string.
callback.set(() => 'replacement');
type Format = (input: number) => string;
const format = signal<Format | null>(null);
format.set(() => (input) => input.toFixed());
format.set(null);
// @ts-expect-error A formatter is not a formatter updater.
format.set((input: number) => input.toFixed());
const flag = signal(false);
expectTypeOf(flag).toEqualTypeOf<Signal<boolean>>();
flag.set((previous) => !previous);
// @ts-expect-error Invalid updater return type.
flag.set(() => 1);
const status = computed(() =>
  flag.get() ? ('on' as const) : ('off' as const)
);
expectTypeOf(status).toEqualTypeOf<ReadonlySignal<'on' | 'off'>>();
const count = signal(1);
const sub = count.subscribe(
  (value, context) => {
    expectTypeOf(value).toEqualTypeOf<number>();
    expectTypeOf(context).toEqualTypeOf<{ key: string }>();
  },
  { key: 'a' }
);
expectTypeOf(sub).toEqualTypeOf<Subscription>();
// @ts-expect-error A handle is not an unsubscribe function.
sub();
// @ts-expect-error Incorrect listener value type.
count.subscribe((value: string) => value.length);
// @ts-expect-error A required second parameter needs a context.
count.subscribe((value, context: string) => context + value);
// @ts-expect-error Context and handler must agree.
count.subscribe((value, context: string) => context + value, 1);
const { get, peek, set } = count;
// @ts-expect-error Detached reads lack a receiver.
get();
// @ts-expect-error Detached peeks lack a receiver.
peek();
// @ts-expect-error Detached writes lack a receiver.
set(1);
const { dispose } = sub;
// @ts-expect-error Disposal requires its receiver.
dispose();
expectTypeOf(batch(() => 42)).toEqualTypeOf<void>();
const group = subscriptionGroup(status, (value, id: number) => {
  expectTypeOf(value).toEqualTypeOf<'on' | 'off'>();
  expectTypeOf(id).toEqualTypeOf<number>();
});
group.add(0);
// @ts-expect-error Wrong group context.
group.add('0');
createScope().run((listen) => {
  listen(
    count,
    (value, key) => {
      expectTypeOf(value).toEqualTypeOf<number>();
      expectTypeOf(key).toEqualTypeOf<string>();
    },
    'row'
  );
  // @ts-expect-error Scoped handlers must receive the source value type.
  listen(count, (value: boolean) => !value);
});
