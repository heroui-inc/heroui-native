import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Fragment, memo, StrictMode } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Root } from '..';
import { useItemState, useRootState, useStore } from '../tag-group.hooks';

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('useItemState (%s)', (_mode, wrapper) => {
  it('commits only changed keys and releases each subscription', async () => {
    const commits = createCommitCounter();
    let store!: ReturnType<typeof useStore>;

    function Row({ value }: { value: string }) {
      store = useStore();
      const state = useItemState(value);
      return <Text>{state.isSelected ? value : '-'}</Text>;
    }

    const rows = ['a', 'b', 'c'].map((value) => (
      <Committed key={value} id={value} counter={commits}>
        <Row value={value} />
      </Committed>
    ));

    const { rerender, unmount } = await render(
      <Root selectionMode="single" defaultValue="a">
        {rows}
      </Root>,
      { wrapper }
    );
    expect(countSubscribers(store.selected.at('a'))).toBe(1);
    commits.clear();

    await act(() => store.setValue('b'));
    expect(commits.ids()).toEqual(['a', 'b']);
    expect(screen.getByText('b')).toBeOnTheScreen();

    commits.clear();
    await rerender(
      <Root selectionMode="single" onValueChange={jest.fn()}>
        {rows}
      </Root>
    );
    expect(commits.size).toBe(0);

    await rerender(
      <Root selectionMode="single" isInvalid>
        {rows}
      </Root>
    );
    expect(commits.ids()).toEqual(['a', 'b', 'c']);

    await rerender(
      <Root selectionMode="single" isInvalid>
        {rows.slice(1)}
      </Root>
    );
    expect(countSubscribers(store.selected.at('a'))).toBe(0);
    await unmount();
    expect(countSubscribers(store.selected.at('b'))).toBe(0);
    expect(countSubscribers(store.selected.at('c'))).toBe(0);
    expect(countSubscribers(store.config)).toBe(0);
  });

  it('retargets a recycled row even when both tags start unselected', async () => {
    let store!: ReturnType<typeof useStore>;

    function Row({ value }: { value: string }) {
      store = useStore();
      const state = useItemState(value);
      return <Text>{state.isSelected ? 'on' : 'off'}</Text>;
    }

    const tree = (value: string) => (
      <Root selectionMode="single">
        <Row value={value} />
      </Root>
    );
    const { rerender } = await render(tree('a'), { wrapper });
    await rerender(tree('b'));

    expect(countSubscribers(store.selected.at('a'))).toBe(0);
    expect(countSubscribers(store.selected.at('b'))).toBe(1);
    expect(countSubscribers(store.disabled.at('a'))).toBe(0);
    expect(countSubscribers(store.disabled.at('b'))).toBe(1);
    await act(() => store.setValue('a'));
    expect(screen.getByText('off')).toBeOnTheScreen();

    await act(() => store.setValue('b'));
    expect(screen.getByText('on')).toBeOnTheScreen();
  });
});

it('keeps the root snapshot and action stable across callback changes', async () => {
  let state!: ReturnType<typeof useRootState>;
  const Probe = memo(function Probe() {
    state = useRootState();
    return null;
  });
  const first = jest.fn();
  const second = jest.fn();

  const { rerender } = await render(
    <Root selectionMode="single" onValueChange={first}>
      <Probe />
    </Root>
  );
  const initial = state;
  await rerender(
    <Root selectionMode="single" onValueChange={second}>
      <Probe />
    </Root>
  );
  expect(state).toBe(initial);

  await act(() => initial.onValueChange(''));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith('');
  expect(state).toEqual({
    isDisabled: false,
    isInvalid: false,
    selectionMode: 'single',
    isRequired: false,
    disabledValues: [],
    value: '',
    onValueChange: initial.onValueChange,
  });
});
