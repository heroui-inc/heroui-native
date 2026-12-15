jest.mock('../../../helpers/internal/hooks', () => ({}));

import { act, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { pressByTestId } from 'test-utils';
import { Item, Root } from '../select';
import { useStore } from '../select.hooks';
import type { RootRef, SelectOption } from '../select.types';

const apple = { value: 'a', label: 'Apple' };
const berry = { value: 'b', label: 'Berry' };
const pear = { value: 'c', label: 'Pear' };

it('initializes once and normalizes mode changes and a removed controlled value', async () => {
  const ref = createRef<RootRef>();
  const { rerender } = await render(
    <Root ref={ref} selectionMode="multiple" defaultValue={[apple, berry]} />
  );
  const callback = jest.fn();
  ref.current!.subscribe({ callback });

  await rerender(
    <Root ref={ref} selectionMode="multiple" defaultValue={[pear]} />
  );
  expect(ref.current!.getValue()).toEqual([apple, berry]);
  await rerender(<Root ref={ref} />);
  expect(ref.current!.getValue()).toEqual(apple);
  await rerender(<Root ref={ref} value={berry} />);
  await rerender(
    <Root ref={ref} selectionMode="multiple" defaultValue={[pear]} />
  );
  expect(ref.current!.getValue()).toEqual([]);
  expect(callback.mock.calls).toEqual([
    [apple, [apple, berry]],
    [berry, apple],
    [[], berry],
  ]);
});

it.each([true, false])(
  'composes rapid toggles and resets rejected requests (controlled %s)',
  async (controlled) => {
    const request = jest.fn();
    const ref = createRef<RootRef>();
    let store!: ReturnType<typeof useStore>;
    function Reader() {
      store = useStore();
      return null;
    }
    await render(
      <Root
        ref={ref}
        selectionMode="multiple"
        value={controlled ? [] : undefined}
        onValueChange={request}
      >
        <Reader />
      </Root>
    );
    const listener = jest.fn();
    ref.current!.subscribe({ callback: listener });

    await act(() => {
      store.select(apple);
      store.select(berry);
    });
    expect(request.mock.calls).toEqual([[[apple]], [[apple, berry]]]);
    expect(ref.current!.getValue()).toEqual(controlled ? [] : [apple, berry]);
    expect(listener).toHaveBeenCalledTimes(controlled ? 0 : 2);

    await act(() => store.select(pear));
    expect(request).toHaveBeenLastCalledWith(
      controlled ? [pear] : [apple, berry, pear]
    );
  }
);

it('retains equal snapshots, calls the latest handler and ignores already aborted listeners', async () => {
  const ref = createRef<RootRef>();
  const first = jest.fn();
  const current = jest.fn();
  const controller = new AbortController();
  controller.abort();
  const callback = jest.fn();
  const tree = (value: SelectOption[], handler: () => void) => (
    <Root
      ref={ref}
      selectionMode="multiple"
      value={value}
      onValueChange={handler}
    >
      <Item testID="b" {...berry} />
    </Root>
  );
  const { rerender } = await render(tree([apple], first));
  const before = ref.current!.getValue();
  const stop = ref.current!.subscribe({ callback, signal: controller.signal });

  await rerender(tree([{ ...apple }], current));
  expect(ref.current!.getValue()).toBe(before);
  await pressByTestId('b');
  expect(first).not.toHaveBeenCalled();
  expect(current).toHaveBeenCalledWith([apple, berry]);
  await rerender(tree([berry], current));
  expect(callback).not.toHaveBeenCalled();
  stop();
});

it('allows subscriptions to be replaced during notification and repeated disposal', async () => {
  const ref = createRef<RootRef>();
  await render(
    <Root ref={ref} selectionMode="multiple">
      <Item testID="a" {...apple} />
    </Root>
  );
  const next = jest.fn();
  const once = jest.fn(() => {
    stop();
    ref.current!.subscribe({ callback: next });
  });
  const stop = ref.current!.subscribe({ callback: once });
  await pressByTestId('a');
  stop();
  await pressByTestId('a');
  expect(once).toHaveBeenCalledTimes(1);
  expect(next.mock.calls).toEqual([[[], [apple]]]);
});

it('updates items and other subscribers even when a listener throws', async () => {
  const ref = createRef<RootRef>();
  await render(
    <Root ref={ref}>
      <Item testID="a" {...apple} />
    </Root>
  );
  const after = jest.fn();
  ref.current!.subscribe({
    callback: () => {
      throw new Error('listener failed');
    },
  });
  ref.current!.subscribe({ callback: after });
  await expect(pressByTestId('a')).rejects.toThrow('listener failed');
  expect(after).toHaveBeenCalledWith(apple, undefined);
  expect(ref.current!.getValue()).toEqual(apple);
  await act(() => {});
  expect(screen.getByTestId('a').props.accessibilityState.checked).toBe(true);
});

it('keeps repeat presses and close behavior independent of selection changes', async () => {
  const request = jest.fn();
  const onPress = jest.fn();
  const onOpenChange = jest.fn();
  await render(
    <Root
      defaultValue={apple}
      isDefaultOpen
      onValueChange={request}
      onOpenChange={onOpenChange}
    >
      <Item testID="a" {...apple} onPress={onPress} />
    </Root>
  );
  await pressByTestId('a');
  expect(request).not.toHaveBeenCalled();
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
