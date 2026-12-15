jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
}));

import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Root, Slot } from '../input-otp';
import { useStore } from '../input-otp.hooks';
import type { RootRef } from '../input-otp.types';

it('initializes once, updates validation and callbacks, and drops stale values across mode changes', async () => {
  const ref = createRef<RootRef>();
  const old = jest.fn();
  const latest = jest.fn();
  const { rerender } = await render(
    <Root ref={ref} maxLength={4} defaultValue="1" onChange={old} />
  );
  await rerender(
    <Root
      ref={ref}
      maxLength={4}
      defaultValue="2"
      onChange={latest}
      pasteTransformer={(text) => text.replaceAll('-', '')}
      pattern="^[a-z]+$"
    />
  );
  expect(ref.current!.getValue()).toBe('1');
  await act(() => ref.current!.setValue('a-b-c-d-e'));
  expect(latest.mock.calls).toEqual([['abcd']]);
  expect(old).not.toHaveBeenCalled();
  await rerender(<Root maxLength={4} ref={ref} value="3" />);
  expect(ref.current!.getValue()).toBe('3');
  await rerender(<Root maxLength={4} ref={ref} defaultValue="4" />);
  expect(ref.current!.getValue()).toBe('');
});

it('handles a new slot when the input grows in the same render', async () => {
  const tree = (length: number) => (
    <Root maxLength={length} defaultValue="1">
      <Slot accessible index={length - 1} />
    </Root>
  );
  const { rerender } = await render(tree(1));
  expect(screen.getByLabelText('Digit 1 of 1, value 1')).toBeOnTheScreen();
  await rerender(tree(2));
  expect(screen.getByLabelText('Digit 2 of 2, empty')).toBeOnTheScreen();
});

it('releases observers on abort and permits replacing a listener during delivery', async () => {
  const ref = createRef<RootRef>();
  let store!: ReturnType<typeof useStore>;
  function Probe() {
    store = useStore();
    return null;
  }
  await render(
    <Root ref={ref} maxLength={4}>
      <Probe />
    </Root>
  );
  const count = () => countSubscribers(store.value);
  const initial = count();
  const controller = new AbortController();
  const callback = jest.fn();
  const stop = ref.current!.subscribe({
    callback: () => {
      stop();
      ref.current!.subscribe({ callback, signal: controller.signal });
    },
  });
  await act(() => {
    ref.current!.setValue('1');
    ref.current!.setValue('12');
  });
  expect(callback.mock.calls).toEqual([['12', '1']]);
  controller.abort();
  ref.current!.subscribe({ callback, signal: controller.signal });
  expect(count()).toBe(initial);
  await act(() => ref.current!.clear());
  expect(callback).toHaveBeenCalledTimes(1);
});

it('delivers accepted edits to other listeners when one throws', async () => {
  const ref = createRef<RootRef>();
  await render(<Root ref={ref} maxLength={4} />);
  const callback = jest.fn();
  ref.current!.subscribe({
    callback: () => {
      throw new Error('listener failed');
    },
  });
  ref.current!.subscribe({ callback });
  await act(() => {
    expect(() => ref.current!.setValue('1')).toThrow('listener failed');
  });
  expect(callback).toHaveBeenCalledWith('1', '');
  expect(screen.getByLabelText(/One-time passcode/).props.value).toBe('1');
});
