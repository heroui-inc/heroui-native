import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import {
  Committed,
  createCommitCounter,
  createRenderCounter,
  renderModes,
} from 'test-utils';
import {
  Content,
  Label,
  List,
  Root,
  Trigger,
  useRootContext,
  useRootStore,
  useTriggerContext,
  useTriggerState,
} from '../tabs';
import type { RootProps, RootRef } from '../tabs.types';

/** Render counts per trigger, reset per test. */
const renders = createRenderCounter();
const countRender = renders.count;

/** Commits per trigger subtree and per panel subtree. */
const commits = createCommitCounter();

beforeEach(() => {
  renders.clear();
  commits.clear();
});

const TABS = ['a', 'b', 'c', 'd'];

/** Counts its renders and shows the trigger's selected state. */
function TriggerProbe() {
  const { value, isSelected } = useTriggerContext();
  countRender(value);
  return <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>;
}

/** Triggers and panels, created once so only the store can wake them. */
function Tabs() {
  return (
    <>
      <List>
        {TABS.map((value) => (
          <Committed key={value} id={value} counter={commits}>
            <Trigger value={value} testID={`trigger-${value}`}>
              <Label>{value}</Label>
              <TriggerProbe />
            </Trigger>
          </Committed>
        ))}
      </List>
      {TABS.map((value) => (
        <Committed key={value} id={`panel-${value}`} counter={commits}>
          <Content value={value} testID={`panel-${value}`}>
            <Text>{value} content</Text>
          </Content>
        </Committed>
      ))}
    </>
  );
}

const state = (value: string) =>
  screen.getByTestId(`state-${value}`).props.children;
const press = (value: string) =>
  fireEvent.press(screen.getByTestId(`trigger-${value}`));

const selectedTabs = () => TABS.filter((value) => state(value) === 'on');
const shownPanels = () =>
  TABS.filter((value) => screen.queryByTestId(`panel-${value}`) !== null);

function renderTabs(props: RootProps, ref?: React.Ref<RootRef>) {
  return render(
    <Root ref={ref} {...props}>
      <Tabs />
    </Root>
  );
}

type Store = ReturnType<typeof useRootStore>;

/** Hands the Tabs store to the test (reading it does not subscribe). */
function StoreProbe({ onStore }: { onStore: (store: Store) => void }) {
  onStore(useRootStore());
  return null;
}

describe('Tabs primitive, uncontrolled', () => {
  it('selects the default value and switches on press', async () => {
    await renderTabs({ defaultValue: 'b' });
    expect(selectedTabs()).toEqual(['b']);
    expect(shownPanels()).toEqual(['b']);

    await press('d');
    expect(selectedTabs()).toEqual(['d']);
    expect(shownPanels()).toEqual(['d']);
  });

  it('selects nothing without a default value', async () => {
    await renderTabs({});
    expect(selectedTabs()).toEqual([]);
    expect(shownPanels()).toEqual([]);
  });

  it('reports a change once and ignores pressing the selected tab', async () => {
    const onValueChange = jest.fn();
    await renderTabs({ defaultValue: 'a', onValueChange });

    await press('a');
    expect(onValueChange).not.toHaveBeenCalled();

    await press('c');
    expect(onValueChange.mock.calls).toEqual([['c']]);
  });

  it('wakes only the affected triggers through useTriggerState', async () => {
    function Row({ value }: { value: string }) {
      const { isSelected } = useTriggerState(value);
      countRender(`row-${value}`);
      return (
        <>
          <Trigger value={value} testID={`trigger-${value}`} />
          <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>
        </>
      );
    }
    await render(
      <Root defaultValue="a">
        {TABS.map((value) => (
          <Row key={value} value={value} />
        ))}
      </Root>
    );
    renders.clear();

    await press('c');
    expect(selectedTabs()).toEqual(['c']);
    expect(renders.names()).toEqual(['row-a', 'row-c']);
  });

  it('ignores presses on a disabled trigger', async () => {
    const onValueChange = jest.fn();
    await render(
      <Root defaultValue="a" onValueChange={onValueChange}>
        <Trigger value="a" testID="trigger-a">
          <TriggerProbe />
        </Trigger>
        <Trigger value="b" testID="trigger-b" disabled>
          <TriggerProbe />
        </Trigger>
      </Root>
    );

    await press('b');
    expect(state('b')).toBe('off');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(
      screen.getByTestId('trigger-b').props.accessibilityState.disabled
    ).toBe(true);
  });
});

describe('Tabs primitive, controlled', () => {
  function Controlled({
    initial,
    accept = true,
    onRequest,
  }: {
    initial: string;
    accept?: boolean;
    onRequest?: (value: string) => void;
  }) {
    const [value, setValue] = useState(initial);
    return (
      <>
        <Root
          value={value}
          onValueChange={(next) => {
            onRequest?.(next);
            if (accept) setValue(next);
          }}
        >
          <Tabs />
        </Root>
        <Text testID="parent-value">{value}</Text>
      </>
    );
  }

  it('follows the accepted value', async () => {
    const onRequest = jest.fn();
    await render(<Controlled initial="a" onRequest={onRequest} />);
    expect(selectedTabs()).toEqual(['a']);

    await press('b');
    expect(onRequest).toHaveBeenCalledWith('b');
    expect(selectedTabs()).toEqual(['b']);
    expect(shownPanels()).toEqual(['b']);
    expect(screen.getByTestId('parent-value').props.children).toBe('b');
  });

  it('applies value changes made outside the tabs', async () => {
    function External() {
      const [value, setValue] = useState('a');
      return (
        <>
          <Root value={value} onValueChange={setValue}>
            <Tabs />
          </Root>
          <Text testID="select-d" onPress={() => setValue('d')}>
            select d
          </Text>
        </>
      );
    }
    await render(<External />);

    await fireEvent.press(screen.getByTestId('select-d'));
    expect(selectedTabs()).toEqual(['d']);
    expect(shownPanels()).toEqual(['d']);
  });
});

describe('Tabs primitive store settings', () => {
  it('applies a root setting change to every trigger', async () => {
    function ExtraProbe({ value }: { value: string }) {
      const { config } = useTriggerContext();
      return <Text testID={`extra-${value}`}>{String(config.extra)}</Text>;
    }
    function Toggleable() {
      const [extra, setExtra] = useState('one');
      return (
        <>
          <Root defaultValue="a" extra={extra}>
            {TABS.map((value) => (
              <Trigger key={value} value={value}>
                <ExtraProbe value={value} />
              </Trigger>
            ))}
          </Root>
          <Text testID="change" onPress={() => setExtra('two')}>
            change
          </Text>
        </>
      );
    }
    await render(<Toggleable />);

    await fireEvent.press(screen.getByTestId('change'));
    for (const value of TABS) {
      expect(screen.getByTestId(`extra-${value}`).props.children).toBe('two');
    }
  });

  it('does not wake triggers when the root re-renders with equal settings', async () => {
    let rerenderRoot: (() => void) | undefined;
    function Parent() {
      const [, setTick] = useState(0);
      rerenderRoot = () => setTick((tick) => tick + 1);
      return <MemoRoot />;
    }
    // Children are created once, so only the store can wake them.
    const tabs = <Tabs />;
    function MemoRoot() {
      return <Root defaultValue="a">{tabs}</Root>;
    }
    await render(<Parent />);
    commits.clear();

    await act(() => rerenderRoot?.());
    expect(commits.size).toBe(0);
  });
});

describe('Tabs primitive ref', () => {
  it('reads the value without rendering', async () => {
    const ref = createRef<RootRef>();
    await renderTabs({ defaultValue: 'b' }, ref);
    expect(ref.current?.getValue()).toBe('b');

    await press('d');
    expect(ref.current?.getValue()).toBe('d');
  });

  it('keeps the native view methods on the ref', async () => {
    const ref = createRef<RootRef>();
    await renderTabs({}, ref);
    expect(typeof ref.current?.measure).toBe('function');
  });

  it('notifies subscribers of changes only', async () => {
    const ref = createRef<RootRef>();
    await renderTabs({ defaultValue: 'a' }, ref);
    const callback = jest.fn();
    const unsubscribe = ref.current!.subscribe({ callback });
    expect(callback).not.toHaveBeenCalled();

    await press('b');
    expect(callback.mock.calls).toEqual([['b', 'a']]);

    unsubscribe();
    await press('c');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes when the abort signal aborts', async () => {
    const ref = createRef<RootRef>();
    await renderTabs({ defaultValue: 'a' }, ref);
    const controller = new AbortController();
    const callback = jest.fn();
    ref.current!.subscribe({ callback, signal: controller.signal });

    await press('b');
    expect(callback).toHaveBeenCalledTimes(1);

    controller.abort();
    await press('c');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('reports accepted controlled values, not rejected requests', async () => {
    const ref = createRef<RootRef>();
    const callback = jest.fn();
    await render(
      <Root ref={ref} value="a" onValueChange={() => {}}>
        <Tabs />
      </Root>
    );
    ref.current!.subscribe({ callback });

    await press('b');
    expect(callback).not.toHaveBeenCalled();
    expect(ref.current!.getValue()).toBe('a');
  });
});

describe('useTabs (public root context)', () => {
  function ValueProbe() {
    const { value } = useRootContext();
    countRender('probe');
    return <Text testID="root-value">{String(value)}</Text>;
  }

  function Wrapper({
    children,
    ...props
  }: RootProps & { children: ReactNode }) {
    return (
      <Root {...props}>
        {children}
        <Tabs />
      </Root>
    );
  }

  it('re-renders with every value change', async () => {
    await render(
      <Wrapper defaultValue="a">
        <ValueProbe />
      </Wrapper>
    );
    expect(screen.getByTestId('root-value').props.children).toBe('a');

    await press('c');
    expect(screen.getByTestId('root-value').props.children).toBe('c');
  });

  it('sets the value through onValueChange', async () => {
    let setValue: ((value: string) => void) | undefined;
    function Setter() {
      setValue = useRootContext().onValueChange;
      return null;
    }
    await render(
      <Wrapper defaultValue="a">
        <Setter />
      </Wrapper>
    );

    await act(() => setValue?.('c'));
    expect(selectedTabs()).toEqual(['c']);
  });
});

// --------------------------------------------------
// StrictMode: mount → cleanup → mount must not break or duplicate anything
// --------------------------------------------------

describe.each(renderModes)('Tabs primitive, %s', (_mode, renderIn) => {
  it('switches and commits only the previous and the next tab', async () => {
    await renderIn(
      <Root defaultValue="a">
        <Tabs />
      </Root>
    );
    commits.clear();

    await press('b');

    expect(selectedTabs()).toEqual(['b']);
    expect(commits.ids()).toEqual(['a', 'b', 'panel-a', 'panel-b']);
  });

  it('calls onValueChange once per press', async () => {
    const onValueChange = jest.fn();
    await renderIn(
      <Root defaultValue="a" onValueChange={onValueChange}>
        <Tabs />
      </Root>
    );

    await press('b');
    await press('c');

    expect(onValueChange.mock.calls).toEqual([['b'], ['c']]);
  });

  it('follows a controlled value and keeps a rejected one out', async () => {
    function Controlled({ accept }: { accept: boolean }) {
      const [value, setValue] = useState('a');
      return (
        <Root
          value={value}
          onValueChange={(next) => {
            if (accept) setValue(next);
          }}
        >
          <Tabs />
        </Root>
      );
    }
    const { rerender } = await renderIn(<Controlled accept={false} />);
    await press('b');
    expect(selectedTabs()).toEqual(['a']);

    await rerender(<Controlled accept />);
    await press('b');
    expect(selectedTabs()).toEqual(['b']);
  });

  it('notifies a ref subscriber once per change', async () => {
    const ref = createRef<RootRef>();
    await renderIn(
      <Root ref={ref} defaultValue="a">
        <Tabs />
      </Root>
    );
    const callback = jest.fn();
    ref.current!.subscribe({ callback });

    await press('b');

    expect(callback.mock.calls).toEqual([['b', 'a']]);
    expect(ref.current!.getValue()).toBe('b');
  });

  it('subscribes each trigger and panel once while mounted', async () => {
    let store: Store | undefined;
    await renderIn(
      <Root defaultValue="a">
        <StoreProbe onStore={(next) => (store = next)} />
        <Tabs />
      </Root>
    );

    // One subscription per trigger and one per panel: StrictMode's second
    // mount must replace the first, not add to it.
    expect(countSubscribers(store!.config)).toBe(TABS.length);
    for (const value of TABS) {
      expect(countSubscribers(store!.selected.at(value))).toBe(2);
    }
    // Membership is published alongside the value, without a root listener.
    expect(countSubscribers(store!.value)).toBe(0);
  });
});

// --------------------------------------------------
// Leaks: nothing stays subscribed after unmount
// --------------------------------------------------

describe.each(renderModes)('Tabs primitive leaks, %s', (_mode, renderIn) => {
  it('releases every subscription when the Tabs unmounts', async () => {
    let store: Store | undefined;
    const { unmount } = await renderIn(
      <Root defaultValue="a">
        <StoreProbe onStore={(next) => (store = next)} />
        <Tabs />
      </Root>
    );
    await press('b');

    await unmount();

    expect(countSubscribers(store!.config)).toBe(0);
    for (const value of TABS) {
      expect(countSubscribers(store!.selected.at(value))).toBe(0);
    }
    expect(countSubscribers(store!.value)).toBe(0);
  });

  it('releases the subscriptions of a removed tab', async () => {
    let store: Store | undefined;
    let removeC: (() => void) | undefined;
    function Dynamic() {
      const [values, setValues] = useState(TABS);
      removeC = () => setValues(TABS.filter((value) => value !== 'c'));
      return (
        <Root defaultValue="a">
          <StoreProbe onStore={(next) => (store = next)} />
          {values.map((value) => (
            <Trigger key={value} value={value} testID={`trigger-${value}`} />
          ))}
          {values.map((value) => (
            <Content key={value} value={value} />
          ))}
        </Root>
      );
    }
    await renderIn(<Dynamic />);

    await act(() => removeC?.());

    expect(countSubscribers(store!.selected.at('c'))).toBe(0);
    expect(countSubscribers(store!.selected.at('a'))).toBe(2);
    expect(countSubscribers(store!.config)).toBe(TABS.length - 1);
  });

  it('releases a useTabs consumer when it unmounts', async () => {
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
        <Root defaultValue="a">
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
      <Root ref={ref} defaultValue="a">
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
});
