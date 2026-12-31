import { act, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState } from 'react';
import { Committed, createCommitCounter, pressByTestId } from 'test-utils';
import { Item, Root, useStore, type RootProps, type RootRef } from '..';

const isSelected = (testID: string) =>
  screen.getByTestId(testID).props.accessibilityState.checked;

async function setup(props: RootProps = {}) {
  const ref = createRef<RootRef>();
  let store!: ReturnType<typeof useStore>;

  function Probe() {
    store = useStore();
    return null;
  }

  const tree = (next: RootProps) => (
    <Root ref={ref} {...next}>
      <Probe />
      <Item value="a" testID="a" />
      <Item value="b" testID="b" />
    </Root>
  );
  const { rerender } = await render(tree(props));

  return {
    store,
    group: ref.current!,
    update: (next: RootProps) => rerender(tree(next)),
  };
}

it('composes presses within a turn, then forgets rejected requests', async () => {
  const request = jest.fn();
  const { store, group, update } = await setup({
    value: ['a'],
    onValueChange: request,
  });
  const callback = jest.fn();
  group.subscribe({ callback });

  await act(() => {
    store.toggle('b');
    store.toggle('c');
  });
  await act(() => store.toggle('c'));

  expect(request.mock.calls).toEqual([
    [['a', 'b']],
    [['a', 'b', 'c']],
    [['a', 'c']],
  ]);
  expect(group.getValue()).toEqual(['a']);
  expect(callback).not.toHaveBeenCalled();

  await update({ value: ['a', 'c'] });
  expect(callback.mock.calls).toEqual([[['a', 'c'], ['a']]]);
});

it('composes two uncontrolled toggles in one turn', async () => {
  const { store, group } = await setup();

  await act(() => {
    store.toggle('a');
    store.toggle('b');
  });

  expect(group.getValue()).toEqual(['a', 'b']);
});

it('ignores later defaults and clears the selection when control is removed', async () => {
  const { group, update } = await setup({ defaultValue: ['a'] });
  await pressByTestId('b');

  await update({ defaultValue: ['x'] });
  expect(group.getValue()).toEqual(['a', 'b']);

  await update({ value: ['b'] });
  expect(group.getValue()).toEqual(['b']);

  await update({ defaultValue: ['x'] });
  expect(group.getValue()).toEqual([]);
  await pressByTestId('a');
  expect(group.getValue()).toEqual(['a']);
});

it('ignores a programmatic change while the group is disabled', async () => {
  const request = jest.fn();
  const { store, group } = await setup({
    isDisabled: true,
    onValueChange: request,
  });

  await act(() => store.setValue(['a']));

  expect(group.getValue()).toEqual([]);
  expect(request).not.toHaveBeenCalled();
});

it('calls the latest onValueChange', async () => {
  const first = jest.fn();
  const second = jest.fn();
  const { update } = await setup({ onValueChange: first });
  await update({ onValueChange: second });

  await pressByTestId('a');

  expect(first).not.toHaveBeenCalled();
  expect(second.mock.calls).toEqual([[['a']]]);
});

it('commits nothing for an inline controlled array with equal entries', async () => {
  const commits = createCommitCounter();
  const Options = memo(function Options() {
    return (
      <Committed id="options" counter={commits}>
        <Item value="a" testID="a" />
      </Committed>
    );
  });
  const tree = () => (
    <Root value={['a']}>
      <Options />
    </Root>
  );
  const { rerender } = await render(tree());
  commits.clear();

  await rerender(tree());

  expect(commits.size).toBe(0);
});

it('handles an empty value, a shared value, a renamed option and a late one', async () => {
  let change!: (state: { value: string; late: boolean }) => void;
  function Options() {
    const [state, setState] = useState({ value: 'x', late: false });
    change = setState;
    return (
      <>
        <Item value="" testID="empty" />
        <Item value="a" testID="a" />
        <Item value="a" testID="copy" />
        <Item value={state.value} testID="renamed" />
        {state.late && <Item value="late" testID="late" />}
      </>
    );
  }
  await render(
    <Root defaultValue={['late', 'y']}>
      <Options />
    </Root>
  );

  await pressByTestId('empty');
  await pressByTestId('a');
  expect(isSelected('empty')).toBe(true);
  expect(isSelected('copy')).toBe(true);
  expect(isSelected('renamed')).toBe(false);

  await act(() => change({ value: 'y', late: true }));
  expect(isSelected('renamed')).toBe(true);
  expect(isSelected('late')).toBe(true);
});

it('keeps notifying other subscribers when one throws', async () => {
  const { group } = await setup();
  const after = jest.fn();
  group.subscribe({
    callback: () => {
      throw new Error('subscriber failed');
    },
  });
  group.subscribe({ callback: after });

  await expect(pressByTestId('a')).rejects.toThrow('subscriber failed');

  expect(after).toHaveBeenCalledWith(['a'], []);
  expect(isSelected('a')).toBe(true);
});
