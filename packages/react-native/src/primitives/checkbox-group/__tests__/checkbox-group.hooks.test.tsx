import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Fragment, memo, StrictMode } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Root } from '..';
import { useItemState, useRootState, useStore } from '../checkbox-group.hooks';

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('useItemState (%s)', (_mode, wrapper) => {
  it('commits only changed options and releases each subscription', async () => {
    const commits = createCommitCounter();
    let store!: ReturnType<typeof useStore>;

    function Row({ value }: { value: string }) {
      store = useStore();
      const state = useItemState(value);
      return <Text testID={value}>{state.isSelected ? 'on' : 'off'}</Text>;
    }

    const rows = ['a', 'b', 'c'].map((value) => (
      <Committed key={value} id={value} counter={commits}>
        <Row value={value} />
      </Committed>
    ));

    const { rerender, unmount } = await render(
      <Root defaultValue={['a']}>{rows}</Root>,
      { wrapper }
    );
    expect(countSubscribers(store.selected.at('a'))).toBe(1);
    commits.clear();

    await act(() => store.toggle('b'));
    expect(commits.ids()).toEqual(['b']);
    expect(screen.getByTestId('b')).toHaveTextContent('on');

    commits.clear();
    await act(() => store.setValue(['b', 'c']));
    expect(commits.ids()).toEqual(['a', 'c']);

    commits.clear();
    await rerender(<Root onValueChange={jest.fn()}>{rows}</Root>);
    expect(commits.size).toBe(0);
    await rerender(<Root isInvalid>{rows}</Root>);
    expect(commits.ids()).toEqual(['a', 'b', 'c']);

    await unmount();
    for (const key of ['a', 'b', 'c']) {
      expect(countSubscribers(store.selected.at(key))).toBe(0);
    }
    expect(countSubscribers(store.config)).toBe(0);
  });

  it('retargets a recycled row even when both options start unselected', async () => {
    let store!: ReturnType<typeof useStore>;

    function Row({ value }: { value: string }) {
      store = useStore();
      return <Text>{useItemState(value).isSelected ? 'on' : 'off'}</Text>;
    }

    const tree = (value: string) => (
      <Root>
        <Row value={value} />
      </Root>
    );
    const { rerender } = await render(tree('a'), { wrapper });
    await rerender(tree('b'));

    expect(countSubscribers(store.selected.at('a'))).toBe(0);
    expect(countSubscribers(store.selected.at('b'))).toBe(1);

    await act(() => store.toggle('a'));
    expect(screen.getByText('off')).toBeOnTheScreen();
    await act(() => store.toggle('b'));
    expect(screen.getByText('on')).toBeOnTheScreen();
  });
});

it('sets an option to a given state, and does nothing when it is already there', async () => {
  const request = jest.fn();
  let store!: ReturnType<typeof useStore>;
  function Probe() {
    store = useStore();
    return null;
  }
  await render(
    <Root defaultValue={['a']} onValueChange={request}>
      <Probe />
    </Root>
  );

  await act(() => {
    store.toggle('a', true);
    store.toggle('b', false);
  });
  expect(request).not.toHaveBeenCalled();

  await act(() => {
    store.toggle('a', false);
    store.toggle('b', true);
  });
  expect(request.mock.calls).toEqual([[[]], [['b']]]);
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
    <Root onValueChange={first}>
      <Probe />
    </Root>
  );
  const initial = state;
  await rerender(
    <Root onValueChange={second}>
      <Probe />
    </Root>
  );
  expect(state).toBe(initial);

  await act(() => initial.onValueChange(['']));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith(['']);
  expect(state).toEqual({
    isDisabled: false,
    isInvalid: false,
    isRequired: false,
    variant: undefined,
    value: [''],
    onValueChange: initial.onValueChange,
  });
});

it('throws outside a CheckboxGroup', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  function Probe() {
    useStore();
    return null;
  }
  await expect(render(<Probe />)).rejects.toThrow('CheckboxGroup');
  error.mockRestore();
});
