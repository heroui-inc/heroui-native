jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
}));

import { act, render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { createRenderCounter, renderModes } from 'test-utils';
import type { InputOTPRef, InputOTPSubscribeOptions } from '..';
import { Root } from '../../../primitives/input-otp/input-otp';
import { useInputOTP, useInputOTPSubscription } from '../input-otp.hooks';

describe.each(renderModes)(
  'useInputOTPSubscription (%s)',
  (_mode, renderIn) => {
    it.each(['controlled', 'uncontrolled'])(
      'observes %s edits and clear without rerendering the listener',
      async (mode) => {
        const ref = createRef<InputOTPRef>();
        const callback = jest.fn();
        const renders = createRenderCounter();
        function Field() {
          const [value, setValue] = useState('');
          const props =
            mode === 'controlled'
              ? { value, onChange: setValue }
              : { defaultValue: '' };
          return <Root ref={ref} maxLength={4} {...props} />;
        }
        function Listener() {
          renders.count('listener');
          useInputOTPSubscription(ref, { callback });
          return null;
        }
        await renderIn(
          <>
            <Field />
            <Listener />
          </>
        );
        renders.clear();
        await act(() => ref.current!.setValue('1'));
        await act(() => ref.current!.clear());
        expect(callback.mock.calls).toEqual([
          ['1', ''],
          ['', '1'],
        ]);
        expect(renders.names()).toEqual([]);
      }
    );
  }
);

it('updates the callback without resubscribing and respects abort, replacement and unmount', async () => {
  const ref = createRef<InputOTPRef>();
  const first = jest.fn();
  const current = jest.fn();
  const controller = new AbortController();
  let snapshot!: ReturnType<typeof useInputOTP>;
  function Listener(options: InputOTPSubscribeOptions) {
    useInputOTPSubscription(ref, options);
    snapshot = useInputOTP();
    return null;
  }
  const tree = (value: string, options?: InputOTPSubscribeOptions) => (
    <Root ref={ref} value={value} maxLength={4}>
      {options && <Listener {...options} />}
    </Root>
  );
  const { rerender } = await render(tree('1'));
  const subscribe = jest.spyOn(ref.current!, 'subscribe');
  await rerender(tree('1', { callback: first, signal: controller.signal }));
  await act(() => ref.current!.setValue('12'));
  expect(first).not.toHaveBeenCalled();
  expect(snapshot.value).toBe('1');
  expect(snapshot).not.toHaveProperty('slotAt');

  const options = { callback: current, signal: controller.signal };
  await rerender(tree('1', options));
  await rerender(tree('12', options));
  expect(subscribe).toHaveBeenCalledTimes(1);
  expect(snapshot.value).toBe('12');
  controller.abort();
  await rerender(tree('1', options));
  const replacement = {
    callback: current,
    signal: new AbortController().signal,
  };
  await rerender(tree('1', replacement));
  await rerender(tree('12', replacement));
  await rerender(tree('12'));
  await rerender(tree(''));
  expect(current.mock.calls).toEqual([
    ['12', '1'],
    ['12', '1'],
  ]);
});
