import { act, render, screen } from '@testing-library/react-native';
import {
  createContext,
  memo,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Text } from 'react-native';
import {
  useControllableSignal,
  useKeyedComputed,
  useKeyedSelection,
  useKeyedSignal,
  useSignal,
  useSignalEffect,
  useSignals,
  useSubscription,
} from '../helpers/internal/hooks/use-signal';
import {
  batch,
  bindAbortSignal,
  computed,
  keyedComputed,
  keyedSelector,
  keyedSignal,
  signal,
  type KeyedSelector,
  type ReadonlySignal,
  type Signal,
} from '../helpers/internal/utils/signal';

/** Render counts per component name, reset per test. */
const renders = new Map<string, number>();
const countRender = (name: string) =>
  renders.set(name, (renders.get(name) ?? 0) + 1);
const rendered = () => [...renders.keys()].sort();
const text = (testID: string) => screen.getByTestId(testID).props.children;

beforeEach(() => renders.clear());

describe('useSignal', () => {
  it('re-renders only when the selected value changes', async () => {
    const state = signal({ count: 0, label: 'a' });
    function Count() {
      countRender('count');
      const count = useSignal(state, (s) => s.count);
      return <Text testID="count">{count}</Text>;
    }
    await render(<Count />);
    renders.clear();

    await act(() => state.set((s) => ({ ...s, label: 'b' })));
    expect(rendered()).toEqual([]);
    await act(() => state.set((s) => ({ ...s, count: 1 })));
    expect(text('count')).toBe(1);
    expect(rendered()).toEqual(['count']);
  });

  it('does not wake a reader of a computed that did not change', async () => {
    const query = signal('a');
    const isEmpty = computed([query], (q) => q.length === 0);
    function Empty() {
      countRender('empty');
      return <Text testID="empty">{String(useSignal(isEmpty))}</Text>;
    }
    await render(<Empty />);
    renders.clear();

    await act(() => query.set('ab'));
    await act(() => query.set('abc'));
    expect(rendered()).toEqual([]);
    await act(() => query.set(''));
    expect(text('empty')).toBe('true');
    expect(rendered()).toEqual(['empty']);
  });

  it('reads a computed over several sources consistently', async () => {
    const price = signal(2);
    const quantity = signal(3);
    const total = computed([price, quantity], (p, q) => p * q);
    function Total() {
      countRender('total');
      return <Text testID="total">{useSignal(total)}</Text>;
    }
    await render(<Total />);
    renders.clear();

    await act(() =>
      batch(() => {
        price.set(4);
        quantity.set(5);
      })
    );
    expect(text('total')).toBe(20);
    expect(renders.get('total')).toBe(1);
  });
});

describe('useSignals', () => {
  it('renders once per batch however many of its sources changed', async () => {
    const a = signal(1);
    const b = signal(2);
    const c = signal(3);
    function Sum() {
      countRender('sum');
      const sum = useSignals([a, b, c], (x, y, z) => x + y + z);
      return <Text testID="sum">{sum}</Text>;
    }
    await render(<Sum />);
    renders.clear();

    await act(() =>
      batch(() => {
        a.set(10);
        b.set(20);
        c.set(30);
      })
    );
    expect(text('sum')).toBe(60);
    expect(renders.get('sum')).toBe(1);
  });
});

describe('keyed hooks', () => {
  it('useKeyedSignal re-renders only the written key', async () => {
    const checked = keyedSignal((_id: number) => false);
    function Row({ id }: { id: number }) {
      countRender(`row-${id}`);
      return (
        <Text testID={`row-${id}`}>{String(useKeyedSignal(checked, id))}</Text>
      );
    }
    await render(
      <>
        {[0, 1, 2].map((id) => (
          <Row key={id} id={id} />
        ))}
      </>
    );
    renders.clear();

    await act(() => checked.set(1, true));
    expect(text('row-1')).toBe('true');
    expect(rendered()).toEqual(['row-1']);
  });

  it('useKeyedComputed re-renders only keys whose value changed', async () => {
    const range = signal({ from: 0, to: 2 });
    const inRange = keyedComputed(
      range,
      (r, day: number) => day >= r.from && day <= r.to,
      (prev, next) => [prev.from, prev.to, next.from, next.to]
    );
    function Day({ day }: { day: number }) {
      countRender(`day-${day}`);
      return (
        <Text testID={`day-${day}`}>
          {String(useKeyedComputed(inRange, day))}
        </Text>
      );
    }
    await render(
      <>
        {[0, 1, 2, 3, 4].map((day) => (
          <Day key={day} day={day} />
        ))}
      </>
    );
    renders.clear();

    // 0..2 -> 0..3: only day 3 enters the range.
    await act(() => range.set({ from: 0, to: 3 }));
    expect(text('day-3')).toBe('true');
    expect(rendered()).toEqual(['day-3']);
  });
});

describe('compound component: store in context', () => {
  type Root = { value: Signal<number>; selection: KeyedSelector<number> };
  const SelectContext = createContext<Root | null>(null);

  function Select({ store, children }: { store: Root; children: ReactNode }) {
    countRender('root');
    return <SelectContext value={store}>{children}</SelectContext>;
  }
  const Item = memo(function Item({ index }: { index: number }) {
    countRender(`item-${index}`);
    const { selection } = useContext(SelectContext)!;
    const isSelected = useKeyedSelection(selection, index);
    return (
      <>
        <Indicator index={index} isSelected={isSelected} />
        <Text testID={`label-${index}`}>{String(isSelected)}</Text>
      </>
    );
  });
  function Indicator({
    index,
    isSelected,
  }: {
    index: number;
    isSelected: boolean;
  }) {
    countRender(`indicator-${index}`);
    return isSelected ? <Text testID={`indicator-${index}`}>✓</Text> : null;
  }

  it('re-renders only the previous and the next item and their parts', async () => {
    const value = signal(0);
    const store: Root = {
      value,
      selection: keyedSelector(value, (v) => v),
    };
    await render(
      <Select store={store}>
        {Array.from({ length: 50 }, (_, index) => (
          <Item key={index} index={index} />
        ))}
      </Select>
    );
    renders.clear();

    await act(() => value.set(7));
    expect(text('label-7')).toBe('true');
    expect(text('label-0')).toBe('false');
    expect(rendered()).toEqual([
      'indicator-0',
      'indicator-7',
      'item-0',
      'item-7',
    ]);
  });

  it('stays controlled: only changed items re-render, and a rejected change reverts', async () => {
    const SelectionContext = createContext<{
      selection: KeyedSelector<number>;
      setValue: (value: number) => void;
    } | null>(null);
    function ControlledSelect({
      value,
      onValueChange,
      children,
    }: {
      value: number;
      onValueChange: (value: number) => void;
      children: ReactNode;
    }) {
      const { store, setValue } = useControllableSignal<number>({
        prop: value,
        onChange: onValueChange,
      });
      const context = useMemo(
        () => ({
          selection: keyedSelector(store, (v) => v),
          setValue,
        }),
        [store, setValue]
      );
      return <SelectionContext value={context}>{children}</SelectionContext>;
    }
    const ControlledItem = memo(function ControlledItem({
      index,
    }: {
      index: number;
    }) {
      countRender(`item-${index}`);
      const { selection } = useContext(SelectionContext)!;
      return (
        <Text testID={`item-${index}`}>
          {String(useKeyedSelection(selection, index))}
        </Text>
      );
    });
    let requestChange: (value: number) => void = () => {};
    let acceptChanges = true;
    function Parent() {
      const [value, setValue] = useState(0);
      const onValueChange = (next: number) => {
        if (acceptChanges) {
          setValue(next);
        }
      };
      const items = Array.from({ length: 20 }, (_, index) => (
        <ControlledItem key={index} index={index} />
      ));
      return (
        <ControlledSelect value={value} onValueChange={onValueChange}>
          <Requester />
          {items}
        </ControlledSelect>
      );
    }
    function Requester() {
      requestChange = useContext(SelectionContext)!.setValue;
      return null;
    }
    await render(<Parent />);
    renders.clear();

    await act(() => requestChange(5));
    expect(text('item-5')).toBe('true');
    expect(rendered()).toEqual(['item-0', 'item-5']);

    acceptChanges = false;
    renders.clear();
    await act(() => requestChange(9));
    // The parent kept 5: nothing moved.
    expect(text('item-5')).toBe('true');
    expect(text('item-9')).toBe('false');
  });
});

describe('useSignalEffect', () => {
  it('reacts to changes without re-rendering, with the latest callback', async () => {
    const value = signal(0);
    const calls: string[] = [];
    function Watcher({ prefix }: { prefix: string }) {
      countRender('watcher');
      useSignalEffect(
        value,
        (v) => v,
        (next, previous) => calls.push(`${prefix}:${previous}->${next}`)
      );
      return null;
    }
    const { rerender } = await render(<Watcher prefix="a" />);
    await act(() => value.set(1));
    await rerender(<Watcher prefix="b" />);
    renders.clear();
    await act(() => value.set(2));

    expect(calls).toEqual(['a:0->1', 'b:1->2']);
    expect(rendered()).toEqual([]);
  });
});

describe('useSubscription (hook form of a ref subscribe)', () => {
  /** A component ref's `subscribe`, as WheelPicker exposes it. */
  const makeRef = (value: ReadonlySignal<number>) => ({
    current: {
      subscribe: ({
        callback,
        signal: abortSignal,
      }: {
        callback: (value: number) => void;
        signal?: AbortSignal;
      }) =>
        bindAbortSignal(
          value.subscribe(() => callback(value.get())),
          abortSignal
        ),
    },
  });

  it('subscribes on mount, uses the latest callback, unsubscribes on unmount', async () => {
    const value = signal(0);
    const ref = makeRef(value);
    const seen: string[] = [];
    function Listener({ tag }: { tag: string }) {
      useSubscription(
        (callback: (v: number) => void) => ref.current.subscribe({ callback }),
        (v: number) => seen.push(`${tag}${v}`),
        [ref]
      );
      return null;
    }
    const { rerender, unmount } = await render(<Listener tag="a" />);
    await act(() => value.set(1));
    await rerender(<Listener tag="b" />);
    await act(() => value.set(2));
    await unmount();
    await act(() => value.set(3));

    expect(seen).toEqual(['a1', 'b2']);
  });

  it('supports one AbortController for several subscriptions', () => {
    const a = signal(0);
    const b = signal(0);
    const seen: string[] = [];
    const controller = new AbortController();
    makeRef(a).current.subscribe({
      callback: (v) => seen.push(`a${v}`),
      signal: controller.signal,
    });
    makeRef(b).current.subscribe({
      callback: (v) => seen.push(`b${v}`),
      signal: controller.signal,
    });
    a.set(1);
    b.set(1);
    controller.abort();
    a.set(2);
    b.set(2);
    expect(seen).toEqual(['a1', 'b1']);
  });
});
