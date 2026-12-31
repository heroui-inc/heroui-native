import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef, memo, useState } from 'react';
import {
  Committed,
  createCommitCounter,
  pressByTestId,
  renderModes,
} from 'test-utils';
import { Item, Root, useStore, type RootRef } from '..';

const commits = createCommitCounter();
beforeEach(() => commits.clear());

const OPTIONS = ['a', 'b', 'c', 'd'];

/** Memoized: only the store can wake an option, never a parent re-render. */
const Options = memo(function Options() {
  return OPTIONS.map((value) => (
    <Committed key={value} id={value} counter={commits}>
      <Item value={value} testID={value} />
    </Committed>
  ));
});

const selected = () =>
  OPTIONS.filter(
    (value) => screen.getByTestId(value).props.accessibilityState.checked
  );

describe.each(renderModes)('CheckboxGroup (%s)', (_mode, renderIn) => {
  it.each(['controlled', 'uncontrolled'])(
    'toggles options and commits only the pressed one in %s mode',
    async (mode) => {
      const ref = createRef<RootRef>();
      const request = jest.fn();
      const accepted = jest.fn();

      function Group() {
        const [value, setValue] = useState(['a']);

        return (
          <Root
            ref={ref}
            defaultValue={['a']}
            value={mode === 'controlled' ? value : undefined}
            onValueChange={(next) => {
              request(next);
              if (mode === 'controlled') setValue(next);
            }}
          >
            <Options />
          </Root>
        );
      }

      await renderIn(<Group />);
      expect(typeof ref.current?.measure).toBe('function');
      expect(selected()).toEqual(['a']);
      const stop = ref.current!.subscribe({ callback: accepted });
      expect(accepted).not.toHaveBeenCalled();
      commits.clear();

      await pressByTestId('c');
      expect(selected()).toEqual(['a', 'c']);
      expect(commits.ids()).toEqual(['c']);

      await pressByTestId('a');
      await pressByTestId('a');
      // The order is the order of selection
      expect(ref.current?.getValue()).toEqual(['c', 'a']);
      expect(request.mock.calls).toEqual([[['a', 'c']], [['c']], [['c', 'a']]]);
      expect(accepted.mock.calls).toEqual([
        [['a', 'c'], ['a']],
        [['c'], ['a', 'c']],
        [['c', 'a'], ['c']],
      ]);

      stop();
      stop();
      await pressByTestId('b');
      expect(accepted).toHaveBeenCalledTimes(3);
    }
  );

  it('releases options and ref listeners', async () => {
    const ref = createRef<RootRef>();
    let store!: ReturnType<typeof useStore>;

    function Probe() {
      store = useStore();
      return null;
    }

    const { unmount } = await renderIn(
      <Root ref={ref}>
        <Options />
        <Probe />
      </Root>
    );
    for (const value of OPTIONS) {
      expect(countSubscribers(store.selected.at(value))).toBe(1);
    }

    const controller = new AbortController();
    const options = { callback: jest.fn(), signal: controller.signal };
    const stop = ref.current!.subscribe(options);
    expect(countSubscribers(store.value)).toBe(1);
    stop();
    expect(countSubscribers(store.value)).toBe(0);

    ref.current!.subscribe(options);
    controller.abort();
    ref.current!.subscribe(options);
    expect(countSubscribers(store.value)).toBe(0);
    await act(() => store.setValue(['a']));
    expect(options.callback).not.toHaveBeenCalled();

    await unmount();
    for (const value of OPTIONS) {
      expect(countSubscribers(store.selected.at(value))).toBe(0);
    }
    expect(countSubscribers(store.config)).toBe(0);
  });
});

it('lets a controlled parent cap the selection by not accepting a request', async () => {
  const ref = createRef<RootRef>();
  function Group() {
    const [value, setValue] = useState<string[]>([]);
    return (
      <Root
        ref={ref}
        value={value}
        onValueChange={(next) => {
          if (next.length <= 2) setValue(next);
        }}
      >
        <Options />
      </Root>
    );
  }
  await render(<Group />);
  await pressByTestId('a');
  await pressByTestId('b');
  const callback = jest.fn();
  ref.current!.subscribe({ callback });

  await pressByTestId('c');
  expect(selected()).toEqual(['a', 'b']);
  expect(callback).not.toHaveBeenCalled();

  await pressByTestId('a');
  await pressByTestId('c');
  expect(selected()).toEqual(['b', 'c']);
});

it('applies a value set from outside and commits only the changed options', async () => {
  let select!: (value: string[]) => void;
  function Outside() {
    const [value, setValue] = useState(['a']);
    select = setValue;
    return (
      <Root value={value}>
        <Options />
      </Root>
    );
  }
  await render(<Outside />);
  commits.clear();

  await act(() => select(['a', 'd']));

  expect(selected()).toEqual(['a', 'd']);
  expect(commits.ids()).toEqual(['d']);
});

it('reaches every option when a group setting changes', async () => {
  const { rerender } = await render(
    <Root>
      <Options />
    </Root>
  );
  commits.clear();

  await rerender(
    <Root isDisabled>
      <Options />
    </Root>
  );

  expect(commits.ids()).toEqual(OPTIONS);
  for (const value of OPTIONS) {
    expect(screen.getByTestId(value)).toBeDisabled();
  }
});
