import { computed, signal } from '@heroui-native/store-core';
import { countSubscribers } from '@heroui-native/store-core/testing';
import { render } from '@testing-library/react-native';
import { StrictMode } from 'react';
import { useScopeEffect } from '../src';
it('replaces committed React ownership and detaches across repeated unmounts', async () => {
  const root = signal(0);
  const derived = computed(() => root.get() + 1);
  const calls = jest.fn();
  function Screen({ id }: { id: string }) {
    useScopeEffect((listen) => listen(derived, calls, id));
    return null;
  }
  for (let i = 0; i < 3; i++) {
    const { rerender, unmount } = await render(<Screen id="old" />, {
      wrapper: StrictMode,
    });
    await rerender(<Screen id="current" />);
    root.set(i * 2 + 1);
    expect(calls).toHaveBeenLastCalledWith(i * 2 + 2, 'current');
    await unmount();
    expect(countSubscribers(root)).toBe(0);
    root.set(i * 2 + 2);
    expect(calls).toHaveBeenCalledTimes(i + 1);
  }
});
