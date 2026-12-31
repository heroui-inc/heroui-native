/**
 * Edge cases of the Accordion primitive: props that change at runtime,
 * unusual values, dynamic items and re-entrant subscribers.
 */
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter, pressByTestId } from 'test-utils';
import { Item, Root, Trigger } from '../accordion';
import { useItemContext, useStore } from '../accordion.hooks';
import type { AccordionValue, RootRef } from '../accordion.types';

type Store = ReturnType<typeof useStore>;

function StoreProbe({ onStore }: { onStore: (store: Store) => void }) {
  onStore(useStore());
  return null;
}

function State({ id }: { id: string }) {
  const { isExpanded } = useItemContext();
  return <Text testID={`state-${id}`}>{isExpanded ? 'open' : 'closed'}</Text>;
}

/** An item whose testIDs use `id`, so two items can share a `value`. */
function TestItem({ value, id = value }: { value: string; id?: string }) {
  return (
    <Item value={value}>
      <Trigger testID={`trigger-${id}`} />
      <State id={id} />
    </Item>
  );
}

const state = (id: string) => screen.getByTestId(`state-${id}`).props.children;
const press = (id: string) => pressByTestId(`trigger-${id}`);

function Items({ values }: { values: string[] }): ReactNode {
  return values.map((value) => <TestItem key={value} value={value} />);
}

describe('switching between controlled and uncontrolled', () => {
  it('collapses everything when a controlled value is removed', async () => {
    let setValue: ((value: string | undefined) => void) | undefined;
    function Switching() {
      const [value, set] = useState<string | undefined>('a');
      setValue = set;
      return (
        <Root value={value} onValueChange={set}>
          <Items values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Switching />);
    expect(state('a')).toBe('open');

    await act(() => setValue?.(undefined));

    expect(state('a')).toBe('closed');
    // Now uncontrolled: presses are applied by the Accordion itself.
    await press('b');
    expect(state('b')).toBe('open');
  });

  it('follows a value prop that appears after mount', async () => {
    let setValue: ((value: string | undefined) => void) | undefined;
    function Switching() {
      const [value, set] = useState<string | undefined>(undefined);
      setValue = set;
      return (
        <Root value={value} onValueChange={() => {}}>
          <Items values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Switching />);
    await press('a');
    expect(state('a')).toBe('open');

    await act(() => setValue?.('b'));

    expect([state('a'), state('b')]).toEqual(['closed', 'open']);
    // Controlled and rejecting: a press changes nothing.
    await press('a');
    expect(state('a')).toBe('closed');
  });

  it('ignores defaultValue changes after mount', async () => {
    const { rerender } = await render(
      <Root defaultValue="a">
        <Items values={['a', 'b']} />
      </Root>
    );

    await rerender(
      <Root defaultValue="b">
        <Items values={['a', 'b']} />
      </Root>
    );

    expect([state('a'), state('b')]).toEqual(['open', 'closed']);
  });
});

describe('props that change at runtime', () => {
  it('moves an item to its new value and releases the old key', async () => {
    let store: Store | undefined;
    const { rerender } = await render(
      <Root defaultValue="b">
        <StoreProbe onStore={(next) => (store = next)} />
        <TestItem value="a" id="x" />
      </Root>
    );
    expect(state('x')).toBe('closed');

    await rerender(
      <Root defaultValue="b">
        <StoreProbe onStore={(next) => (store = next)} />
        <TestItem value="b" id="x" />
      </Root>
    );

    expect(state('x')).toBe('open');
    expect(countSubscribers(store!.expanded.at('a'))).toBe(0);
    expect(countSubscribers(store!.expanded.at('b'))).toBe(1);
  });

  it('switches from single to multiple mode', async () => {
    const onValueChange = jest.fn();
    function Mode({ mode }: { mode: 'single' | 'multiple' }) {
      return (
        <Root selectionMode={mode} onValueChange={onValueChange}>
          <Items values={['a', 'b']} />
        </Root>
      );
    }
    const { rerender } = await render(<Mode mode="single" />);
    await press('a');
    expect(onValueChange).toHaveBeenLastCalledWith('a');

    await rerender(<Mode mode="multiple" />);
    await press('b');

    // The single value becomes the first entry of the array.
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect([state('a'), state('b')]).toEqual(['open', 'open']);
  });

  it('disables an item after mount', async () => {
    function Toggle({ isDisabled }: { isDisabled: boolean }) {
      return (
        <Root>
          <Item value="a" isDisabled={isDisabled}>
            <Trigger testID="trigger-a" />
            <State id="a" />
          </Item>
        </Root>
      );
    }
    const { rerender } = await render(<Toggle isDisabled={false} />);
    await rerender(<Toggle isDisabled />);

    await press('a');

    expect(state('a')).toBe('closed');
  });

  it.each([
    ['uncontrolled', {}],
    ['controlled', { value: 'a' }],
  ])(
    'ignores a programmatic change while the root is disabled (%s)',
    async (_, props) => {
      const request = jest.fn();
      let store: Store | undefined;
      const tree = (isDisabled: boolean) => (
        <Root
          defaultValue="a"
          {...props}
          isDisabled={isDisabled}
          onValueChange={request}
        >
          <StoreProbe onStore={(next) => (store = next)} />
          <Items values={['a', 'b']} />
        </Root>
      );
      const { rerender } = await render(tree(true));

      await act(() => store?.setValue('b'));

      expect(request).not.toHaveBeenCalled();
      expect([state('a'), state('b')]).toEqual(['open', 'closed']);

      await rerender(tree(false));
      await act(() => store?.setValue('b'));

      expect(request.mock.calls).toEqual([['b']]);
    }
  );

  it('still follows a controlled value while the root is disabled', async () => {
    const tree = (value: string) => (
      <Root value={value} isDisabled>
        <Items values={['a', 'b']} />
      </Root>
    );
    const { rerender } = await render(tree('a'));

    await rerender(tree('b'));

    expect([state('a'), state('b')]).toEqual(['closed', 'open']);
  });

  it('calls the latest onValueChange', async () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = await render(
      <Root onValueChange={first}>
        <Items values={['a']} />
      </Root>
    );

    await rerender(
      <Root onValueChange={second}>
        <Items values={['a']} />
      </Root>
    );
    await press('a');

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('a');
  });
});

describe('values', () => {
  it('treats the empty string as a value', async () => {
    await render(
      <Root defaultValue="">
        <TestItem value="" id="empty" />
        <TestItem value="b" />
      </Root>
    );
    expect(state('empty')).toBe('open');

    await press('b');

    expect([state('empty'), state('b')]).toEqual(['closed', 'open']);
  });

  it('expands every item that shares a value', async () => {
    await render(
      <Root>
        <TestItem value="same" id="first" />
        <TestItem value="same" id="second" />
      </Root>
    );

    await press('first');

    expect([state('first'), state('second')]).toEqual(['open', 'open']);
  });

  it('expands nothing for a value no item has, and an item added later', async () => {
    function Late({ withC }: { withC: boolean }) {
      return (
        <Root defaultValue="c">
          <Items values={withC ? ['a', 'b', 'c'] : ['a', 'b']} />
        </Root>
      );
    }
    const { rerender } = await render(<Late withC={false} />);
    expect([state('a'), state('b')]).toEqual(['closed', 'closed']);

    await rerender(<Late withC />);

    expect(state('c')).toBe('open');
  });

  it('does not wake items when a controlled array is passed again with the same entries', async () => {
    const commits = createCommitCounter();
    let rerenderWithCopy: (() => void) | undefined;
    // Memoized, so the parent re-render cannot reach the items: only the
    // store could wake them.
    const MemoItems = memo(function MemoItems() {
      return ['a', 'b', 'c'].map((item) => (
        <Committed key={item} id={item} counter={commits}>
          <TestItem value={item} />
        </Committed>
      ));
    });
    function Parent() {
      const [value, setValue] = useState(['a']);
      rerenderWithCopy = () => setValue([...value]);
      return (
        <Root selectionMode="multiple" value={value} onValueChange={setValue}>
          <MemoItems />
        </Root>
      );
    }
    await render(<Parent />);
    commits.clear();

    await act(() => rerenderWithCopy?.());

    // A new array with the same entries: no item's expanded state changed.
    expect(commits.size).toBe(0);
    expect([state('a'), state('b'), state('c')]).toEqual([
      'open',
      'closed',
      'closed',
    ]);
  });
});

describe('store.toggle', () => {
  it('uses the latest selection mode and collapse policy after a rerender', async () => {
    let store: Store | undefined;
    const onValueChange = jest.fn();
    const probe = <StoreProbe onStore={(next) => (store = next)} />;
    const { rerender } = await render(
      <Root defaultValue="a" onValueChange={onValueChange}>
        {probe}
      </Root>
    );
    const { toggle } = store!;

    await rerender(
      <Root
        selectionMode="multiple"
        isCollapsible={false}
        onValueChange={onValueChange}
      >
        {probe}
      </Root>
    );
    await act(() => toggle('a'));
    expect(onValueChange).not.toHaveBeenCalled();

    await act(() => toggle('b'));
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b']);
  });

  it('composes two presses in one tick (multiple mode, controlled)', async () => {
    const onValueChange = jest.fn();
    let store: Store | undefined;
    function Parent() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <Root
          selectionMode="multiple"
          value={value}
          onValueChange={(next: string[]) => {
            onValueChange(next);
            setValue(next);
          }}
        >
          <StoreProbe onStore={(next) => (store = next)} />
          <Items values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Parent />);

    await act(() => {
      store!.toggle('a');
      store!.toggle('b');
    });

    expect(onValueChange.mock.calls).toEqual([[['a']], [['a', 'b']]]);
    expect([state('a'), state('b')]).toEqual(['open', 'open']);
  });

  it('keeps several items open with isCollapsible false in multiple mode', async () => {
    const onValueChange = jest.fn();
    await render(
      <Root
        selectionMode="multiple"
        isCollapsible={false}
        onValueChange={onValueChange}
      >
        <Items values={['a', 'b']} />
      </Root>
    );

    await press('a');
    await press('b');
    await press('a');

    expect([state('a'), state('b')]).toEqual(['open', 'open']);
    // The no-op press reported nothing.
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });
});

describe('ref subscribers', () => {
  it('reports [] instead of undefined in multiple mode', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} selectionMode="multiple">
        <Items values={['a']} />
      </Root>
    );
    const callback = jest.fn();
    ref.current!.subscribe({ callback });

    await press('a');
    await press('a');

    expect(callback.mock.calls).toEqual([
      [['a'], []],
      [[], ['a']],
    ]);
  });

  it('lets a callback unsubscribe itself and subscribe another', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref}>
        <Items values={['a', 'b']} />
      </Root>
    );
    const later = jest.fn();
    const once = jest.fn((value: AccordionValue) => {
      unsubscribe();
      ref.current!.subscribe({ callback: later });
      return value;
    });
    const unsubscribe = ref.current!.subscribe({ callback: once });

    await press('a');
    await press('b');

    expect(once).toHaveBeenCalledTimes(1);
    // Added during the first change, it starts with the next one.
    expect(later.mock.calls).toEqual([['b', 'a']]);
  });

  it('keeps items and other subscribers working when a subscriber throws', async () => {
    const ref = createRef<RootRef>();
    let store: Store | undefined;
    await render(
      <Root ref={ref}>
        <StoreProbe onStore={(next) => (store = next)} />
        <Items values={['a', 'b']} />
      </Root>
    );
    let shouldThrow = true;
    ref.current!.subscribe({
      callback: () => {
        if (shouldThrow) {
          shouldThrow = false;
          throw new Error('app subscriber failed');
        }
      },
    });
    const after = jest.fn();
    ref.current!.subscribe({ callback: after });

    // The error reaches the writer (here the store; a press would surface
    // it from the Trigger), after every subscriber ran.
    await act(() => {
      expect(() => store!.setValue('a')).toThrow('app subscriber failed');
    });

    expect(after).toHaveBeenCalledWith('a', undefined);
    expect(state('a')).toBe('open');
    await press('b');
    expect([state('a'), state('b')]).toEqual(['closed', 'open']);
  });

  it('never calls a subscriber whose signal is already aborted', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref}>
        <Items values={['a']} />
      </Root>
    );
    const controller = new AbortController();
    controller.abort();
    const callback = jest.fn();

    ref.current!.subscribe({ callback, signal: controller.signal });
    await press('a');

    expect(callback).not.toHaveBeenCalled();
  });
});
