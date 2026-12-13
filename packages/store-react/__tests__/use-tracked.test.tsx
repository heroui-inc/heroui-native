import { signal } from '@heroui-native/store-core';
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { StrictMode, useLayoutEffect } from 'react';
import { Text } from 'react-native';
import { useTracked } from '../src';

it('keeps the same live node and subscription across inline prop changes', async () => {
  const left = signal(2);
  const right = signal(4);
  function Row({ factor }: { factor: number }) {
    const n = useTracked(() => left.get() * factor + right.get());
    return <Text>{n}</Text>;
  }
  const { rerender, unmount } = await render(<Row factor={1} />, {
    wrapper: StrictMode,
  });
  // Count alone would miss a detach/recreate cycle with the same final count.
  const input = left as typeof left & { subs: { sub: { subs: unknown } } };
  const edge = input.subs;
  const subscription = edge.sub.subs;
  expect(subscription).toBeTruthy();
  for (let factor = 2; factor <= 10; factor++) {
    await rerender(<Row factor={factor} />);
    expect(screen.getByText(String(2 * factor + 4))).toBeTruthy();
    expect(input.subs).toBe(edge);
    expect(input.subs.sub.subs).toBe(subscription);
  }
  await act(() => left.set(3));
  expect(screen.getByText('34')).toBeTruthy();
  expect(input.subs.sub.subs).toBe(subscription);
  await unmount();
  expect(countSubscribers(left)).toBe(0);
  expect(countSubscribers(right)).toBe(0);
});

it('relinks equal-valued branches and applies the latest inline comparator', async () => {
  const a = signal(1);
  const b = signal(1);
  const commits: { value: number }[] = [];
  function Row({ left, parity }: { left: boolean; parity: boolean }) {
    const item = useTracked(
      () => ({ value: (left ? a : b).get() }),
      (x, y) => (parity ? x.value % 2 === y.value % 2 : x.value === y.value)
    );
    useLayoutEffect(() => {
      commits.push(item);
    });
    return <Text>{item.value}</Text>;
  }
  const { rerender } = await render(<Row left parity />);
  await rerender(<Row left={false} parity />);
  expect(commits[1]).toBe(commits[0]);
  expect(countSubscribers(a)).toBe(0);
  expect(countSubscribers(b)).toBe(1);
  await act(() => {
    a.set(9);
    b.set(3);
  });
  expect(commits).toHaveLength(2);
  await rerender(<Row left={false} parity={false} />);
  expect(screen.getByText('3')).toBeTruthy();
  await act(() => b.set(5));
  expect(screen.getByText('5')).toBeTruthy();
});
