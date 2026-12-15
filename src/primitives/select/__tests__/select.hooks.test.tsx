jest.mock('../../../helpers/internal/hooks', () => ({}));

import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Fragment, StrictMode, memo } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Root } from '../select';
import { useItemState, useRootState, useStore } from '../select.hooks';

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('useItemState (%s)', (_mode, wrapper) => {
  it('retargets a recycled row with equal initial state and releases subscriptions', async () => {
    let store!: ReturnType<typeof useStore>;
    const commits = createCommitCounter();

    function Option({ value }: { value: string }) {
      store = useStore();
      const state = useItemState({ value, label: value });
      return <Text>{state.isSelected ? value : 'empty'}</Text>;
    }

    const tree = (value?: string) => (
      <Root>
        {value && (
          <Committed id="row" counter={commits}>
            <Option value={value} />
          </Committed>
        )}
      </Root>
    );
    const { rerender } = await render(tree('a'), { wrapper });
    expect(countSubscribers(store.selected.at('a'))).toBe(1);
    await rerender(tree('b'));
    expect(countSubscribers(store.selected.at('a'))).toBe(0);
    expect(countSubscribers(store.selected.at('b'))).toBe(1);

    commits.clear();
    await act(() => store.setValue({ value: 'a', label: 'A' }));
    expect(commits.size).toBe(0);
    await act(() => store.setValue({ value: 'b', label: 'B' }));
    expect(screen.getByText('b')).toBeOnTheScreen();
    expect(commits.ids()).toEqual(['row']);

    await rerender(tree());
    expect(countSubscribers(store.selected.at('b'))).toBe(0);
  });
});

it('publishes label edits to the root without changing membership or losing the snapshot on unrelated renders', async () => {
  let snapshot!: ReturnType<typeof useRootState>;
  let store!: ReturnType<typeof useStore>;
  const commits = createCommitCounter();

  const Read = memo(function Read() {
    store = useStore();
    snapshot = useRootState();
    return null;
  });
  const option = { value: 'a', label: 'A' };
  function Row() {
    useItemState(option);
    return null;
  }
  const children = (
    <>
      <Read />
      <Committed counter={commits} id="a">
        <Row />
      </Committed>
    </>
  );
  const tree = (label: string) => (
    <Root value={{ value: 'a', label }} onValueChange={jest.fn()}>
      {children}
    </Root>
  );
  const { rerender, unmount } = await render(tree('A'));
  const first = snapshot;
  commits.clear();
  await rerender(tree('A'));
  expect(snapshot).toBe(first);
  await rerender(tree('Edited'));
  expect(snapshot.value).toEqual({ ...option, label: 'Edited' });
  expect(commits.size).toBe(0);
  expect(countSubscribers(store.value)).toBe(1);
  await unmount();
  expect(countSubscribers(store.value)).toBe(0);
});
