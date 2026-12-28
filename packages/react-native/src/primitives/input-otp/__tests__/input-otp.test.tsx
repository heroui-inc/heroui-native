jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
}));

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, Fragment, StrictMode } from 'react';

import { Root } from '../input-otp';
import type { RootRef } from '../input-otp.types';
import { REGEXP_ONLY_DIGITS } from '../input-otp.utils';

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('input (%s)', (_mode, wrapper) => {
  it('validates typed characters, transforms pastes, and notifies once per edit', async () => {
    const ref = createRef<RootRef>();
    const onChange = jest.fn();
    const onComplete = jest.fn();
    await render(
      <Root
        ref={ref}
        maxLength={4}
        pattern={REGEXP_ONLY_DIGITS}
        onChange={onChange}
        onComplete={onComplete}
      />,
      { wrapper }
    );
    const callback = jest.fn();
    const stop = ref.current!.subscribe({ callback });
    const input = screen.getByLabelText(/One-time passcode/);
    await fireEvent.changeText(input, '1');
    await fireEvent.changeText(input, '1x');
    await fireEvent.changeText(input, '1');
    await fireEvent.changeText(input, 'Code 1234!');
    expect(ref.current!.getValue()).toBe('1234');
    expect(onComplete.mock.calls).toEqual([['1234']]);
    expect(onChange.mock.calls).toEqual([['1'], ['1234']]);
    expect(callback.mock.calls).toEqual([
      ['1', ''],
      ['1234', '1'],
    ]);

    stop();
    stop();
    await act(() => ref.current!.clear());
    expect(callback).toHaveBeenCalledTimes(2);
    expect(ref.current!.getValue()).toBe('');
    expect(input.props.value).toBe('');
  });

  it('publishes accepted controlled props only and resets a rejected request', async () => {
    const ref = createRef<RootRef>();
    const onChange = jest.fn();
    const callback = jest.fn();
    const tree = (value: string) => (
      <Root ref={ref} maxLength={4} value={value} onChange={onChange} />
    );
    const { rerender } = await render(tree('1'), { wrapper });
    ref.current!.subscribe({ callback });
    await act(() => {
      ref.current!.setValue('12');
      ref.current!.setValue('123');
    });
    expect(onChange.mock.calls).toEqual([['12'], ['123']]);
    expect(ref.current!.getValue()).toBe('1');
    await act(() => ref.current!.clear());
    expect(screen.getByLabelText(/One-time passcode/).props.value).toBe('1');
    expect(callback).not.toHaveBeenCalled();
    await rerender(tree('12'));
    await rerender(tree('12'));
    expect(callback.mock.calls).toEqual([['12', '1']]);
  });
});
