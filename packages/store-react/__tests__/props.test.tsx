import { batch, signal } from '@heroui-native/store-core';
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render } from '@testing-library/react-native';
import { useSyncExternalStore } from 'react';
import { Text } from 'react-native';
import { externalStore, usePropStore, useTracked } from '../src';

it('adapts a core cell for React and removes its subscription on unmount', async () => {
  const count = signal(0);
  const store = externalStore(count);
  function Counter() {
    const value = useSyncExternalStore(store.subscribe, store.get, store.get);
    return <Text>{value}</Text>;
  }
  const view = await render(<Counter />);
  expect(countSubscribers(count)).toBe(1);
  await act(() => count.set(1));
  expect(view.getByText('1')).toBeTruthy();
  await view.unmount();
  expect(countSubscribers(count)).toBe(0);
});

it('updates tracked props in one batch without invoking function props', async () => {
  type Props = { label: string; callback: () => void };
  const first = jest.fn();
  const next = jest.fn();
  const snapshots: Props[] = [];
  function Display(inputs: Props) {
    const store = usePropStore(
      inputs,
      (initial) => {
        const props = {
          label: signal(initial.label),
          callback: signal(initial.callback),
        };
        return { props, store: props };
      },
      batch
    );
    const label = useTracked(() => {
      const value = store.label.get();
      snapshots.push({ label: value, callback: store.callback.get() });
      return value;
    });
    return <Text>{label}</Text>;
  }
  const view = await render(<Display label="a" callback={first} />);
  await view.rerender(<Display label="b" callback={next} />);
  expect(view.getByText('b')).toBeTruthy();
  expect(snapshots).toContainEqual({ label: 'b', callback: next });
  expect(
    snapshots.every(({ label, callback }) =>
      label === 'a' ? callback === first : callback === next
    )
  ).toBe(true);
  expect(first).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
});
