import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import {
  SearchField,
  type SearchFieldRef,
} from '../../../../test-utils/search-field';

const input = () => screen.getByLabelText('Search');
const clear = () => screen.queryByLabelText('Clear search');

it('retains child defaults, restores remounted inputs and isolates sibling fields', async () => {
  const left = createRef<SearchFieldRef>();
  const right = createRef<SearchFieldRef>();
  const cleanup = jest.fn();
  const attach = jest.fn(() => cleanup);
  const tree = (mounted: boolean) => (
    <>
      <SearchField ref={left}>
        {mounted && <SearchField.Input ref={attach} defaultValue="legacy" />}
        <SearchField.ClearButton />
      </SearchField>
      <SearchField ref={right} defaultValue="root">
        <SearchField.Input accessibilityLabel="Other" defaultValue="child" />
      </SearchField>
    </>
  );
  const { rerender } = await render(tree(true));
  expect(left.current!.getValue()).toBe('legacy');
  expect(screen.getByLabelText('Other').props.defaultValue).toBe('root');
  await fireEvent.changeText(input(), 'new');
  await rerender(tree(false));
  expect(cleanup).toHaveBeenCalledTimes(1);
  await rerender(tree(true));
  expect(input().props.defaultValue).toBe('new');
  await fireEvent.press(clear()!);
  expect(left.current!.getValue()).toBe('');
  expect(right.current!.getValue()).toBe('root');
});

it('skips pre-aborted listeners and safely stops active subscriptions twice', async () => {
  const ref = createRef<SearchFieldRef>();
  await render(
    <SearchField ref={ref}>
      <SearchField.Input />
    </SearchField>
  );
  const controller = new AbortController();
  const callback = jest.fn();
  const options = { callback, signal: controller.signal };
  const stop = ref.current!.subscribe(options);
  await fireEvent.changeText(input(), 'first');
  controller.abort();
  stop();
  stop();
  const stopAborted = ref.current!.subscribe(options);
  await fireEvent.changeText(input(), 'second');
  stopAborted();
  expect(callback.mock.calls).toEqual([['first', '']]);
});

it('tracks changes in order when a listener replaces itself during an edit', async () => {
  const ref = createRef<SearchFieldRef>();
  const callback = jest.fn();
  await render(
    <SearchField ref={ref}>
      <SearchField.Input />
    </SearchField>
  );

  const node = ref.current!;
  const stop = node.subscribe({
    callback(next, previous) {
      callback(next, previous);
      stop();
      node.subscribe({ callback });
    },
  });
  const change = input().props.onChangeText;
  await act(() => {
    change('a');
    change('ab');
    change('ab');
    change('');
  });
  expect(callback.mock.calls).toEqual([
    ['a', ''],
    ['ab', 'a'],
    ['', 'ab'],
  ]);
});

it('delivers accepted text to the remaining listeners when one throws', async () => {
  const ref = createRef<SearchFieldRef>();
  const after = jest.fn();
  await render(
    <SearchField ref={ref}>
      <SearchField.Input />
    </SearchField>
  );
  ref.current!.subscribe({
    callback: () => {
      throw new Error('listener failed');
    },
  });
  ref.current!.subscribe({ callback: after });

  await expect(fireEvent.changeText(input(), 'a')).rejects.toThrow(
    'listener failed'
  );
  expect(after).toHaveBeenCalledWith('a', '');
  expect(ref.current!.getValue()).toBe('a');
});

it('keeps the same query across unrelated renders and adopts controlled text', async () => {
  const ref = createRef<SearchFieldRef>();
  const tree = (defaultValue: string, value?: string) => (
    <SearchField ref={ref} value={value} defaultValue={defaultValue}>
      <SearchField.Input />
      <SearchField.ClearButton />
    </SearchField>
  );

  const { rerender } = await render(tree('initial'));
  const callback = jest.fn();
  ref.current!.subscribe({ callback });
  await fireEvent.changeText(input(), 'edited');
  await rerender(tree('ignored'));
  expect(ref.current!.getValue()).toBe('edited');
  await rerender(tree('ignored', 'controlled'));
  expect(input().props.value).toBe('controlled');
  await rerender(tree('ignored', ''));
  expect(clear()).toBeNull();
  expect(callback.mock.calls).toEqual([
    ['edited', 'initial'],
    ['controlled', 'edited'],
    ['', 'controlled'],
  ]);
});

it('clears a replacement input when releasing control and reconnects native edits', async () => {
  const ref = createRef<SearchFieldRef>();
  const callback = jest.fn();
  const tree = (value?: string) => (
    <SearchField ref={ref} value={value}>
      <SearchField.Input
        key={value === undefined ? 'free' : 'owned'}
        defaultValue="legacy"
      />
      <SearchField.ClearButton />
    </SearchField>
  );
  const { rerender } = await render(tree('owned'));
  ref.current!.subscribe({ callback });

  await rerender(tree());
  expect(input().props.defaultValue).toBe('');
  expect(clear()).toBeNull();
  await fireEvent.changeText(input(), 'new');
  await fireEvent.press(clear()!);
  expect(callback.mock.calls).toEqual([
    ['', 'owned'],
    ['new', ''],
    ['', 'new'],
  ]);
});
