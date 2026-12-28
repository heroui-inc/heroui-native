import { act, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Item, Root, useStore, type RootProps, type RootRef } from '..';

async function setup(props: RootProps = {}) {
  const ref = createRef<RootRef>();
  let store!: ReturnType<typeof useStore>;

  function Probe() {
    store = useStore();
    return null;
  }

  await render(
    <Root ref={ref} {...props}>
      <Probe />
      <Item value="b" testID="b" />
    </Root>
  );

  return { store, group: ref.current! };
}

it('composes same-tick requests and forgets rejected changes by the next turn', async () => {
  const request = jest.fn();
  const { store, group } = await setup({ value: 'a', onValueChange: request });
  const callback = jest.fn();
  group.subscribe({ callback });

  await act(() => {
    store.setValue('b');
    store.setValue('b');
    store.setValue('a');
    store.setValue('c');
  });
  await act(() => store.setValue('c'));

  expect(request.mock.calls).toEqual([['b'], ['a'], ['c'], ['c']]);
  expect(callback).not.toHaveBeenCalled();
  expect(group.getValue()).toBe('a');
});

it('supports replacing a listener during a change', async () => {
  const { store, group } = await setup();
  const next = jest.fn();
  const once = jest.fn(() => {
    stop();
    group.subscribe({ callback: next });
  });
  const stop = group.subscribe({ callback: once });

  await act(() => {
    store.setValue('a');
    store.setValue('b');
  });
  expect(once.mock.calls).toHaveLength(1);
  expect(next.mock.calls).toEqual([['b', 'a']]);
});

it('updates rows and other listeners when a subscriber throws', async () => {
  const { store, group } = await setup({ defaultValue: 'a' });
  const callback = jest.fn();
  group.subscribe({
    callback: () => {
      throw new Error('analytics failed');
    },
  });
  group.subscribe({ callback });

  await act(() => {
    expect(() => store.setValue('b')).toThrow('analytics failed');
  });

  expect(callback).toHaveBeenCalledWith('b', 'a');
  expect(screen.getByTestId('b')).toBeChecked();
});
