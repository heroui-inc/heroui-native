jest.mock('../../../helpers/internal/hooks', () =>
  jest.requireActual('../../../helpers/internal/hooks/use-controllable-state')
);

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Group, Item, Root } from '../menu';
import { useItemContext, useStore } from '../menu.hooks';
import type { GroupRef } from '../menu.types';

const commits = createCommitCounter();
beforeEach(() => commits.clear());

function RowProbe() {
  const { value, isSelected } = useItemContext();
  return <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>;
}

function Row({ value }: { value: string }) {
  return (
    <Item value={value} testID={`row-${value}`}>
      <RowProbe />
    </Item>
  );
}

const state = (value: string) =>
  screen.getByTestId(`state-${value}`).props.children as string;
const press = (value: string) =>
  fireEvent.press(screen.getByTestId(`row-${value}`));

describe('Menu.Group primitive edge cases', () => {
  it('accepts an empty string as an item value', async () => {
    await render(
      <Root>
        <Group selectionMode="single">
          <Row value="" />
          <Row value="a" />
        </Group>
      </Root>
    );

    await press('');

    expect(state('')).toBe('on');
    expect(state('a')).toBe('off');
  });

  it('selects every item that shares a value', async () => {
    await render(
      <Root>
        <Group selectionMode="multiple">
          <Item value="a" testID="row-a">
            <RowProbe />
          </Item>
          <Item value="a" testID="row-a-copy">
            <Text testID="copy">copy</Text>
          </Item>
        </Group>
      </Root>
    );

    await press('a');

    expect(state('a')).toBe('on');
    expect(
      screen.getByTestId('row-a-copy').props.accessibilityState.checked
    ).toBe(true);
  });

  it('follows an item whose value changes at runtime', async () => {
    let rename: ((value: string) => void) | undefined;
    function Renamed() {
      const [value, setValue] = useState('a');
      rename = setValue;
      return <Row value={value} />;
    }
    await render(
      <Root>
        <Group selectionMode="single" defaultValue="b">
          <Renamed />
        </Group>
      </Root>
    );
    expect(state('a')).toBe('off');

    await act(() => rename?.('b'));

    expect(state('b')).toBe('on');
  });

  it('shows an item added later with its current state', async () => {
    let add: (() => void) | undefined;
    function Late() {
      const [shown, setShown] = useState(false);
      add = () => setShown(true);
      return shown ? <Row value="late" /> : null;
    }
    await render(
      <Root>
        <Group selectionMode="multiple" defaultValue={['late']}>
          <Late />
        </Group>
      </Root>
    );

    await act(() => add?.());

    expect(state('late')).toBe('on');
  });

  it('commits nothing when a controlled array is passed again with equal entries', async () => {
    const Rows = memo(function Rows() {
      return (
        <>
          {['a', 'b'].map((value) => (
            <Committed key={value} id={value} counter={commits}>
              <Row value={value} />
            </Committed>
          ))}
        </>
      );
    });
    let rerenderParent: (() => void) | undefined;
    function Parent() {
      const [, setTick] = useState(0);
      rerenderParent = () => setTick((tick) => tick + 1);
      return (
        <Root>
          <Group selectionMode="multiple" value={['a']}>
            <Rows />
          </Group>
        </Root>
      );
    }
    await render(<Parent />);
    commits.clear();

    await act(() => rerenderParent?.());

    expect(commits.size).toBe(0);
  });

  it('switches from single to multiple mode at runtime', async () => {
    const { rerender } = await render(
      <Root>
        <Group selectionMode="single" defaultValue="a">
          <Row value="a" />
          <Row value="b" />
        </Group>
      </Root>
    );

    await rerender(
      <Root>
        <Group selectionMode="multiple" defaultValue={['a']}>
          <Row value="a" />
          <Row value="b" />
        </Group>
      </Root>
    );
    await press('b');

    // The uncontrolled value is kept ('a'); multiple mode adds to it.
    expect(state('a')).toBe('on');
    expect(state('b')).toBe('on');
  });

  it('keeps notifying other subscribers when one throws', async () => {
    const ref = createRef<GroupRef>();
    await render(
      <Root>
        <Group ref={ref} selectionMode="single">
          <Row value="a" />
        </Group>
      </Root>
    );
    const after = jest.fn();
    ref.current!.subscribe({
      callback: () => {
        throw new Error('subscriber failed');
      },
    });
    ref.current!.subscribe({ callback: after });

    await expect(press('a')).rejects.toThrow('subscriber failed');

    expect(after).toHaveBeenCalledWith('a', undefined);
    expect(state('a')).toBe('on');
  });

  it('never calls back with an already aborted signal', async () => {
    const ref = createRef<GroupRef>();
    await render(
      <Root>
        <Group ref={ref} selectionMode="single">
          <Row value="a" />
        </Group>
      </Root>
    );
    const callback = jest.fn();
    const controller = new AbortController();
    controller.abort();

    ref.current!.subscribe({ callback, signal: controller.signal });
    await press('a');

    expect(callback).not.toHaveBeenCalled();
  });
});

it('composes controlled presses within a turn, then forgets rejected requests', async () => {
  const ref = createRef<GroupRef>();
  const request = jest.fn();
  const callback = jest.fn();
  let store!: ReturnType<typeof useStore>;

  function Probe() {
    store = useStore();
    return null;
  }

  const tree = (value: string[]) => (
    <Root>
      <Group
        ref={ref}
        selectionMode="multiple"
        value={value}
        onValueChange={request}
      >
        <Probe />
      </Group>
    </Root>
  );
  const { rerender } = await render(tree(['a']));
  ref.current!.subscribe({ callback });

  await act(() => {
    store.toggle('b');
    store.toggle('c');
  });
  await act(() => {
    store.toggle('c');
  });
  expect(request.mock.calls).toEqual([
    [['a', 'b']],
    [['a', 'b', 'c']],
    [['a', 'c']],
  ]);
  expect(ref.current!.getValue()).toEqual(['a']);
  await rerender(tree(['a']));
  expect(callback).not.toHaveBeenCalled();

  await rerender(tree(['a', 'c']));
  expect(callback.mock.calls).toEqual([[['a', 'c'], ['a']]]);
});

it('ignores later defaults, accepts external changes and clears when control is removed', async () => {
  const ref = createRef<GroupRef>();
  const tree = (defaultValue: string, value?: string) => (
    <Root>
      <Group
        ref={ref}
        selectionMode="single"
        value={value}
        defaultValue={defaultValue}
      >
        <Row value="a" />
      </Group>
    </Root>
  );
  const { rerender } = await render(tree('b'));
  const callback = jest.fn();
  ref.current!.subscribe({ callback });
  await press('a');
  await rerender(tree('c'));
  expect(ref.current!.getValue()).toBe('a');
  await rerender(tree('c', 'b'));
  await rerender(
    <Root>
      <Group ref={ref} selectionMode="multiple" defaultValue={['c']} />
    </Root>
  );
  expect(ref.current!.getValue()).toEqual([]);
  expect(callback.mock.calls).toEqual([
    ['a', 'b'],
    ['b', 'a'],
    [[], 'b'],
  ]);
});

it('normalizes changes of mode and retains the first selected item in single mode', async () => {
  const ref = createRef<GroupRef>();
  const { rerender } = await render(
    <Root>
      <Group ref={ref} selectionMode="multiple" defaultValue={['', 'b']} />
    </Root>
  );
  await rerender(
    <Root>
      <Group ref={ref} selectionMode="single" />
    </Root>
  );
  expect(ref.current!.getValue()).toBe('');
  await rerender(
    <Root>
      <Group ref={ref} selectionMode="multiple" />
    </Root>
  );
  expect(ref.current!.getValue()).toEqual(['']);
  await rerender(
    <Root>
      <Group ref={ref} />
    </Root>
  );
  expect(ref.current!.getValue()).toBeUndefined();
});

it('allows replacing a listener during notification and repeated cleanup', async () => {
  const ref = createRef<GroupRef>();
  await render(
    <Root>
      <Group ref={ref} selectionMode="single">
        <Row value="a" />
      </Group>
    </Root>
  );
  const next = jest.fn();
  const once = jest.fn(() => {
    stop();
    ref.current!.subscribe({ callback: next });
  });
  const stop = ref.current!.subscribe({ callback: once });

  await press('a');
  stop();
  await press('a');
  expect(once).toHaveBeenCalledTimes(1);
  expect(next.mock.calls).toEqual([[undefined, 'a']]);
});
