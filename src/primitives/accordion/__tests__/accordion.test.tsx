import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import {
  Committed,
  countSubscribers,
  createCommitCounter,
  createRenderCounter,
  renderModes,
} from 'test-utils';
import {
  Content,
  Item,
  Root,
  Trigger,
  useItemContext,
  useItemState,
  useRootContext,
  useRootStore,
} from '../accordion';
import type { RootProps, RootRef } from '../accordion.types';
import { changedItems, getNextValue } from '../accordion.utils';

/** Render counts per item, reset per test. */
const renders = createRenderCounter();
const countRender = renders.count;

beforeEach(() => {
  renders.clear();
  commits.clear();
});

const ITEMS = ['a', 'b', 'c', 'd'];

/** Counts its renders and shows the item's expanded state. */
function ItemProbe() {
  const { value, isExpanded } = useItemContext();
  countRender(value);
  return (
    <Text testID={`state-${value}`}>{isExpanded ? 'open' : 'closed'}</Text>
  );
}

/** Commits per item subtree (the Item and everything under it). */
const commits = createCommitCounter();

function Items() {
  return (
    <>
      {ITEMS.map((value) => (
        <Committed key={value} id={value} counter={commits}>
          <Item value={value}>
            <Trigger testID={`trigger-${value}`}>
              <Text>{value}</Text>
            </Trigger>
            <ItemProbe />
            <Content>
              <Text testID={`content-${value}`}>{value} content</Text>
            </Content>
          </Item>
        </Committed>
      ))}
    </>
  );
}

const state = (value: string) =>
  screen.getByTestId(`state-${value}`).props.children;
const press = (value: string) =>
  fireEvent.press(screen.getByTestId(`trigger-${value}`));

const expandedItems = () => ITEMS.filter((value) => state(value) === 'open');

function renderAccordion(props: RootProps, ref?: React.Ref<RootRef>) {
  return render(
    <Root ref={ref} {...props}>
      <Items />
    </Root>
  );
}

describe('Accordion primitive utils', () => {
  it('reports every item expanded before or after as changed', async () => {
    expect(changedItems(undefined, 'a')).toEqual(['a']);
    expect(changedItems('a', 'b')).toEqual(['a', 'b']);
    expect(changedItems(['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'b', 'c']);
    expect(changedItems('', undefined)).toEqual(['']);
  });

  it('computes the next value for single mode', async () => {
    expect(getNextValue(undefined, 'a', 'single', true)).toBe('a');
    expect(getNextValue('a', 'b', 'single', true)).toBe('b');
    expect(getNextValue('a', 'a', 'single', true)).toBeUndefined();
    expect(getNextValue('a', 'a', 'single', false)).toBe('a');
  });

  it('computes the next value for multiple mode', async () => {
    expect(getNextValue(undefined, 'a', 'multiple', true)).toEqual(['a']);
    expect(getNextValue(['a'], 'b', 'multiple', true)).toEqual(['a', 'b']);
    expect(getNextValue(['a', 'b'], 'a', 'multiple', true)).toEqual(['b']);
  });

  it('returns the same value when a press changes nothing', async () => {
    const current = ['a'];
    expect(getNextValue(current, 'a', 'multiple', false)).toBe(current);
  });
});

describe('Accordion primitive, uncontrolled', () => {
  it('expands the default value and toggles on press', async () => {
    await renderAccordion({ defaultValue: 'b' });
    expect(expandedItems()).toEqual(['b']);
    expect(screen.queryByTestId('content-b')).not.toBeNull();
    expect(screen.queryByTestId('content-a')).toBeNull();

    await press('c');
    expect(expandedItems()).toEqual(['c']);

    await press('c');
    expect(expandedItems()).toEqual([]);
  });

  it('re-renders only the items that open or close', async () => {
    await renderAccordion({ defaultValue: 'a' });
    renders.clear();
    commits.clear();

    await press('b');

    // a closes, b opens; the subtrees of c and d do not render at all.
    expect(commits.ids()).toEqual(['a', 'b']);
    expect(renders.get('a')).toBe(1);
    expect(renders.get('b')).toBe(1);
    expect(renders.has('c')).toBe(false);
    expect(renders.has('d')).toBe(false);
  });

  it('wakes only the affected items through useItemState', async () => {
    function Row({ value }: { value: string }) {
      const { isExpanded } = useItemState(value);
      countRender(`row-${value}`);
      return (
        <Item value={value}>
          <Trigger testID={`trigger-${value}`} />
          <Text testID={`state-${value}`}>
            {isExpanded ? 'open' : 'closed'}
          </Text>
        </Item>
      );
    }
    await render(
      <Root selectionMode="multiple">
        {ITEMS.map((value) => (
          <Row key={value} value={value} />
        ))}
      </Root>
    );
    renders.clear();

    await press('c');
    expect(expandedItems()).toEqual(['c']);
    expect(renders.names()).toEqual(['row-c']);
  });

  it('keeps several items open in multiple mode', async () => {
    const onValueChange = jest.fn();
    await renderAccordion({ selectionMode: 'multiple', onValueChange });

    await press('a');
    await press('c');
    expect(expandedItems()).toEqual(['a', 'c']);
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'c']);

    renders.clear();
    await press('a');
    expect(expandedItems()).toEqual(['c']);
    expect(renders.names()).toEqual(['a']);
  });

  it('keeps the open item open when not collapsible', async () => {
    const onValueChange = jest.fn();
    await renderAccordion({
      defaultValue: 'a',
      isCollapsible: false,
      onValueChange,
    });

    await press('a');
    expect(expandedItems()).toEqual(['a']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ignores presses when the root is disabled', async () => {
    const onValueChange = jest.fn();
    await renderAccordion({ isDisabled: true, onValueChange });

    await press('a');
    expect(expandedItems()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ignores presses on a disabled item', async () => {
    await render(
      <Root>
        <Item value="a" isDisabled>
          <Trigger testID="trigger-a" />
          <ItemProbe />
        </Item>
      </Root>
    );

    await press('a');
    expect(state('a')).toBe('closed');
  });
});

describe('Accordion primitive, controlled', () => {
  function Controlled({
    initial,
    accept = true,
    onRequest,
  }: {
    initial?: string;
    accept?: boolean;
    onRequest?: (value: string | undefined) => void;
  }) {
    const [value, setValue] = useState<string | undefined>(initial);
    return (
      <>
        <Root
          value={value}
          onValueChange={(next: string | undefined) => {
            onRequest?.(next);
            if (accept) setValue(next);
          }}
        >
          <Items />
        </Root>
        <Text testID="parent-value">{String(value)}</Text>
      </>
    );
  }

  it('follows the accepted value', async () => {
    const onRequest = jest.fn();
    await render(<Controlled initial="a" onRequest={onRequest} />);
    expect(expandedItems()).toEqual(['a']);

    await press('b');
    expect(onRequest).toHaveBeenCalledWith('b');
    expect(expandedItems()).toEqual(['b']);
    expect(screen.getByTestId('parent-value').props.children).toBe('b');
  });

  it('does not expand an item when the parent rejects the change', async () => {
    const onRequest = jest.fn();
    await render(
      <Controlled initial="a" accept={false} onRequest={onRequest} />
    );

    await press('b');
    expect(onRequest).toHaveBeenCalledWith('b');
    expect(expandedItems()).toEqual(['a']);

    // The rejected request is not the base of the next one.
    await press('a');
    expect(onRequest).toHaveBeenLastCalledWith(undefined);
  });

  it('applies value changes made outside the accordion', async () => {
    function External() {
      const [value, setValue] = useState<string | undefined>('a');
      return (
        <>
          <Root value={value} onValueChange={setValue}>
            <Items />
          </Root>
          <Text testID="open-d" onPress={() => setValue('d')}>
            open d
          </Text>
        </>
      );
    }
    await render(<External />);

    await fireEvent.press(screen.getByTestId('open-d'));
    expect(expandedItems()).toEqual(['d']);
  });
});

describe('Accordion primitive store settings', () => {
  it('applies a root setting change to every item', async () => {
    function Toggleable() {
      const [isDisabled, setIsDisabled] = useState(false);
      return (
        <>
          <Root isDisabled={isDisabled}>
            <Items />
          </Root>
          <Text testID="disable" onPress={() => setIsDisabled(true)}>
            disable
          </Text>
        </>
      );
    }
    await render(<Toggleable />);

    await fireEvent.press(screen.getByTestId('disable'));
    await press('a');
    expect(expandedItems()).toEqual([]);
    expect(
      screen.getByTestId('trigger-a').props.accessibilityState.disabled
    ).toBe(true);
  });

  it('does not wake items when the root re-renders with equal settings', async () => {
    let rerenderRoot: (() => void) | undefined;
    function Parent() {
      const [, setTick] = useState(0);
      rerenderRoot = () => setTick((tick) => tick + 1);
      return <MemoRoot />;
    }
    // Children are created once, so only the store can wake them.
    const items = <Items />;
    function MemoRoot() {
      return <Root selectionMode="multiple">{items}</Root>;
    }
    await render(<Parent />);
    commits.clear();

    await act(() => rerenderRoot?.());
    expect(commits.size).toBe(0);
  });
});

describe('Accordion primitive ref', () => {
  it('reads the value without rendering', async () => {
    const ref = createRef<RootRef>();
    await renderAccordion({ defaultValue: 'b' }, ref);
    expect(ref.current?.getValue()).toBe('b');

    await press('d');
    expect(ref.current?.getValue()).toBe('d');
  });

  it('returns an empty array for an empty multiple accordion', async () => {
    const ref = createRef<RootRef>();
    await renderAccordion({ selectionMode: 'multiple' }, ref);
    expect(ref.current?.getValue()).toEqual([]);
  });

  it('keeps the native view methods on the ref', async () => {
    const ref = createRef<RootRef>();
    await renderAccordion({}, ref);
    expect(typeof ref.current?.measure).toBe('function');
  });

  it('notifies subscribers of changes only', async () => {
    const ref = createRef<RootRef>();
    await renderAccordion({ defaultValue: 'a' }, ref);
    const callback = jest.fn();
    const unsubscribe = ref.current!.subscribe({ callback });
    expect(callback).not.toHaveBeenCalled();

    await press('b');
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenLastCalledWith('b', 'a');

    unsubscribe();
    await press('c');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes when the abort signal aborts', async () => {
    const ref = createRef<RootRef>();
    await renderAccordion({}, ref);
    const controller = new AbortController();
    const callback = jest.fn();
    ref.current!.subscribe({ callback, signal: controller.signal });

    await press('a');
    expect(callback).toHaveBeenCalledTimes(1);

    controller.abort();
    await press('b');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('reports accepted controlled values, not rejected requests', async () => {
    const ref = createRef<RootRef>();
    const callback = jest.fn();
    await render(
      <Root ref={ref} value="a" onValueChange={() => {}}>
        <Items />
      </Root>
    );
    ref.current!.subscribe({ callback });

    await press('b');
    expect(callback).not.toHaveBeenCalled();
    expect(ref.current!.getValue()).toBe('a');
  });
});

describe('useAccordion (public root context)', () => {
  function ValueProbe() {
    const { value } = useRootContext();
    countRender('probe');
    return <Text testID="root-value">{JSON.stringify(value ?? null)}</Text>;
  }

  function Wrapper({
    children,
    ...props
  }: RootProps & { children: ReactNode }) {
    return (
      <Root {...props}>
        {children}
        <Items />
      </Root>
    );
  }

  it('re-renders with every value change', async () => {
    await render(
      <Wrapper selectionMode="multiple">
        <ValueProbe />
      </Wrapper>
    );
    expect(screen.getByTestId('root-value').props.children).toBe('[]');

    await press('a');
    await press('b');
    expect(screen.getByTestId('root-value').props.children).toBe('["a","b"]');
  });

  it('sets the value through onValueChange', async () => {
    let setValue: ((value: string) => void) | undefined;
    function Setter() {
      setValue = useRootContext().onValueChange as (value: string) => void;
      return null;
    }
    await render(
      <Wrapper>
        <Setter />
      </Wrapper>
    );

    await act(() => setValue?.('c'));
    expect(expandedItems()).toEqual(['c']);
  });
});

// --------------------------------------------------
// StrictMode: mount → cleanup → mount must not break or duplicate anything
// --------------------------------------------------

type Store = ReturnType<typeof useRootStore>;

/** Hands the Accordion's store to the test (reading it does not subscribe). */
function StoreProbe({ onStore }: { onStore: (store: Store) => void }) {
  onStore(useRootStore());
  return null;
}

describe.each(renderModes)('Accordion primitive, %s', (_mode, renderIn) => {
  it('toggles and commits only the items that open or close', async () => {
    await renderIn(
      <Root defaultValue="a">
        <Items />
      </Root>
    );
    commits.clear();

    await press('b');

    expect(expandedItems()).toEqual(['b']);
    expect(commits.ids()).toEqual(['a', 'b']);
  });

  it('calls onValueChange once per press', async () => {
    const onValueChange = jest.fn();
    await renderIn(
      <Root onValueChange={onValueChange}>
        <Items />
      </Root>
    );

    await press('a');
    await press('b');

    expect(onValueChange.mock.calls).toEqual([['a'], ['b']]);
  });

  it('follows a controlled value and keeps a rejected one out', async () => {
    function Controlled({ accept }: { accept: boolean }) {
      const [value, setValue] = useState<string | undefined>('a');
      return (
        <Root
          value={value}
          onValueChange={(next: string | undefined) => {
            if (accept) setValue(next);
          }}
        >
          <Items />
        </Root>
      );
    }
    const { rerender } = await renderIn(<Controlled accept={false} />);
    await press('b');
    expect(expandedItems()).toEqual(['a']);

    await rerender(<Controlled accept />);
    await press('b');
    expect(expandedItems()).toEqual(['b']);
  });

  it('notifies a ref subscriber once per change', async () => {
    const ref = createRef<RootRef>();
    await renderIn(
      <Root ref={ref} defaultValue="a">
        <Items />
      </Root>
    );
    const callback = jest.fn();
    ref.current!.subscribe({ callback });

    await press('b');

    expect(callback.mock.calls).toEqual([['b', 'a']]);
    expect(ref.current!.getValue()).toBe('b');
  });

  it('subscribes each item once while mounted', async () => {
    let store: Store | undefined;
    await renderIn(
      <Root defaultValue="a">
        <StoreProbe onStore={(next) => (store = next)} />
        <Items />
      </Root>
    );

    // One subscription per item: StrictMode's second mount must replace
    // the first, not add to it.
    expect(countSubscribers(store!.config)).toBe(ITEMS.length);
    for (const value of ITEMS) {
      expect(countSubscribers(store!.expanded.at(value))).toBe(1);
    }
    // The keyed selector follows the value with one subscription.
    expect(countSubscribers(store!.value)).toBe(1);
  });
});

// --------------------------------------------------
// Leaks: nothing stays subscribed after unmount
// --------------------------------------------------

describe.each(renderModes)(
  'Accordion primitive leaks, %s',
  (_mode, renderIn) => {
    it('releases every subscription when the Accordion unmounts', async () => {
      let store: Store | undefined;
      const { unmount } = await renderIn(
        <Root defaultValue="a">
          <StoreProbe onStore={(next) => (store = next)} />
          <Items />
        </Root>
      );
      await press('b');

      await unmount();

      expect(countSubscribers(store!.config)).toBe(0);
      for (const value of ITEMS) {
        expect(countSubscribers(store!.expanded.at(value))).toBe(0);
      }
      expect(countSubscribers(store!.value)).toBe(0);
    });

    it('releases the subscription of a removed item', async () => {
      let store: Store | undefined;
      let removeC: (() => void) | undefined;
      function List() {
        const [values, setValues] = useState(ITEMS);
        removeC = () => setValues(ITEMS.filter((value) => value !== 'c'));
        return (
          <Root>
            <StoreProbe onStore={(next) => (store = next)} />
            {values.map((value) => (
              <Item key={value} value={value}>
                <Trigger testID={`trigger-${value}`} />
              </Item>
            ))}
          </Root>
        );
      }
      await renderIn(<List />);

      await act(() => removeC?.());

      expect(countSubscribers(store!.expanded.at('c'))).toBe(0);
      expect(countSubscribers(store!.expanded.at('a'))).toBe(1);
      expect(countSubscribers(store!.config)).toBe(ITEMS.length - 1);
    });

    it('releases a useAccordion consumer when it unmounts', async () => {
      let store: Store | undefined;
      let hideConsumer: (() => void) | undefined;
      function Consumer() {
        useRootContext();
        return null;
      }
      function Tree() {
        const [isShown, setIsShown] = useState(true);
        hideConsumer = () => setIsShown(false);
        return (
          <Root>
            <StoreProbe onStore={(next) => (store = next)} />
            {isShown ? <Consumer /> : null}
          </Root>
        );
      }
      await renderIn(<Tree />);
      const withConsumer = countSubscribers(store!.value);

      await act(() => hideConsumer?.());

      expect(countSubscribers(store!.value)).toBe(withConsumer - 1);
    });

    it('releases a ref subscription on unsubscribe and on abort', async () => {
      let store: Store | undefined;
      const ref = createRef<RootRef>();
      await renderIn(
        <Root ref={ref}>
          <StoreProbe onStore={(next) => (store = next)} />
        </Root>
      );
      const baseline = countSubscribers(store!.value);

      const unsubscribe = ref.current!.subscribe({ callback: jest.fn() });
      const controller = new AbortController();
      ref.current!.subscribe({
        callback: jest.fn(),
        signal: controller.signal,
      });
      expect(countSubscribers(store!.value)).toBe(baseline + 2);

      unsubscribe();
      controller.abort();
      expect(countSubscribers(store!.value)).toBe(baseline);
    });
  }
);
