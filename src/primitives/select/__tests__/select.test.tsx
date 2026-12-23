import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Fragment, StrictMode, createRef, memo } from 'react';
import { Committed, createCommitCounter, pressByTestId } from 'test-utils';
import { usePopupStore, type PopupStore } from '../../popup';
import { Item, ItemIndicator, ItemLabel, Root, Value } from '../select';
import { useStore } from '../select.hooks';
import type { RootRef } from '../select.types';

const commits = createCommitCounter();
const Options = memo(function Options() {
  return (
    <>
      {Array.from({ length: 60 }, (_, index) => {
        const value = String(index);
        return (
          <Committed key={value} id={value} counter={commits}>
            <Item value={value} label={'Option ' + value} testID={value}>
              <ItemLabel />
              <ItemIndicator testID={'indicator-' + value} />
            </Item>
          </Committed>
        );
      })}
    </>
  );
});

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('Select (%s)', (_mode, wrapper) => {
  it.each(['single', 'multiple'] as const)(
    'commits only changed keys for %s selection and cleans up',
    async (selectionMode) => {
      const ref = createRef<RootRef>();
      const request = jest.fn();
      const notify = jest.fn();
      const controller = new AbortController();
      let store!: ReturnType<typeof useStore>;
      function Probe() {
        store = useStore();
        return null;
      }
      const { unmount } = await render(
        <Root selectionMode={selectionMode} ref={ref} onValueChange={request}>
          <Probe />
          <Value placeholder="Choose" />
          <Options />
        </Root>,
        { wrapper }
      );
      const multiple = selectionMode === 'multiple';
      const first = { value: '0', label: 'Option 0' };
      const second = { value: '1', label: 'Option 1' };
      expect(typeof ref.current!.measure).toBe('function');
      expect(ref.current!.getValue()).toEqual(multiple ? [] : undefined);
      expect(countSubscribers(store.selected.at('1'))).toBe(1);
      const before = countSubscribers(store.value);
      const stop = ref.current!.subscribe({
        callback: notify,
        signal: controller.signal,
      });
      expect(countSubscribers(store.value)).toBe(before + 1);
      expect(notify).not.toHaveBeenCalled();

      await pressByTestId('0');
      commits.clear();
      await pressByTestId('1');
      expect(commits.ids()).toEqual(multiple ? ['1'] : ['0', '1']);
      expect(commits.get('1')).toBe(1);
      expect(screen.getByTestId('indicator-1')).toBeOnTheScreen();
      expect(Boolean(screen.queryByTestId('indicator-0'))).toBe(multiple);
      const current = multiple ? [first, second] : second;
      expect(ref.current!.getValue()).toEqual(current);
      expect(request.mock.calls).toEqual([
        [multiple ? [first] : first],
        [current],
      ]);
      expect(notify.mock.calls).toEqual([
        [multiple ? [first] : first, multiple ? [] : undefined],
        [current, multiple ? [first] : first],
      ]);
      controller.abort();
      stop();
      expect(countSubscribers(store.value)).toBe(before);
      await unmount();
      expect(countSubscribers(store.selected.at('1'))).toBe(0);
      expect(countSubscribers(store.value)).toBe(0);
      expect(ref.current).toBeNull();
    }
  );

  it('keeps controlled requests separate from accepted values and label changes', async () => {
    const ref = createRef<RootRef>();
    const request = jest.fn();
    const notify = jest.fn();
    const first = { value: '0', label: 'First' };
    const second = { value: '1', label: 'Second' };
    const tree = (value: typeof first) => (
      <Root ref={ref} value={value} onValueChange={request}>
        <Value placeholder="Choose" />
        <Options />
      </Root>
    );
    const { rerender } = await render(tree(first), { wrapper });
    const stop = ref.current!.subscribe({ callback: notify });
    commits.clear();
    await pressByTestId('1');
    expect(request.mock.calls).toEqual([[{ value: '1', label: 'Option 1' }]]);
    expect(ref.current!.getValue()).toEqual(first);
    expect(notify).not.toHaveBeenCalled();
    expect(commits.size).toBe(0);
    await rerender(tree(second));
    expect(commits.ids()).toEqual(['0', '1']);
    commits.clear();
    const renamed = { ...second, label: 'Renamed' };
    await rerender(tree(renamed));
    expect(screen.getByText('Renamed')).toBeOnTheScreen();
    expect(commits.size).toBe(0);
    expect(notify.mock.calls).toEqual([
      [second, first],
      [renamed, second],
    ]);
    stop();
  });
});

it('updates a multi-value label in order, including empty keys and duplicate rows', async () => {
  const ref = createRef<RootRef>();
  const empty = { value: '', label: 'None' };
  const fruit = { value: 'f', label: 'Fig' };
  const { rerender } = await render(
    <Root ref={ref} selectionMode="multiple" defaultValue={[empty, fruit]}>
      <Value placeholder="Choose" />
    </Root>
  );
  expect(screen.getByText('None and Fig')).toBeOnTheScreen();
  await rerender(
    <Root ref={ref} selectionMode="multiple">
      <Item testID="empty" {...empty} />
      <Item testID="also" {...empty} />
      <Item testID="fig" {...fruit} />
      <Value placeholder="Choose" />
    </Root>
  );
  expect(screen.getByTestId('also').props.accessibilityState.checked).toBe(
    true
  );
  await pressByTestId('empty');
  expect(screen.getByTestId('also').props.accessibilityState.checked).toBe(
    false
  );
  expect(screen.getByText('Fig')).toBeOnTheScreen();
  await pressByTestId('fig');
  expect(screen.getByText('Choose')).toBeOnTheScreen();
});

it('does not update any rows when the popup opens and is placed', async () => {
  let popup!: PopupStore;
  function Probe() {
    popup = usePopupStore();
    return null;
  }
  await render(
    <Root>
      <Options />
      <Probe />
    </Root>
  );
  commits.clear();
  await act(() => {
    popup.open();
    popup.position.set({
      x: 0,
      y: 0,
      side: 'bottom',
      align: 'center',
      maxWidth: undefined,
      maxHeight: undefined,
      originX: 0,
      originY: 0,
      arrowOffset: 0,
    });
  });
  expect(popup.isOpen.get()).toBe(true);
  expect(commits.size).toBe(0);
});
