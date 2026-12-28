jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react-native';
import { createRef, useState } from 'react';
import type { BlurEvent, FocusEvent } from 'react-native';
import { createRenderCounter, renderModes } from 'test-utils';
import Input from '../input';
import { useInputSubscription, useRoot } from '../input.hooks';
import type { InputRef, InputSubscribeOptions } from '../input.types';

it('keeps stable focus handlers and forwards events to the latest callbacks', async () => {
  const first = jest.fn();
  const current = jest.fn();
  const { result, rerender } = await renderHook(
    (callback: typeof first) =>
      useRoot({ onFocus: callback, onBlur: callback }),
    { initialProps: first }
  );
  const { handlers } = result.current;
  expect(result.current.isFocused).toBe(false);

  const focus = { nativeEvent: { target: 1 } } as FocusEvent;
  await act(() => handlers.onFocus(focus));
  expect(result.current.isFocused).toBe(true);
  expect(first.mock.calls).toEqual([[focus]]);

  await rerender(current);
  expect(result.current.handlers).toBe(handlers);

  const blur = { nativeEvent: { target: 1 } } as BlurEvent;
  await act(() => handlers.onBlur(blur));
  expect(result.current.isFocused).toBe(false);
  expect(first).toHaveBeenCalledTimes(1);
  expect(current.mock.calls).toEqual([[blur]]);
});

describe.each(renderModes)('useInputSubscription (%s)', (_mode, renderIn) => {
  it.each(['controlled', 'uncontrolled'])(
    'reports %s edits without rendering the listener',
    async (mode) => {
      const ref = createRef<InputRef>();
      const renders = createRenderCounter();
      const callback = jest.fn();

      function Field() {
        const [value, setValue] = useState('');
        return (
          <Input
            ref={ref}
            testID="field"
            value={mode === 'controlled' ? value : undefined}
            onChangeText={mode === 'controlled' ? setValue : undefined}
          />
        );
      }

      function Listener() {
        renders.count('listener');
        useInputSubscription(ref, { callback });
        return null;
      }

      await renderIn(
        <>
          <Field />
          <Listener />
        </>
      );
      renders.clear();
      const input = screen.getByTestId('field');
      await fireEvent.changeText(input, 'a');
      await fireEvent.changeText(input, 'a');
      await fireEvent.changeText(input, 'ab');
      expect(callback.mock.calls).toEqual([
        ['a', ''],
        ['ab', 'a'],
      ]);
      expect(renders.names()).toEqual([]);
    }
  );
});

it('switches callbacks without resubscribing and releases aborted and unmounted listeners', async () => {
  const ref = createRef<InputRef>();
  function Listener(options: InputSubscribeOptions) {
    useInputSubscription(ref, options);
    return null;
  }

  const tree = (options?: InputSubscribeOptions) => (
    <>
      <Input ref={ref} testID="field" />
      {options && <Listener {...options} />}
    </>
  );

  const { rerender } = await render(tree());
  const input = screen.getByTestId('field');
  const subscribe = jest.spyOn(ref.current!, 'subscribe');
  const first = jest.fn();
  const current = jest.fn();
  const controller = new AbortController();

  await rerender(tree({ callback: first, signal: controller.signal }));
  await rerender(tree({ callback: current, signal: controller.signal }));
  expect(subscribe).toHaveBeenCalledTimes(1);
  await fireEvent.changeText(input, 'a');
  controller.abort();
  await fireEvent.changeText(input, 'b');

  const replacement = new AbortController();
  await rerender(tree({ callback: current, signal: replacement.signal }));
  await fireEvent.changeText(input, 'c');
  await rerender(tree());
  await fireEvent.changeText(input, 'd');
  expect(first).not.toHaveBeenCalled();
  expect(current.mock.calls).toEqual([
    ['a', ''],
    ['c', 'b'],
  ]);
});
