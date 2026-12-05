/**
 * Edge cases of the signal hooks: `useControllableSignal` on its own, and
 * the subscription hooks under StrictMode.
 */
import { act, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { countSubscribers, renderModes } from 'test-utils';
import {
  keyedSelector,
  signal,
  type ReadonlySignal,
  type Signal,
} from '../../utils/signal';
import {
  useControllableSignal,
  useKeyedSelection,
  useSignal,
  useSignalEffect,
  useSignals,
} from '../use-signal';

// --------------------------------------------------
// useControllableSignal
// --------------------------------------------------

type Controls = {
  setValue: (next: number | ((latest: number | undefined) => number)) => void;
  store: ReadonlySignal<number | undefined>;
};

/** Shows the store value; hands `setValue` and the store to the test. */
function Controllable({
  prop,
  defaultProp,
  onChange,
  optimistic,
  controls,
}: {
  prop?: number;
  defaultProp?: number;
  onChange?: (value: number) => void;
  optimistic?: boolean;
  controls: Partial<Controls>;
}) {
  const { store, setValue } = useControllableSignal<number>({
    prop,
    defaultProp,
    onChange,
    optimistic,
  });
  controls.setValue = setValue;
  controls.store = store;
  const value = useSignal(store);
  return <Text testID="value">{String(value)}</Text>;
}

const shown = () => screen.getByTestId('value').props.children;

describe.each(renderModes)('useControllableSignal, %s', (_mode, renderIn) => {
  it('uncontrolled: writes the store and reports each change', async () => {
    const controls: Partial<Controls> = {};
    const onChange = jest.fn();
    await renderIn(
      <Controllable defaultProp={1} onChange={onChange} controls={controls} />
    );

    await act(() => controls.setValue!(2));

    expect(shown()).toBe('2');
    expect(onChange.mock.calls).toEqual([[2]]);
  });

  it('reports nothing for a value equal to the latest one', async () => {
    const controls: Partial<Controls> = {};
    const onChange = jest.fn();
    await renderIn(
      <Controllable defaultProp={1} onChange={onChange} controls={controls} />
    );

    await act(() => controls.setValue!(1));
    await act(() => controls.setValue!((latest) => latest!));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('controlled: shows only the accepted prop', async () => {
    const controls: Partial<Controls> = {};
    function Parent({ accept }: { accept: boolean }) {
      const [value, setValue] = useState(1);
      return (
        <Controllable
          prop={value}
          onChange={(next) => accept && setValue(next)}
          controls={controls}
        />
      );
    }
    const { rerender } = await renderIn(<Parent accept={false} />);

    await act(() => controls.setValue!(2));
    expect(shown()).toBe('1');

    await rerender(<Parent accept />);
    await act(() => controls.setValue!(3));
    expect(shown()).toBe('3');
  });

  it('composes updaters in one tick before the parent accepts', async () => {
    const controls: Partial<Controls> = {};
    const onChange = jest.fn();
    function Parent() {
      const [value, setValue] = useState(0);
      return (
        <Controllable
          prop={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          controls={controls}
        />
      );
    }
    await renderIn(<Parent />);

    await act(() => {
      controls.setValue!((latest) => latest! + 1);
      controls.setValue!((latest) => latest! + 1);
    });

    expect(onChange.mock.calls).toEqual([[1], [2]]);
    expect(shown()).toBe('2');
  });

  it('bases the next update on the accepted value after a rejection', async () => {
    const controls: Partial<Controls> = {};
    const onChange = jest.fn();
    await renderIn(
      <Controllable prop={5} onChange={onChange} controls={controls} />
    );

    await act(() => controls.setValue!((latest) => latest! + 1));
    await act(() => controls.setValue!((latest) => latest! + 1));

    // Both updates started from the accepted 5, not from the rejected 6.
    expect(onChange.mock.calls).toEqual([[6], [6]]);
  });

  it('resets to undefined when it switches from controlled to uncontrolled', async () => {
    const controls: Partial<Controls> = {};
    const { rerender } = await renderIn(
      <Controllable prop={4} controls={controls} />
    );
    expect(shown()).toBe('4');

    await rerender(<Controllable controls={controls} />);

    expect(shown()).toBe('undefined');
    await act(() => controls.setValue!(7));
    expect(shown()).toBe('7');
  });

  it('follows a prop that appears after mount', async () => {
    const controls: Partial<Controls> = {};
    const { rerender } = await renderIn(
      <Controllable defaultProp={1} controls={controls} />
    );

    await rerender(<Controllable prop={9} controls={controls} />);

    expect(shown()).toBe('9');
  });

  it('calls the latest onChange', async () => {
    const controls: Partial<Controls> = {};
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = await renderIn(
      <Controllable defaultProp={0} onChange={first} controls={controls} />
    );

    await rerender(
      <Controllable defaultProp={0} onChange={second} controls={controls} />
    );
    await act(() => controls.setValue!(1));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(1);
  });

  it('optimistic: shows a request at once and reverts it when rejected', async () => {
    const controls: Partial<Controls> = {};
    const seen: Array<number | undefined> = [];
    await renderIn(
      <Controllable
        prop={1}
        optimistic
        onChange={() => seen.push(controls.store!.get())}
        controls={controls}
      />
    );

    await act(() => controls.setValue!(2));

    // The store held the request when onChange ran, then went back to the
    // accepted prop after the commit.
    expect(seen).toEqual([2]);
    expect(shown()).toBe('1');
  });
});

// --------------------------------------------------
// Subscription hooks under StrictMode
// --------------------------------------------------

describe.each(renderModes)('subscription hooks, %s', (_mode, renderIn) => {
  it('useSignal subscribes once and releases on unmount', async () => {
    const source = signal(0);
    function Reader() {
      return <Text testID="value">{useSignal(source)}</Text>;
    }
    const { unmount } = await renderIn(<Reader />);
    expect(countSubscribers(source)).toBe(1);

    await act(() => source.set(1));
    expect(shown()).toBe(1);

    await unmount();
    expect(countSubscribers(source)).toBe(0);
  });

  it('useSignals links each source once and releases on unmount', async () => {
    const a: Signal<number> = signal(1);
    const b: Signal<number> = signal(2);
    function Sum() {
      const total = useSignals([a, b], (x, y) => x + y);
      return <Text testID="value">{total}</Text>;
    }
    const { unmount } = await renderIn(<Sum />);
    expect([countSubscribers(a), countSubscribers(b)]).toEqual([1, 1]);

    await act(() => b.set(5));
    expect(shown()).toBe(6);

    await unmount();
    expect([countSubscribers(a), countSubscribers(b)]).toEqual([0, 0]);
  });

  it('useKeyedSelection subscribes its key once and stops following the source after unmount', async () => {
    const selected = signal('a');
    const selector = keyedSelector(selected, (key) => key);
    function Row({ id }: { id: string }) {
      return (
        <Text testID={`row-${id}`}>
          {String(useKeyedSelection(selector, id))}
        </Text>
      );
    }
    const { unmount } = await renderIn(
      <>
        <Row id="a" />
        <Row id="b" />
      </>
    );
    expect(countSubscribers(selector.at('a'))).toBe(1);
    expect(countSubscribers(selected)).toBe(1);

    await unmount();
    expect(countSubscribers(selector.at('a'))).toBe(0);
    expect(countSubscribers(selected)).toBe(0);
  });

  it('useSignalEffect runs once per change', async () => {
    const source = signal(0);
    const listener = jest.fn();
    function Effect() {
      useSignalEffect(source, (value) => value, listener);
      return null;
    }
    await renderIn(<Effect />);

    await act(() => source.set(1));
    await act(() => source.set(2));

    expect(listener.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
  });
});
