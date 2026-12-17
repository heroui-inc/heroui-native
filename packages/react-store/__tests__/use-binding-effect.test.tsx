import { signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { render } from '@testing-library/react-native';
import { StrictMode } from 'react';
import { useBindingEffect } from '../src';

it('owns subscriptions across commits, source changes and releases', async () => {
  const a = signal('a');
  const b = signal('b');
  const error = signal(false);
  const dependencies = { error };
  const target = {
    sync: jest.fn(() => true),
    publish: jest.fn(),
    commit: jest.fn(),
  };
  const listen = jest.spyOn(a, 'subscribe');
  function Field({ source }: { source?: typeof a }) {
    useBindingEffect(target, { bind: source }, dependencies, undefined);
    return null;
  }
  const { rerender, unmount } = await render(<Field source={a} />, {
    wrapper: StrictMode,
  });
  const initial = listen.mock.calls.length;
  await rerender(<Field source={a} />);
  expect(listen).toHaveBeenCalledTimes(initial);
  expect(countSubscribers(a)).toBe(1);
  expect(countSubscribers(error)).toBe(1);
  await rerender(<Field source={b} />);
  expect(countSubscribers(a)).toBe(0);
  expect(countSubscribers(b)).toBe(1);
  a.set('stale');
  b.set('edit');
  error.set(true);
  expect(target.publish.mock.calls).toEqual([['edit']]);
  expect(target.sync).toHaveBeenCalledTimes(2);
  await rerender(<Field />);
  expect(countSubscribers(b)).toBe(0);
  expect(countSubscribers(error)).toBe(0);
  await rerender(<Field source={a} />);
  await unmount();
  expect(countSubscribers(a)).toBe(0);
  expect(countSubscribers(error)).toBe(0);
});

it('releases the primary subscription if the second subscription fails', async () => {
  const source = signal('a');
  const broken = {
    subscribe(): never {
      throw new Error('broken subscription');
    },
  };
  const target = { sync: () => false, publish: jest.fn(), commit: jest.fn() };
  function Field() {
    useBindingEffect(target, { bind: source }, { broken }, undefined);
    return null;
  }
  await expect(render(<Field />)).rejects.toThrow('broken subscription');
  expect(countSubscribers(source)).toBe(0);
});
