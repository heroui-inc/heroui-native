import { batch, computed, signal } from '@heroui-native/store-core';
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import React, { StrictMode, useLayoutEffect, useState } from 'react';
import { Text } from 'react-native';
import { observer } from '../src';

it('uses one React store hook for ten fields and reuses the input links', async () => {
  const cells = Array.from({ length: 10 }, () => signal(0));
  const storeHook = jest.spyOn(React, 'useSyncExternalStore');
  let renders = 0;
  const Row = observer(function Row() {
    renders++;
    const sum = cells.reduce((acc, cell) => acc + cell.get(), 0);
    return <Text>{sum}</Text>;
  });
  try {
    const { unmount } = await render(<Row />);
    const links = cells.map(
      (cell) => (cell as unknown as { subs: unknown }).subs
    );
    expect(links.every(Boolean)).toBe(true);
    expect(storeHook).toHaveBeenCalledTimes(1);
    await act(() => batch(() => cells.forEach((cell) => cell.set(1))));
    expect(screen.getByText('10')).toBeTruthy();
    expect(renders).toBe(2);
    expect(storeHook).toHaveBeenCalledTimes(2);
    cells.forEach((cell, i) => {
      expect((cell as unknown as { subs: unknown }).subs).toBe(links[i]);
    });
    await unmount();
    expect(cells.some(countSubscribers)).toBe(false);
  } finally {
    storeHook.mockRestore();
  }
});

it('tracks conditional and repeated reads, not peek, and can render hooks', async () => {
  const left = signal(1);
  const right = signal(1);
  const ignored = signal(0);
  const twice = computed(() => right.get() * 2);
  const Row = observer(function Row({ first }: { first: boolean }) {
    const [prefix] = useState('value');
    const value = first ? left.get() + left.get() : twice.get();
    return <Text>{`${prefix}:${value}:${ignored.peek()}`}</Text>;
  });
  const { rerender, unmount } = await render(<Row first />, {
    wrapper: StrictMode,
  });
  expect(countSubscribers(left)).toBe(1);
  expect(countSubscribers(ignored)).toBe(0);
  await rerender(<Row first={false} />);
  expect(countSubscribers(left)).toBe(0);
  await act(() => right.set(3));
  expect(screen.getByText('value:6:0')).toBeTruthy();
  await unmount();
  expect(countSubscribers(right)).toBe(0);
});

it('catches a layout write before React installs the subscription', async () => {
  const cell = signal(1);
  const Row = observer(function Row() {
    useLayoutEffect(() => cell.set(2), []);
    return <Text>{cell.get()}</Text>;
  });
  await render(<Row />);
  expect(screen.getByText('2')).toBeTruthy();
});
