import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Item, List, Root } from '../tag-group';
import { useItemContext, useStore } from '../tag-group.hooks';
import type { RootRef } from '../tag-group.types';

const commits = createCommitCounter();
beforeEach(() => commits.clear());

function TagProbe() {
  const { value, isSelected } = useItemContext();
  return <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>;
}

function Tag({ value }: { value: string }) {
  return (
    <Item value={value} testID={`tag-${value}`}>
      <TagProbe />
    </Item>
  );
}

const state = (value: string) =>
  screen.getByTestId(`state-${value}`).props.children as string;
const press = (value: string) =>
  fireEvent.press(screen.getByTestId(`tag-${value}`));

describe('TagGroup primitive edge cases', () => {
  it('accepts an empty string as a tag value', async () => {
    await render(
      <Root selectionMode="single">
        <Tag value="" />
        <Tag value="a" />
      </Root>
    );

    await press('');

    expect(state('')).toBe('on');
    expect(state('a')).toBe('off');
  });

  it('selects every tag that shares a value', async () => {
    await render(
      <Root selectionMode="multiple">
        <Item value="a" testID="tag-a">
          <TagProbe />
        </Item>
        <Item value="a" testID="tag-a-copy">
          <Text testID="copy">copy</Text>
        </Item>
      </Root>
    );

    await press('a');

    expect(state('a')).toBe('on');
    expect(
      screen.getByTestId('tag-a-copy').props.accessibilityState.selected
    ).toBe(true);
  });

  it('follows a tag whose value changes at runtime', async () => {
    let rename: ((value: string) => void) | undefined;
    function Renamed() {
      const [value, setValue] = useState('a');
      rename = setValue;
      return <Tag value={value} />;
    }
    await render(
      <Root selectionMode="single" defaultValue="b">
        <Renamed />
      </Root>
    );
    expect(state('a')).toBe('off');

    await act(() => rename?.('b'));

    expect(state('b')).toBe('on');
  });

  it('shows a tag added later with its current state', async () => {
    let add: (() => void) | undefined;
    function Late() {
      const [shown, setShown] = useState(false);
      add = () => setShown(true);
      return shown ? <Tag value="late" /> : null;
    }
    await render(
      <Root selectionMode="multiple" defaultValue={['late']}>
        <Late />
      </Root>
    );

    await act(() => add?.());

    expect(state('late')).toBe('on');
  });

  it('commits nothing when a controlled array is passed again with equal entries', async () => {
    const Tags = memo(function Tags() {
      return (
        <List>
          {['a', 'b'].map((value) => (
            <Committed key={value} id={value} counter={commits}>
              <Tag value={value} />
            </Committed>
          ))}
        </List>
      );
    });
    let rerenderParent: (() => void) | undefined;
    function Parent() {
      const [, setTick] = useState(0);
      rerenderParent = () => setTick((tick) => tick + 1);
      return (
        <Root selectionMode="multiple" value={['a']}>
          <Tags />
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
      <Root selectionMode="single" defaultValue="a">
        <Tag value="a" />
        <Tag value="b" />
      </Root>
    );

    await rerender(
      <Root selectionMode="multiple" defaultValue={['a']}>
        <Tag value="a" />
        <Tag value="b" />
      </Root>
    );
    await press('b');

    // The uncontrolled value is kept ('a'); multiple mode adds to it.
    expect(state('a')).toBe('on');
    expect(state('b')).toBe('on');
  });

  it('keeps notifying other subscribers when one throws', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} selectionMode="single">
        <Tag value="a" />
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
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} selectionMode="single">
        <Tag value="a" />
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
  const ref = createRef<RootRef>();
  const request = jest.fn();
  const callback = jest.fn();
  let store!: ReturnType<typeof useStore>;

  function Probe() {
    store = useStore();
    return null;
  }

  const tree = (value: string[]) => (
    <Root
      ref={ref}
      selectionMode="multiple"
      value={value}
      onValueChange={request}
    >
      <Probe />
    </Root>
  );
  const { rerender } = await render(tree(['a']));
  ref.current!.subscribe({ callback });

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
  expect(ref.current!.getValue()).toEqual(['a']);
  await rerender(tree(['a']));
  expect(callback).not.toHaveBeenCalled();

  await rerender(tree(['a', 'c']));
  expect(callback.mock.calls).toEqual([[['a', 'c'], ['a']]]);
});

it('ignores later defaults, accepts external changes and clears when control is removed', async () => {
  const ref = createRef<RootRef>();
  const tree = (defaultValue: string, value?: string) => (
    <Root
      ref={ref}
      selectionMode="single"
      value={value}
      defaultValue={defaultValue}
    >
      <Tag value="a" />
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
    <Root ref={ref} selectionMode="multiple" defaultValue={['c']} />
  );
  expect(ref.current!.getValue()).toEqual([]);
  expect(callback.mock.calls).toEqual([
    ['a', 'b'],
    ['b', 'a'],
    [[], 'b'],
  ]);
});

it('normalizes changes of mode and retains the first selected tag in single mode', async () => {
  const ref = createRef<RootRef>();
  const { rerender } = await render(
    <Root ref={ref} selectionMode="multiple" defaultValue={['', 'b']} />
  );
  await rerender(<Root ref={ref} selectionMode="single" />);
  expect(ref.current!.getValue()).toBe('');
  await rerender(<Root ref={ref} selectionMode="multiple" />);
  expect(ref.current!.getValue()).toEqual(['']);
  await rerender(<Root ref={ref} />);
  expect(ref.current!.getValue()).toBeUndefined();
});

it('allows replacing a listener during notification and repeated cleanup', async () => {
  const ref = createRef<RootRef>();
  await render(
    <Root ref={ref} selectionMode="single">
      <Tag value="a" />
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
