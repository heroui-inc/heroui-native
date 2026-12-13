import { computed, signal, subscriptionGroup } from '@heroui-native/store-core';
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render } from '@testing-library/react-native';
import { StrictMode, useEffect } from 'react';
import { Text } from 'react-native';
import { observer, useTracked } from '../src';
it('releases computed, useTracked and observer edges on repeated screen removal', async () => {
  const root = signal(0);
  const select = jest.fn(() => root.get() * 2);
  const derived = computed(select);
  const onValue = jest.fn();
  const Child = observer(() => <Text>{derived.get()}</Text>);
  function Screen() {
    const value = useTracked(() => derived.get());
    useEffect(() => {
      const group = subscriptionGroup(derived, onValue);
      group.add(1);
      return () => group.dispose();
    }, []);
    return (
      <>
        <Text>{value}</Text>
        <Child />
      </>
    );
  }
  for (let i = 0; i < 5; i++) {
    const { unmount } = await render(<Screen />, { wrapper: StrictMode });
    expect(countSubscribers(derived)).toBe(3);
    await act(() => root.set(i * 2 + 1));
    expect(onValue).toHaveBeenCalledTimes(i + 1);
    await unmount();
    for (const node of [root, derived]) {
      expect(node).toMatchObject({ subs: null, subsTail: null });
    }
    select.mockClear();
    root.set(i * 2 + 2);
    expect(select).not.toHaveBeenCalled();
    expect(onValue).toHaveBeenCalledTimes(i + 1);
  }
});
