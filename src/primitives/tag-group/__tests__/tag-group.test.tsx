import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import {
  Committed,
  createCommitCounter,
  createRenderCounter,
  renderModes,
} from 'test-utils';
import { Item, List, RemoveButton, Root } from '../tag-group';
import { useItemContext, useRootState, useStore } from '../tag-group.hooks';
import type { RootProps, RootRef } from '../tag-group.types';

type TagGroupStore = ReturnType<typeof useStore>;

const renders = createRenderCounter();
const commits = createCommitCounter();

beforeEach(() => {
  renders.clear();
  commits.clear();
});

const TAGS = ['a', 'b', 'c', 'd'];

/** Counts its renders and shows the tag's state. */
function TagProbe() {
  const { value, isSelected, isDisabled } = useItemContext();
  renders.count(value);
  return (
    <Text testID={`state-${value}`}>
      {`${isSelected ? 'on' : 'off'}${isDisabled ? ' disabled' : ''}`}
    </Text>
  );
}

/** Memoized: only the store can wake a tag, never a parent re-render. */
const Tags = memo(function Tags({ remove = false }: { remove?: boolean }) {
  return (
    <List>
      {TAGS.map((value) => (
        <Committed key={value} id={value} counter={commits}>
          <Item value={value} testID={`tag-${value}`}>
            <TagProbe />
            {remove && <RemoveButton testID={`remove-${value}`} />}
          </Item>
        </Committed>
      ))}
    </List>
  );
});

const state = (value: string) =>
  screen.getByTestId(`state-${value}`).props.children as string;
const press = (value: string) =>
  fireEvent.press(screen.getByTestId(`tag-${value}`));
const selectedTags = () =>
  TAGS.filter((value) => state(value).startsWith('on'));

function StoreProbe({ onStore }: { onStore: (store: TagGroupStore) => void }) {
  onStore(useStore());
  return null;
}

function renderTagGroup(
  props: RootProps,
  ref?: React.Ref<RootRef>,
  extra?: ReactNode
) {
  return render(
    <Root ref={ref} {...props}>
      <Tags remove={props.onRemove !== undefined} />
      {extra}
    </Root>
  );
}

// --------------------------------------------------

describe('TagGroup primitive, uncontrolled', () => {
  it('selects the default value and toggles on press in single mode', async () => {
    await renderTagGroup({ selectionMode: 'single', defaultValue: 'b' });
    expect(selectedTags()).toEqual(['b']);

    await press('c');
    expect(selectedTags()).toEqual(['c']);

    await press('c');
    expect(selectedTags()).toEqual([]);
  });

  it('keeps several tags selected in multiple mode', async () => {
    await renderTagGroup({ selectionMode: 'multiple', defaultValue: ['a'] });

    await press('c');
    expect(selectedTags()).toEqual(['a', 'c']);

    await press('a');
    expect(selectedTags()).toEqual(['c']);
  });

  it('does not select anything when selection is off', async () => {
    const onValueChange = jest.fn();
    await renderTagGroup({
      onValueChange: onValueChange as unknown as undefined,
    });

    await press('a');
    expect(selectedTags()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('commits only the tags whose selection changed', async () => {
    await renderTagGroup({ selectionMode: 'single', defaultValue: 'a' });
    commits.clear();

    await press('b');

    expect(commits.ids()).toEqual(['a', 'b']);
  });

  it('reports each change once', async () => {
    const onValueChange = jest.fn();
    await renderTagGroup({ selectionMode: 'multiple', onValueChange });

    await press('a');
    await press('b');

    expect(onValueChange.mock.calls).toEqual([[['a']], [['a', 'b']]]);
  });

  it('composes two presses in one tick', async () => {
    let store: TagGroupStore | undefined;
    await renderTagGroup(
      { selectionMode: 'multiple' },
      undefined,
      <StoreProbe onStore={(currentStore) => (store = currentStore)} />
    );

    await act(() => {
      store!.toggle('a');
      store!.toggle('b');
    });

    expect(selectedTags()).toEqual(['a', 'b']);
  });

  it('ignores presses on a disabled root, a disabled value and a disabled tag', async () => {
    const onValueChange = jest.fn();
    const { rerender } = await renderTagGroup({
      selectionMode: 'multiple',
      onValueChange,
      isDisabled: true,
    });
    await press('a');
    expect(state('a')).toBe('off disabled');

    await rerender(
      <Root
        selectionMode="multiple"
        onValueChange={onValueChange}
        disabledValues={['b']}
      >
        <List>
          <Item value="b" testID="tag-b">
            <TagProbe />
          </Item>
          <Item value="c" testID="tag-c" isDisabled>
            <TagProbe />
          </Item>
        </List>
      </Root>
    );
    await press('b');
    await press('c');

    expect(onValueChange).not.toHaveBeenCalled();
    expect(state('b')).toBe('off disabled');
    expect(state('c')).toBe('off disabled');
  });
});

// --------------------------------------------------

describe('TagGroup primitive, controlled', () => {
  function Controlled({
    initial,
    accept = true,
    onRequest,
  }: {
    initial: string[];
    accept?: boolean;
    onRequest?: (value: string[]) => void;
  }) {
    const [value, setValue] = useState(initial);
    return (
      <Root
        selectionMode="multiple"
        value={value}
        onValueChange={(next) => {
          onRequest?.(next);
          if (accept) setValue(next);
        }}
      >
        <Tags />
      </Root>
    );
  }

  it('follows the accepted value', async () => {
    await render(<Controlled initial={['a']} />);

    await press('b');

    expect(selectedTags()).toEqual(['a', 'b']);
  });

  it('keeps a rejected change out', async () => {
    const onRequest = jest.fn();
    await render(
      <Controlled initial={['a']} accept={false} onRequest={onRequest} />
    );

    await press('b');

    expect(onRequest).toHaveBeenCalledWith(['a', 'b']);
    expect(selectedTags()).toEqual(['a']);
  });

  it('applies a value set from outside and commits only changed tags', async () => {
    let select: ((value: string[]) => void) | undefined;
    function Outside() {
      const [value, setValue] = useState<string[]>(['a']);
      select = setValue;
      return (
        <Root selectionMode="multiple" value={value}>
          <Tags />
        </Root>
      );
    }
    await render(<Outside />);
    commits.clear();

    await act(() => select?.(['a', 'd']));

    expect(selectedTags()).toEqual(['a', 'd']);
    expect(commits.ids()).toEqual(['d']);
  });
});

// --------------------------------------------------

describe('TagGroup primitive, settings', () => {
  it('reaches every tag when a root setting changes', async () => {
    const { rerender } = await renderTagGroup({ selectionMode: 'single' });
    commits.clear();

    await rerender(
      <Root selectionMode="single" isDisabled>
        <Tags />
      </Root>
    );

    expect(TAGS.map(state)).toEqual(TAGS.map(() => 'off disabled'));
    expect(commits.ids()).toEqual(TAGS);
  });

  it('commits nothing for equal settings and an equal inline disabled list', async () => {
    // `useTagGroup()` reads the list itself: a new array with the same
    // values must not wake it either.
    function RootReader() {
      useRootState();
      return null;
    }
    // Memoized like `Tags`: only the store can wake it.
    const Reader = memo(function Reader() {
      return (
        <Committed id="root-reader" counter={commits}>
          <RootReader />
        </Committed>
      );
    });
    const tree = () => (
      <Root selectionMode="single" disabledValues={['b']}>
        <Tags />
        <Reader />
      </Root>
    );
    const { rerender } = await render(tree());
    commits.clear();

    await rerender(tree());

    expect(commits.size).toBe(0);
  });

  it('wakes only the tags that enter or leave the disabled list', async () => {
    const { rerender } = await render(
      <Root selectionMode="single" disabledValues={['b']}>
        <Tags />
      </Root>
    );
    commits.clear();

    await rerender(
      <Root selectionMode="single" disabledValues={['c']}>
        <Tags />
      </Root>
    );

    expect(state('b')).toBe('off');
    expect(state('c')).toBe('off disabled');
    expect(commits.ids()).toEqual(['b', 'c']);
  });

  it('calls the latest onRemove without re-rendering the tags', async () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = await renderTagGroup({ onRemove: first });
    commits.clear();

    await rerender(
      <Root onRemove={second}>
        <Tags remove />
      </Root>
    );
    await fireEvent.press(screen.getByTestId('remove-c'));

    expect(commits.size).toBe(0);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('c');
  });

  it('does not remove a disabled tag', async () => {
    const onRemove = jest.fn();
    await renderTagGroup({ onRemove, disabledValues: ['a'] });

    await fireEvent.press(screen.getByTestId('remove-a'));

    expect(onRemove).not.toHaveBeenCalled();
  });
});

// --------------------------------------------------

describe('TagGroup primitive, ref', () => {
  it('reads the value without rendering, [] for an empty multiple value', async () => {
    const ref = createRef<RootRef>();
    await renderTagGroup({ selectionMode: 'multiple' }, ref);

    expect(ref.current!.getValue()).toEqual([]);
    await press('b');
    expect(ref.current!.getValue()).toEqual(['b']);
  });

  it('is the native view, with its methods', async () => {
    const ref = createRef<RootRef>();
    await renderTagGroup({ selectionMode: 'single' }, ref);

    expect(typeof ref.current!.measure).toBe('function');
  });

  it('reports changes with the previous value, never on subscribe', async () => {
    const ref = createRef<RootRef>();
    await renderTagGroup({ selectionMode: 'single', defaultValue: 'a' }, ref);
    const callback = jest.fn();

    ref.current!.subscribe({ callback });
    expect(callback).not.toHaveBeenCalled();
    await press('b');

    expect(callback).toHaveBeenCalledWith('b', 'a');
  });

  it('stops reporting after unsubscribe or abort', async () => {
    const ref = createRef<RootRef>();
    await renderTagGroup({ selectionMode: 'single' }, ref);
    const unsubscribed = jest.fn();
    const aborted = jest.fn();
    const controller = new AbortController();

    ref.current!.subscribe({ callback: unsubscribed })();
    ref.current!.subscribe({ callback: aborted, signal: controller.signal });
    controller.abort();
    await press('a');

    expect(unsubscribed).not.toHaveBeenCalled();
    expect(aborted).not.toHaveBeenCalled();
  });

  it('does not report a rejected controlled request', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} selectionMode="single" value="a" onValueChange={() => {}}>
        <Tags />
      </Root>
    );
    const callback = jest.fn();
    ref.current!.subscribe({ callback });

    await press('b');

    expect(callback).not.toHaveBeenCalled();
    expect(ref.current!.getValue()).toBe('a');
  });
});

// --------------------------------------------------

describe('TagGroup primitive, public hook', () => {
  it('re-renders on a selection change and sets the value', async () => {
    let root: ReturnType<typeof useRootState> | undefined;
    function RootProbe() {
      root = useRootState();
      renders.count('root');
      return null;
    }
    await renderTagGroup(
      { selectionMode: 'multiple', disabledValues: ['d'] },
      undefined,
      <RootProbe />
    );
    expect(root).toMatchObject({
      selectionMode: 'multiple',
      value: [],
      disabledValues: ['d'],
      isDisabled: false,
    });

    await press('a');
    expect(root!.value).toEqual(['a']);

    await act(() => root!.onValueChange(['b', 'c']));
    expect(selectedTags()).toEqual(['b', 'c']);
  });
});

// --------------------------------------------------

describe.each(renderModes)('TagGroup primitive, %s', (_mode, renderIn) => {
  function renderIt(props: RootProps, extra?: ReactNode) {
    return renderIn(
      <Root {...props}>
        <Tags />
        {extra}
      </Root>
    );
  }

  it('commits only the changed tags and reports once per press', async () => {
    const onValueChange = jest.fn();
    await renderIt({
      selectionMode: 'single',
      defaultValue: 'a',
      onValueChange,
    });
    commits.clear();

    await press('b');

    expect(commits.ids()).toEqual(['a', 'b']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('publishes controlled changes once and releases the root reader and ref subscriber', async () => {
    const ref = createRef<RootRef>();
    const callback = jest.fn();
    let store!: TagGroupStore;

    function Reader() {
      store = useStore();
      useRootState();
      return null;
    }

    let accept!: (value: string[]) => void;
    let hideReader!: () => void;

    function ControlledGroup() {
      const [value, setValue] = useState<string[]>([]);
      const [showReader, setShowReader] = useState(true);
      accept = setValue;
      hideReader = () => setShowReader(false);

      return (
        <Root selectionMode="multiple" ref={ref} value={value}>
          <Tags />
          {showReader && <Reader />}
        </Root>
      );
    }

    await renderIn(<ControlledGroup />);
    const stop = ref.current!.subscribe({ callback });
    expect(countSubscribers(store.value)).toBe(2);

    await press('a');
    expect(callback).not.toHaveBeenCalled();
    await act(() => accept(['a']));
    await act(hideReader);

    expect(callback.mock.calls).toEqual([[['a'], []]]);
    expect(countSubscribers(store.value)).toBe(1);
    stop();
    expect(countSubscribers(store.value)).toBe(0);
  });

  it('keeps one subscription per tag', async () => {
    let store: TagGroupStore | undefined;
    await renderIt(
      { selectionMode: 'single' },
      <StoreProbe onStore={(currentStore) => (store = currentStore)} />
    );

    for (const value of TAGS) {
      expect(countSubscribers(store!.selected.at(value))).toBe(1);
      expect(countSubscribers(store!.disabled.at(value))).toBe(1);
    }
  });

  it('releases every subscription on unmount', async () => {
    let store: TagGroupStore | undefined;
    const { unmount } = await renderIt(
      { selectionMode: 'single' },
      <StoreProbe onStore={(currentStore) => (store = currentStore)} />
    );

    await unmount();

    for (const value of TAGS) {
      expect(countSubscribers(store!.selected.at(value))).toBe(0);
      expect(countSubscribers(store!.disabled.at(value))).toBe(0);
    }
    expect(countSubscribers(store!.config)).toBe(0);
  });

  it('releases a removed tag', async () => {
    let store: TagGroupStore | undefined;
    const probe = (
      <StoreProbe onStore={(currentStore) => (store = currentStore)} />
    );
    const { rerender } = await renderIn(
      <Root selectionMode="single">
        <Item value="a">
          <TagProbe />
        </Item>
        <Item value="b">
          <TagProbe />
        </Item>
        {probe}
      </Root>
    );

    await rerender(
      <Root selectionMode="single">
        <Item value="a">
          <TagProbe />
        </Item>
        {probe}
      </Root>
    );

    expect(countSubscribers(store!.selected.at('b'))).toBe(0);
    expect(countSubscribers(store!.selected.at('a'))).toBe(1);
  });

  it('releases a ref subscription when it aborts', async () => {
    const ref = createRef<RootRef>();
    let store: TagGroupStore | undefined;
    await renderIn(
      <Root ref={ref} selectionMode="single">
        <Tags />
        <StoreProbe onStore={(currentStore) => (store = currentStore)} />
      </Root>
    );
    const controller = new AbortController();
    const before = countSubscribers(store!.value);

    ref.current!.subscribe({ callback: jest.fn(), signal: controller.signal });
    expect(countSubscribers(store!.value)).toBe(before + 1);
    controller.abort();

    expect(countSubscribers(store!.value)).toBe(before);
  });
});

it('commits only the previous and next tag in a group of 60 stable children', async () => {
  const rows = Array.from({ length: 60 }, (_, index) => String(index)).map(
    (value) => (
      <Committed id={value} counter={commits} key={value}>
        <Item value={value} testID={value} />
      </Committed>
    )
  );
  await render(
    <Root selectionMode="single" defaultValue="0">
      {rows}
    </Root>
  );
  commits.clear();

  await fireEvent.press(screen.getByTestId('1'));

  expect(commits.ids()).toEqual(['0', '1']);
});
