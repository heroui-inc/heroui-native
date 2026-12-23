import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState } from 'react';
import {
  Committed,
  createCommitCounter,
  pressByTestId,
  renderModes,
} from 'test-utils';
import { Root } from '../../popup';
import { Group, Item, Label } from '../menu';
import { useRootState, useStore } from '../menu.hooks';
import type { GroupRef } from '../menu.types';

const commits = createCommitCounter();
const Rows = memo(function Rows({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const value = String(index);
        return (
          <Committed key={value} id={value} counter={commits}>
            <Item value={value} testID={value} />
          </Committed>
        );
      })}
    </>
  );
});

describe.each(renderModes)('Menu.Group (%s)', (_mode, renderIn) => {
  it('commits only the toggled item among 60 and releases its subscriptions', async () => {
    const ref = createRef<GroupRef>();
    const request = jest.fn();
    const listener = jest.fn();
    const controller = new AbortController();
    let store!: ReturnType<typeof useStore>;

    function Probe() {
      store = useStore();
      return null;
    }

    const { unmount } = await renderIn(
      <Root>
        <Group ref={ref} selectionMode="multiple" onValueChange={request}>
          <Probe />
          <Rows count={60} />
        </Group>
      </Root>
    );
    expect(typeof ref.current!.measure).toBe('function');
    expect(ref.current!.getValue()).toEqual([]);
    expect(countSubscribers(store.selected.at('1'))).toBe(1);
    const before = countSubscribers(store.value);
    const stop = ref.current!.subscribe({
      callback: listener,
      signal: controller.signal,
    });
    expect(countSubscribers(store.value)).toBe(before + 1);
    expect(listener).not.toHaveBeenCalled();

    commits.clear();
    await pressByTestId('1');
    expect(screen.getByTestId('1').props.accessibilityState.checked).toBe(true);
    expect(commits.ids()).toEqual(['1']);
    expect(ref.current!.getValue()).toEqual(['1']);
    expect(listener.mock.calls).toEqual([[['1'], []]]);
    expect(request.mock.calls).toEqual([[['1']]]);

    controller.abort();
    stop();
    expect(countSubscribers(store.value)).toBe(before);
    await pressByTestId('1');
    expect(listener).toHaveBeenCalledTimes(1);

    await unmount();
    expect(countSubscribers(store.selected.at('1'))).toBe(0);
    expect(countSubscribers(store.disabled.at('1'))).toBe(0);
    expect(ref.current).toBeNull();
  });

  it('commits only the old and new controlled items and publishes once', async () => {
    const ref = createRef<GroupRef>();
    const listener = jest.fn();
    const request = jest.fn();
    let store!: ReturnType<typeof useStore>;

    function Reader() {
      store = useStore();
      useRootState();
      return null;
    }
    function Menu() {
      const [value, setValue] = useState<string | undefined>('0');
      return (
        <Root>
          <Group
            ref={ref}
            selectionMode="single"
            value={value}
            onValueChange={(next) => {
              request(next);
              setValue(next);
            }}
          >
            <Reader />
            <Rows />
          </Group>
        </Root>
      );
    }

    const { unmount } = await renderIn(<Menu />);
    const stop = ref.current!.subscribe({ callback: listener });
    commits.clear();
    await pressByTestId('2');
    expect(commits.ids()).toEqual(['0', '2']);
    expect(listener.mock.calls).toEqual([['2', '0']]);
    expect(request.mock.calls).toEqual([['2']]);
    stop();
    await unmount();
    expect(countSubscribers(store.value)).toBe(0);
  });
});

it('only wakes affected rows for disabled values and uses current settings', async () => {
  const request = jest.fn();
  const tree = (disabledValues: string[], isDisabled = false) => (
    <Root>
      <Group
        selectionMode="multiple"
        isDisabled={isDisabled}
        disabledValues={disabledValues}
        onValueChange={request}
      >
        <Rows />
      </Group>
    </Root>
  );
  const { rerender } = await render(tree(['0']));
  commits.clear();
  await rerender(tree(['0']));
  expect(commits.size).toBe(0);

  await rerender(tree(['1']));
  expect(commits.ids()).toEqual(['0', '1']);
  await pressByTestId('1');
  expect(request).not.toHaveBeenCalled();
  commits.clear();
  await rerender(tree(['1'], true));
  expect(commits.ids()).toEqual(['0', '1', '2']);
  await pressByTestId('2');
  expect(request).not.toHaveBeenCalled();
});

it('composes two uncontrolled selection updates in the same turn', async () => {
  let store!: ReturnType<typeof useStore>;
  function Probe() {
    store = useStore();
    return null;
  }
  await render(
    <Group selectionMode="multiple">
      <Probe />
    </Group>
  );
  await act(() => {
    store.setValue(['0']);
    store.setValue((latest) =>
      Array.isArray(latest) ? [...latest, '1'] : latest
    );
  });
  expect(store.value.peek()).toEqual(['0', '1']);
});

it('blocks repeat taps in a required single group, including press and close', async () => {
  const close = jest.fn();
  const press = jest.fn();
  const change = jest.fn();
  const tree = (required: boolean) => (
    <Root isOpen onOpenChange={close}>
      <Group
        selectionMode="single"
        defaultValue="a"
        onValueChange={change}
        disallowEmptySelection={required}
      >
        <Item testID="a" value="a" onPress={press} />
      </Group>
    </Root>
  );
  const { rerender } = await render(tree(true));
  await pressByTestId('a');
  expect(press).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();

  await rerender(tree(false));
  await pressByTestId('a');
  expect(press).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith(undefined);
  expect(close).toHaveBeenCalledWith(false);
});

it.each([
  ['none', undefined, undefined, true],
  ['single', undefined, undefined, true],
  ['multiple', undefined, undefined, false],
  ['multiple', true, undefined, true],
  ['single', false, undefined, false],
  ['multiple', false, true, true],
  ['single', true, false, false],
] as const)(
  'resolves %s group close %s and item close %s',
  async (selectionMode, groupClose, itemClose, expected) => {
    const close = jest.fn();
    const press = jest.fn();
    const standalone = jest.fn();
    await render(
      <Root isOpen onOpenChange={close}>
        <Group selectionMode={selectionMode} shouldCloseOnSelect={groupClose}>
          <Item
            testID="a"
            value="a"
            onSelectedChange={standalone}
            onPress={press}
            shouldCloseOnSelect={itemClose}
          />
        </Group>
      </Root>
    );
    await pressByTestId('a');
    expect(standalone).not.toHaveBeenCalled();
    expect(press).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(expected ? 1 : 0);
  }
);

it('keeps standalone toggles independent of nearby groups', async () => {
  const toggle = jest.fn();
  const close = jest.fn();
  await render(
    <Root isOpen onOpenChange={close}>
      <Item
        testID="toggle"
        isSelected
        onSelectedChange={toggle}
        shouldCloseOnSelect={false}
      />
      <Group selectionMode="multiple">
        <Item value="a" testID="a" />
      </Group>
      <Item testID="action" />
    </Root>
  );
  await pressByTestId('toggle');
  expect(toggle.mock.calls).toEqual([[false]]);
  expect(close).not.toHaveBeenCalled();
  await pressByTestId('action');
  expect(close).toHaveBeenCalledWith(false);
});

it('requires a value only inside a group', async () => {
  await expect(
    render(
      <Root>
        <Group>
          <Item />
        </Group>
      </Root>
    )
  ).rejects.toThrow('requires a `value`');
});

// A label holds a string, which React Native only accepts inside text
it('renders its label as text with the header role', async () => {
  await render(<Label>Actions</Label>);

  const label = screen.getByText('Actions');
  expect(label.props.accessibilityRole).toBe('header');
  expect(screen.getByRole('header', { name: 'Actions' })).toBe(label);
});
