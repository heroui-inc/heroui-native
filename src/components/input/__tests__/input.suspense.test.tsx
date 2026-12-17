jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: (props: TextInputProps & { 'data-invalid': boolean }) => {
    const React = require('react');
    mockRender();
    React.useLayoutEffect(() => {
      mockCommit(props.value, props['data-invalid']);
    });
    return React.createElement(require('react-native').TextInput, props);
  },
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import { field, minLength } from '@heroui-native/forms';
import { signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, fireEvent, screen } from '@testing-library/react-native';
import {
  createRef,
  startTransition,
  Suspense,
  use,
  useImperativeHandle,
  useState,
  type Dispatch,
} from 'react';
import { View, type TextInputProps } from 'react-native';
import { renderModes } from 'test-utils';
import { Input, type InputProps, type InputRef } from '../index';

const mockRender = jest.fn();
const mockCommit = jest.fn();

type Step = { props: InputProps; wait?: Promise<void> };

function Pause({ wait }: { wait: Promise<void> }) {
  use(wait);
  return null;
}

const input = () => screen.getByTestId('text');

function scenario(initial: InputProps) {
  const ref = createRef<InputRef>();
  const update = createRef<Dispatch<Step>>();
  const gate = Promise.withResolvers<void>();

  function Form() {
    const [{ props, wait }, setStep] = useState<Step>({ props: initial });
    useImperativeHandle(update, () => setStep, []);
    return (
      <Suspense fallback={<View testID="loading" />}>
        <Input {...props} testID="text" ref={ref} />
        {wait && <Pause wait={wait} />}
      </Suspense>
    );
  }

  return {
    ref,
    tree: <Form />,
    suspend(props: InputProps) {
      return act(() => {
        startTransition(() => update.current?.({ props, wait: gate.promise }));
      });
    },
    replace(props: InputProps, hide = false) {
      return act(() =>
        update.current?.({ props, wait: hide ? gate.promise : undefined })
      );
    },
    resume(beforeResolve?: () => void) {
      return act(async () => {
        beforeResolve?.();
        gate.resolve();
        await gate.promise;
      });
    },
  };
}

describe.each(renderModes)('Input with Suspense (%s)', (_mode, renderIn) => {
  it('keeps edits on the committed source until the pending field is ready', async () => {
    const a = signal('first');
    const b = field('second', minLength(2), 'change');
    const read = jest.spyOn(b, 'peek');
    const oldChange = jest.fn();
    const newChange = jest.fn();
    const test = scenario({ bind: a, onChangeText: oldChange });
    const { unmount } = await renderIn(test.tree);
    const node = test.ref.current;
    if (!node) throw Error('Missing input');
    const listener = jest.fn();
    const stop = node.subscribe({ callback: listener });
    await fireEvent(input(), 'focus', { nativeEvent: { target: 1 } });
    await test.suspend({ bind: b, onChangeText: newChange });
    expect(read).toHaveBeenCalled();
    expect(screen.queryByTestId('loading')).toBeNull();
    expect(countSubscribers(b)).toBe(0);
    expect(countSubscribers(b.invalid)).toBe(0);
    await fireEvent.changeText(input(), 'typing');
    expect(a.peek()).toBe('typing');
    expect(b.peek()).toBe('second');
    expect(oldChange).toHaveBeenCalledWith('typing');
    expect(newChange).not.toHaveBeenCalled();
    await act(() => {
      b.change('pending');
      b.change('x');
    });
    expect(input().props.value).toBe('typing');
    expect(input().props['data-invalid']).toBe(false);
    expect(node.getValue()).toBe('typing');
    expect(listener.mock.calls).toEqual([['typing', 'first']]);
    mockCommit.mockClear();
    await test.resume();
    expect(mockCommit.mock.calls).toEqual([['x', true]]);
    expect(test.ref.current).toBe(node);
    expect(input().props['data-focused']).toBe(true);
    expect(input().props.value).toBe('x');
    expect(input().props['data-invalid']).toBe(true);
    expect(node.getValue()).toBe('x');
    expect(countSubscribers(a)).toBe(0);
    await act(() => a.set('ignored'));
    await fireEvent.changeText(input(), 'valid');
    expect(newChange).toHaveBeenCalledWith('valid');
    expect(oldChange).toHaveBeenCalledTimes(1);
    expect(b.peek()).toBe('valid');
    expect(input().props['data-invalid']).toBe(false);
    expect(listener.mock.calls).toEqual([
      ['typing', 'first'],
      ['x', 'typing'],
      ['valid', 'x'],
    ]);
    stop();
    await unmount();
    expect(countSubscribers(b)).toBe(0);
    expect(countSubscribers(b.invalid)).toBe(0);
  });

  it('discards a suspended switch when a newer urgent field wins', async () => {
    const a = signal('old');
    const b = field('pending', minLength(2), 'change');
    const c = signal('winner');
    const test = scenario({ bind: a });
    await renderIn(test.tree);
    const node = test.ref.current;
    await test.suspend({ bind: b });
    mockCommit.mockClear();
    await test.replace({ bind: c });
    expect(input().props.value).toBe('winner');
    await act(() => {
      a.set('stale');
      b.change('x');
      c.set('latest');
    });
    await test.resume();
    expect(test.ref.current).toBe(node);
    expect(mockCommit.mock.calls).toEqual([
      ['winner', false],
      ['latest', false],
    ]);
    expect(input().props.value).toBe('latest');
    expect(input().props['data-invalid']).toBe(false);
    expect(node?.getValue()).toBe('latest');
    expect(countSubscribers(a)).toBe(0);
    expect(countSubscribers(b)).toBe(0);
    expect(countSubscribers(b.invalid)).toBe(0);
    expect(countSubscribers(c)).toBe(1);
  });

  it.each(['while hidden', 'at reveal'])(
    'shows the latest field on the first layout after a write %s',
    async (timing) => {
      const source = field('before', minLength(2), 'change');
      const props = { bind: source };
      const test = scenario(props);
      const { unmount } = await renderIn(test.tree);
      await test.replace(props, true);
      expect(screen.getByTestId('loading')).toBeTruthy();
      const change = () => source.change('x');
      if (timing === 'while hidden') await act(change);
      mockCommit.mockClear();
      await test.resume(timing === 'at reveal' ? change : undefined);
      // StrictMode replays layout effects on reveal. Every read must be current.
      expect(mockCommit).toHaveBeenCalled();
      for (const call of mockCommit.mock.calls)
        expect(call).toEqual(['x', true]);
      expect(input().props.value).toBe('x');
      expect(input().props['data-invalid']).toBe(true);
      expect(test.ref.current?.getValue()).toBe('x');
      await act(() => source.change('after'));
      expect(input().props.value).toBe('after');
      expect(input().props['data-invalid']).toBe(false);
      await unmount();
      expect(countSubscribers(source)).toBe(0);
      expect(countSubscribers(source.invalid)).toBe(0);
    }
  );

  it('picks up an error-only change during a switch from controlled text', async () => {
    const source = field('x', minLength(2), 'blur');
    const test = scenario({ value: 'x' });
    await renderIn(test.tree);
    const node = test.ref.current;
    await test.suspend({ bind: source });
    await act(() => source.blur());
    expect(input().props['data-invalid']).toBe(false);
    mockCommit.mockClear();
    await test.resume();
    expect(mockCommit.mock.calls).toEqual([['x', true]]);
    expect(test.ref.current).toBe(node);
    await act(() => source.reset());
    expect(input().props['data-invalid']).toBe(false);
    await act(() => source.change('live'));
    expect(input().props.value).toBe('live');
  });

  it('skips the input render when hiding and revealing an unchanged binding', async () => {
    const source = signal('same');
    const props = { bind: source };
    const test = scenario(props);
    await renderIn(test.tree);
    const node = test.ref.current;
    mockRender.mockClear();
    await test.replace(props, true);
    expect(screen.getByTestId('loading')).toBeTruthy();
    await act(() => source.set('same'));
    expect(countSubscribers(source)).toBe(1);
    await test.resume();
    expect(mockRender).not.toHaveBeenCalled();
    expect(test.ref.current).toBe(node);
    expect(input().props.value).toBe('same');
    await act(() => source.set('live'));
    expect(input().props.value).toBe('live');
  });

  it('stops observing after the first relevant hidden edit', async () => {
    const validate = jest.fn(minLength(2));
    const source = field('valid', validate, 'change');
    const props = { bind: source };
    const test = scenario(props);
    await renderIn(test.tree);
    await test.replace(props, true);
    expect(screen.getByTestId('loading')).toBeTruthy();
    await act(() => {
      source.change('first');
      expect(countSubscribers(source)).toBe(0);
      expect(countSubscribers(source.invalid)).toBe(0);
      source.change('x');
    });
    // An unrelated parent retry can read the field, but must not resubscribe.
    await test.replace(props, true);
    expect(countSubscribers(source.invalid)).toBe(0);
    validate.mockClear();
    mockRender.mockClear();
    await act(() => source.change('y'));
    expect(mockRender).not.toHaveBeenCalled();
    expect(validate).not.toHaveBeenCalled();
    mockCommit.mockClear();
    await test.resume();
    expect(mockCommit).toHaveBeenCalled();
    for (const call of mockCommit.mock.calls) expect(call).toEqual(['y', true]);
    expect(test.ref.current?.getValue()).toBe('y');
    expect(countSubscribers(source.invalid)).toBe(1);
    await act(() => source.change('latest'));
    expect(input().props.value).toBe('latest');
    expect(input().props['data-invalid']).toBe(false);
  });

  it('reads validation changes on reveal even when the text is unchanged', async () => {
    const source = field('x', minLength(2), 'blur');
    const props = { bind: source };
    const test = scenario(props);
    await renderIn(test.tree);
    expect(input().props['data-invalid']).toBe(false);
    await test.replace(props, true);
    await act(() => source.blur());
    mockCommit.mockClear();
    await test.resume();
    expect(mockCommit).toHaveBeenCalled();
    for (const call of mockCommit.mock.calls) expect(call).toEqual(['x', true]);
  });

  it('keeps explicit listeners live while the rendering subscription is paused', async () => {
    const source = signal('before');
    const props = { bind: source };
    const test = scenario(props);
    const { unmount } = await renderIn(test.tree);
    const listener = jest.fn();
    test.ref.current?.subscribe({ callback: listener });
    await test.replace(props, true);
    await act(() => {
      source.set('first');
      expect(countSubscribers(source)).toBe(1);
      source.set('second');
    });
    expect(listener.mock.calls).toEqual([
      ['first', 'before'],
      ['second', 'first'],
    ]);
    await test.resume();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(input().props.value).toBe('second');
    await unmount();
    expect(countSubscribers(source)).toBe(0);
    await act(() => source.set('detached'));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('drops the hidden value subscription after the last ref listener stopped', async () => {
    const source = signal('before');
    const props = { bind: source };
    const test = scenario(props);
    await renderIn(test.tree);
    const listener = jest.fn();
    const stop = test.ref.current?.subscribe({ callback: listener });
    stop?.();
    await test.replace(props, true);
    await act(() => source.set('first'));
    expect(countSubscribers(source)).toBe(0);
    await act(() => source.set('latest'));
    await test.resume();
    expect(listener).not.toHaveBeenCalled();
    expect(input().props.value).toBe('latest');
    expect(countSubscribers(source)).toBe(1);
  });

  it('releases hidden subscriptions even if the field never reappears', async () => {
    const source = field('value', minLength(2), 'change');
    const test = scenario({ bind: source });
    const { unmount } = await renderIn(test.tree);
    const listener = jest.fn();
    test.ref.current?.subscribe({ callback: listener });
    await test.replace({ bind: source }, true);
    expect(screen.getByTestId('loading')).toBeTruthy();
    expect(countSubscribers(source.invalid)).toBe(1);
    await unmount();
    expect(countSubscribers(source)).toBe(0);
    expect(countSubscribers(source.invalid)).toBe(0);
    await test.resume();
  });

  it('does not reconnect after unmounting an unfinished transition', async () => {
    const a = signal('a');
    const b = signal('b');
    const test = scenario({ bind: a });
    const { unmount } = await renderIn(test.tree);
    await test.suspend({ bind: b });
    await unmount();
    mockCommit.mockClear();
    await test.resume();
    expect(mockCommit).not.toHaveBeenCalled();
    expect(test.ref.current).toBeNull();
    expect(countSubscribers(a)).toBe(0);
    expect(countSubscribers(b)).toBe(0);
  });
});
