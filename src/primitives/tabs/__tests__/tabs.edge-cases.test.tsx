/**
 * Edge cases of the Tabs primitive: props that change at runtime, unusual
 * values, dynamic tabs and re-entrant subscribers.
 */
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { Text } from 'react-native';
import { pressByTestId } from 'test-utils';
import { Content, Root, Trigger } from '../tabs';
import { useStore, useTriggerContext } from '../tabs.hooks';
import type { RootRef, TabsValue } from '../tabs.types';

type Store = ReturnType<typeof useStore>;

function StoreProbe({ onStore }: { onStore: (store: Store) => void }) {
  onStore(useStore());
  return null;
}

function State({ id }: { id: string }) {
  const { isSelected } = useTriggerContext();
  return <Text testID={`state-${id}`}>{isSelected ? 'on' : 'off'}</Text>;
}

/** A trigger whose testIDs use `id`, so two triggers can share a `value`. */
function TestTrigger({ value, id = value }: { value: string; id?: string }) {
  return (
    <Trigger value={value} testID={`trigger-${id}`}>
      <State id={id} />
    </Trigger>
  );
}

const state = (id: string) => screen.getByTestId(`state-${id}`).props.children;
const press = (id: string) => pressByTestId(`trigger-${id}`);

function Triggers({ values }: { values: string[] }) {
  return values.map((value) => <TestTrigger key={value} value={value} />);
}

describe('switching between controlled and uncontrolled', () => {
  it('deselects everything when a controlled value is removed', async () => {
    let setValue: ((value: string | undefined) => void) | undefined;
    function Switching() {
      const [value, set] = useState<string | undefined>('a');
      setValue = set;
      return (
        <Root value={value} onValueChange={set}>
          <Triggers values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Switching />);
    expect(state('a')).toBe('on');

    await act(() => setValue?.(undefined));
    expect([state('a'), state('b')]).toEqual(['off', 'off']);

    // Uncontrolled from now on: presses select tabs on their own.
    await press('b');
    expect(state('b')).toBe('on');
  });

  it('follows a value prop that appears after mount', async () => {
    let setValue: ((value: string | undefined) => void) | undefined;
    function Switching() {
      const [value, set] = useState<string | undefined>(undefined);
      setValue = set;
      return (
        <Root value={value} defaultValue="a">
          <Triggers values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Switching />);
    expect(state('a')).toBe('on');

    await act(() => setValue?.('b'));
    expect([state('a'), state('b')]).toEqual(['off', 'on']);
  });

  it('ignores defaultValue changes after mount', async () => {
    let setDefault: ((value: string) => void) | undefined;
    function Defaulted() {
      const [defaultValue, set] = useState('a');
      setDefault = set;
      return (
        <Root defaultValue={defaultValue}>
          <Triggers values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Defaulted />);

    await act(() => setDefault?.('b'));
    expect([state('a'), state('b')]).toEqual(['on', 'off']);
  });
});

describe('props changing at runtime', () => {
  it('moves a trigger to its new value and releases the old key', async () => {
    let store: Store | undefined;
    let rename: (() => void) | undefined;
    function Renaming() {
      const [value, setValue] = useState('a');
      rename = () => setValue('z');
      return (
        <Root defaultValue="z">
          <StoreProbe onStore={(next) => (store = next)} />
          <TestTrigger value={value} id="t" />
        </Root>
      );
    }
    await render(<Renaming />);
    expect(state('t')).toBe('off');

    await act(() => rename?.());
    expect(state('t')).toBe('on');
    expect(countSubscribers(store!.selected.at('a'))).toBe(0);
    expect(countSubscribers(store!.selected.at('z'))).toBe(1);
  });

  it('disables a trigger after mount', async () => {
    let disable: (() => void) | undefined;
    function Disabling() {
      const [isDisabled, setIsDisabled] = useState(false);
      disable = () => setIsDisabled(true);
      return (
        <Root defaultValue="a">
          <TestTrigger value="a" />
          <Trigger value="b" testID="trigger-b" disabled={isDisabled}>
            <State id="b" />
          </Trigger>
        </Root>
      );
    }
    await render(<Disabling />);

    await act(() => disable?.());
    await press('b');
    expect([state('a'), state('b')]).toEqual(['on', 'off']);
  });

  it('calls the latest onValueChange', async () => {
    const first = jest.fn();
    const second = jest.fn();
    let swap: (() => void) | undefined;
    function Swapping() {
      const [handler, setHandler] = useState(() => first);
      swap = () => setHandler(() => second);
      return (
        <Root defaultValue="a" onValueChange={handler}>
          <Triggers values={['a', 'b']} />
        </Root>
      );
    }
    await render(<Swapping />);

    await act(() => swap?.());
    await press('b');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('b');
  });
});

describe('unusual values', () => {
  it('treats the empty string as a value', async () => {
    const onValueChange = jest.fn();
    await render(
      <Root defaultValue="a" onValueChange={onValueChange}>
        <TestTrigger value="" id="empty" />
        <TestTrigger value="a" />
      </Root>
    );
    expect(state('empty')).toBe('off');

    await press('empty');
    expect([state('empty'), state('a')]).toEqual(['on', 'off']);
    expect(onValueChange).toHaveBeenCalledWith('');
  });

  it('selects nothing for a value no tab has, and a tab added later', async () => {
    let addTab: (() => void) | undefined;
    function Growing() {
      const [values, setValues] = useState(['a']);
      addTab = () => setValues(['a', 'x']);
      return (
        <Root defaultValue="x">
          <Triggers values={values} />
          {values.map((value) => (
            <Content key={value} value={value} testID={`panel-${value}`} />
          ))}
        </Root>
      );
    }
    await render(<Growing />);
    expect(state('a')).toBe('off');
    expect(screen.queryByTestId('panel-a')).toBeNull();

    await act(() => addTab?.());
    expect(state('x')).toBe('on');
    expect(screen.queryByTestId('panel-x')).not.toBeNull();
  });
});

describe('several changes in one tick', () => {
  it('reports both requests and lands on the last one (controlled)', async () => {
    const onValueChange = jest.fn();
    let store: Store | undefined;
    function Parent() {
      const [value, setValue] = useState('a');
      return (
        <Root
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        >
          <StoreProbe onStore={(next) => (store = next)} />
          <Triggers values={['a', 'b', 'c']} />
        </Root>
      );
    }
    await render(<Parent />);

    await act(() => {
      store!.setValue('b');
      store!.setValue('c');
    });

    expect(onValueChange.mock.calls).toEqual([['b'], ['c']]);
    expect([state('a'), state('b'), state('c')]).toEqual(['off', 'off', 'on']);
  });

  it('does not report a request equal to the latest one', async () => {
    const onValueChange = jest.fn();
    let store: Store | undefined;
    await render(
      <Root defaultValue="a" onValueChange={onValueChange}>
        <StoreProbe onStore={(next) => (store = next)} />
        <Triggers values={['a', 'b']} />
      </Root>
    );

    await act(() => {
      store!.setValue('b');
      store!.setValue('b');
    });

    expect(onValueChange.mock.calls).toEqual([['b']]);
  });
});

describe('ref subscribers', () => {
  it('lets a callback unsubscribe itself and subscribe another', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} defaultValue="a">
        <Triggers values={['a', 'b', 'c']} />
      </Root>
    );
    const later = jest.fn();
    const once = jest.fn((value: TabsValue) => {
      unsubscribe();
      ref.current!.subscribe({ callback: later });
      return value;
    });
    const unsubscribe = ref.current!.subscribe({ callback: once });

    await press('b');
    await press('c');

    expect(once).toHaveBeenCalledTimes(1);
    // Added during the first change, it starts with the next one.
    expect(later.mock.calls).toEqual([['c', 'b']]);
  });

  it('keeps triggers and other subscribers working when a subscriber throws', async () => {
    const ref = createRef<RootRef>();
    let store: Store | undefined;
    await render(
      <Root ref={ref} defaultValue="a">
        <StoreProbe onStore={(next) => (store = next)} />
        <Triggers values={['a', 'b', 'c']} />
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

    // The error reaches the writer after every subscriber ran.
    await act(() => {
      expect(() => store!.setValue('b')).toThrow('app subscriber failed');
    });

    expect(after).toHaveBeenCalledWith('b', 'a');
    expect(state('b')).toBe('on');
    await press('c');
    expect([state('b'), state('c')]).toEqual(['off', 'on']);
  });

  it('never calls a subscriber whose signal is already aborted', async () => {
    const ref = createRef<RootRef>();
    await render(
      <Root ref={ref} defaultValue="a">
        <Triggers values={['a', 'b']} />
      </Root>
    );
    const controller = new AbortController();
    controller.abort();
    const callback = jest.fn();

    ref.current!.subscribe({ callback, signal: controller.signal });
    await press('b');

    expect(callback).not.toHaveBeenCalled();
  });
});
