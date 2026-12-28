jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import Input from '../input';
import type { InputRef } from '../input.types';

it('preserves edits across attaching, removing and reattaching a ref', async () => {
  const ref = createRef<InputRef>();
  const { rerender } = await render(<Input testID="field" />);
  const input = screen.getByTestId('field');

  await fireEvent.changeText(input, 'first');
  await rerender(<Input testID="field" ref={ref} />);
  const node = ref.current!;
  expect(node.getValue()).toBe('first');

  await rerender(<Input testID="field" />);
  expect(ref.current).toBeNull();
  await fireEvent.changeText(input, 'second');
  await rerender(<Input testID="field" ref={ref} />);
  expect(ref.current).toBe(node);
  expect(node.getValue()).toBe('second');

  await act(() => node.clear());
  expect(node.getValue()).toBe('');
});

it('only seeds once and clears the native field when control is released', async () => {
  const ref = createRef<InputRef>();
  const callback = jest.fn();
  const tree = (defaultValue: string, value?: string) => (
    <Input ref={ref} testID="field" defaultValue={defaultValue} value={value} />
  );

  const { rerender } = await render(tree('seed'));
  const input = screen.getByTestId('field');
  ref.current!.subscribe({ callback });

  await fireEvent.changeText(input, 'edit');
  await rerender(tree('other'));
  expect(input.props.defaultValue).toBe('seed');
  expect(ref.current!.getValue()).toBe('edit');

  await rerender(tree('other', 'owned'));
  await fireEvent.changeText(input, 'rejected');
  expect(ref.current!.getValue()).toBe('owned');
  const clear = jest.spyOn(ref.current!, 'clear');
  await rerender(tree('other'));
  expect(clear).toHaveBeenCalledTimes(1);
  expect(ref.current!.getValue()).toBe('');

  await fireEvent.changeText(input, 'new');
  expect(callback.mock.calls).toEqual([
    ['edit', 'seed'],
    ['owned', 'edit'],
    ['', 'owned'],
    ['new', ''],
  ]);
});

it('delivers same-tick changes in order and ignores aborted or disposed listeners', async () => {
  const ref = createRef<InputRef>();
  const first = jest.fn();
  const current = jest.fn();
  const callback = jest.fn();
  const cancelled = jest.fn();
  const controller = new AbortController();
  controller.abort();

  const { rerender } = await render(
    <Input ref={ref} onChangeText={first} testID="field" />
  );
  const node = ref.current!;
  node.subscribe({ callback: cancelled, signal: controller.signal });
  const stop = node.subscribe({
    callback: (next, previous) => {
      callback(next, previous);
      stop();
      node.subscribe({ callback });
    },
  });

  await rerender(<Input ref={ref} onChangeText={current} testID="field" />);
  const change = screen.getByTestId('field').props.onChangeText;
  await act(() => {
    change('x');
    change('xy');
    change('xy');
    node.clear();
    node.clear();
  });
  expect(first).not.toHaveBeenCalled();
  expect(current.mock.calls).toEqual([['x'], ['xy'], ['xy']]);
  expect(cancelled).not.toHaveBeenCalled();
  expect(callback.mock.calls).toEqual([
    ['x', ''],
    ['xy', 'x'],
    ['', 'xy'],
  ]);
});

it('publishes the accepted edit to other listeners if one throws', async () => {
  const ref = createRef<InputRef>();
  const after = jest.fn();
  await render(<Input ref={ref} testID="field" />);
  ref.current!.subscribe({
    callback: () => {
      throw new Error('listener failed');
    },
  });
  ref.current!.subscribe({ callback: after });

  await expect(
    fireEvent.changeText(screen.getByTestId('field'), 'a')
  ).rejects.toThrow('listener failed');
  expect(after).toHaveBeenCalledWith('a', '');
  expect(ref.current!.getValue()).toBe('a');
});

it('preserves callback ref cleanup and native identity through ref replacement', async () => {
  const cleanup = jest.fn();
  const attach = jest.fn((_node: InputRef | null) => cleanup);
  const ref = createRef<InputRef>();
  const { rerender, unmount } = await render(<Input ref={attach} />);
  const node = attach.mock.calls[0]![0]!;

  await rerender(<Input ref={ref} />);
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(ref.current).toBe(node);
  expect(node.getValue()).toBe('');
  await unmount();
  expect(ref.current).toBeNull();
});
