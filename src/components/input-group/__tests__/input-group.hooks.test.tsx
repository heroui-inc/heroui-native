import { externalStore, type ExternalStore } from '@heroui-native/react-store';
import { countSubscribers } from '@heroui-native/signals/testing';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, Fragment, StrictMode, useState } from 'react';
import {
  Committed,
  createCommitCounter,
  createRenderCounter,
} from 'test-utils';
import {
  InputGroup,
  useInputSubscription,
  type InputRef,
} from '../../../../test-utils/input-group';
import { useStore } from '../input-group.hooks';

jest.mock('@heroui-native/react-store', () => {
  const actual = jest.requireActual<
    typeof import('@heroui-native/react-store')
  >('@heroui-native/react-store');
  return { ...actual, externalStore: jest.fn(actual.externalStore) };
});

function subscriberCount(store: ExternalStore<unknown>) {
  const { calls, results } = jest.mocked(externalStore).mock;
  const index = results.findIndex((result) => result.value === store);

  return countSubscribers(calls[index]![0]);
}

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('InputGroup hooks (%s)', (_mode, wrapper) => {
  it('only commits the input for a changed measurement and releases its subscriptions', async () => {
    const commits = createCommitCounter();
    let store!: ReturnType<typeof useStore>;

    function Probe() {
      store = useStore();
      return null;
    }

    const tree = (showInput: boolean) => (
      <InputGroup>
        <Probe />
        <Committed counter={commits} id="prefix">
          <InputGroup.Prefix testID="prefix" />
        </Committed>
        {showInput && (
          <Committed counter={commits} id="input">
            <InputGroup.Input />
          </Committed>
        )}
        <Committed counter={commits} id="suffix">
          <InputGroup.Suffix testID="suffix" />
        </Committed>
      </InputGroup>
    );

    const { rerender, unmount } = await render(tree(true), { wrapper });
    const initial = store;
    expect(subscriberCount(initial.padding)).toBe(1);
    expect(subscriberCount(initial.disabled)).toBe(3);

    for (const side of ['prefix', 'suffix'] as const) {
      const event = { nativeEvent: { layout: { width: 34 } } };
      commits.clear();
      await fireEvent(screen.getByTestId(side), 'layout', event);
      expect(commits.ids()).toEqual(['input']);
      expect(commits.get('input')).toBe(1);

      commits.clear();
      await fireEvent(screen.getByTestId(side), 'layout', event);
      expect(commits.size).toBe(0);
    }

    await rerender(tree(false));
    expect(store).toBe(initial);
    expect(subscriberCount(initial.padding)).toBe(0);
    expect(subscriberCount(initial.disabled)).toBe(2);

    await unmount();
    expect(subscriberCount(initial.disabled)).toBe(0);
  });

  it('keeps the measured padding stable across controlled edits and follows a changing disabled override', async () => {
    let store!: ReturnType<typeof useStore>;
    function Probe() {
      store = useStore();
      return null;
    }

    const tree = (value: string, isDisabled?: boolean) => (
      <InputGroup isDisabled>
        <Probe />
        <InputGroup.Prefix testID="prefix" />
        <InputGroup.Input
          testID="field"
          value={value}
          isDisabled={isDisabled}
        />
      </InputGroup>
    );

    const { rerender, unmount } = await render(tree('a', false), { wrapper });
    await fireEvent(screen.getByTestId('prefix'), 'layout', {
      nativeEvent: { layout: { width: 34 } },
    });
    const padding = store.padding.get();
    expect(padding).toEqual({ paddingStart: 34 });
    expect(subscriberCount(store.disabled)).toBe(1);

    await rerender(tree('ab', false));
    expect(store.padding.get()).toBe(padding);
    expect(screen.getByTestId('field').props.editable).toBe(true);

    await rerender(tree('abc'));
    expect(subscriberCount(store.disabled)).toBe(2);
    expect(screen.getByTestId('field').props.editable).toBe(false);

    await rerender(tree('abcd', false));
    expect(subscriberCount(store.disabled)).toBe(1);
    expect(screen.getByTestId('field').props.editable).toBe(true);
    expect(subscriberCount(store.padding)).toBe(1);

    await unmount();
    expect(subscriberCount(store.disabled)).toBe(0);
    expect(subscriberCount(store.padding)).toBe(0);
  });

  it('only updates parts that inherit a changed disabled flag', async () => {
    const commits = createCommitCounter();
    const parts = (
      <>
        <Committed counter={commits} id="prefix">
          <InputGroup.Prefix />
        </Committed>
        <Committed counter={commits} id="inherited">
          <InputGroup.Input />
        </Committed>
        <Committed counter={commits} id="override">
          <InputGroup.Input isDisabled={false} />
        </Committed>
      </>
    );

    const tree = (isDisabled: boolean) => (
      <InputGroup isDisabled={isDisabled}>{parts}</InputGroup>
    );

    const { rerender } = await render(tree(false), { wrapper });
    commits.clear();
    await rerender(tree(true));
    expect(commits.ids()).toEqual(['inherited', 'prefix']);

    commits.clear();
    await rerender(tree(true));
    expect(commits.size).toBe(0);
  });

  it.each(['controlled', 'uncontrolled'])(
    'observes %s text without rerendering analytics',
    async (mode) => {
      const renders = createRenderCounter();
      const ref = createRef<InputRef>();
      const callback = jest.fn();

      function Field() {
        const [value, setValue] = useState('');
        return (
          <InputGroup>
            <InputGroup.Input
              testID="field"
              ref={ref}
              value={mode === 'controlled' ? value : undefined}
              onChangeText={mode === 'controlled' ? setValue : undefined}
            />
          </InputGroup>
        );
      }

      function Form() {
        renders.count('form');
        useInputSubscription(ref, { callback });
        return <Field />;
      }

      await render(<Form />, { wrapper });
      renders.clear();
      await fireEvent.changeText(screen.getByTestId('field'), 'a');
      await fireEvent.changeText(screen.getByTestId('field'), 'ab');
      expect(callback.mock.calls).toEqual([
        ['a', ''],
        ['ab', 'a'],
      ]);
      expect(renders.names()).toEqual([]);
    }
  );
});
