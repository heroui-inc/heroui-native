jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: (props: TextInputProps) => {
    if (props.testID) mockRenders.count(props.testID);
    return require('react').createElement(
      require('react-native').TextInput,
      props
    );
  },
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  createRef,
  Fragment,
  StrictMode,
  useState,
  type ComponentRef,
} from 'react';
import type { TextInputProps, View } from 'react-native';
import {
  Committed,
  createCommitCounter,
  createRenderCounter,
} from 'test-utils';
import Input from '../input';
import type { InputRef } from '../input.types';

const mockRenders = createRenderCounter();

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('Input (%s)', (_mode, wrapper) => {
  it('skips unchanged siblings when a controlled parent recreates its fields', async () => {
    function Form() {
      const [value, setValue] = useState('');

      return (
        <>
          <Input testID="active" value={value} onChangeText={setValue} />
          <Input testID="sibling" value="unchanged" />
        </>
      );
    }

    await render(<Form />, { wrapper });
    mockRenders.clear();

    await fireEvent.changeText(screen.getByTestId('active'), 'a');
    expect(screen.getByTestId('active').props.value).toBe('a');
    expect(screen.getByTestId('sibling').props.value).toBe('unchanged');
    expect(mockRenders.names()).toEqual(['active']);
  });

  it('keeps typing native without committing the wrapper on each edit', async () => {
    const commits = createCommitCounter();
    const ref = createRef<InputRef>();
    const onChangeText = jest.fn();
    const onChange = jest.fn();

    const { unmount } = await render(
      <Committed id="input" counter={commits}>
        <Input
          testID="native"
          ref={ref}
          defaultValue="a"
          onChangeText={onChangeText}
          onChange={onChange}
        />
      </Committed>,
      { wrapper }
    );
    const node = ref.current!;
    const callback = jest.fn();
    const stop = node.subscribe({ callback });
    expect(node.getValue()).toBe('a');
    expect(callback).not.toHaveBeenCalled();
    expect(node).toHaveProperty('props.testID', 'native');
    expect(typeof node.focus).toBe('function');
    expect(typeof node.blur).toBe('function');
    expect(typeof node.clear).toBe('function');
    expect(typeof node.measure).toBe('function');

    const input = screen.getByTestId('native');
    expect(input.props.defaultValue).toBe('a');
    expect(input.props.value).toBeUndefined();
    commits.clear();

    const change = { nativeEvent: { text: 'ab', eventCount: 1, target: 1 } };
    await fireEvent(input, 'change', change);
    await fireEvent.changeText(input, 'ab');
    await fireEvent.changeText(input, 'abc');
    expect(onChange.mock.calls).toEqual([[change]]);
    expect(onChangeText.mock.calls).toEqual([['ab'], ['abc']]);
    expect(node.getValue()).toBe('abc');
    await act(() => node.clear());
    expect(node.getValue()).toBe('');
    expect(callback.mock.calls).toEqual([
      ['ab', 'a'],
      ['abc', 'ab'],
      ['', 'abc'],
    ]);

    stop();
    stop();
    await fireEvent.changeText(input, 'again');
    expect(node.getValue()).toBe('again');
    expect(callback).toHaveBeenCalledTimes(3);
    expect(commits.ids()).toEqual([]);
    expect(ref.current).toBe(node);

    await unmount();
    expect(ref.current).toBeNull();
  });

  it('keeps controlled text and the input and background refs independent', async () => {
    const ref = createRef<InputRef>();
    const background = createRef<ComponentRef<typeof View>>();
    const onChangeText = jest.fn();
    const tree = (value: string) => (
      <Input
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        testID="native"
        background={<Input.Background ref={background} testID="background" />}
      />
    );

    const { rerender, unmount } = await render(tree('a'), { wrapper });
    const input = screen.getByTestId('native');
    expect(background.current).toHaveProperty('props.testID', 'background');
    expect(ref.current).toHaveProperty('props.testID', 'native');

    const callback = jest.fn();
    ref.current!.subscribe({ callback });
    await fireEvent.changeText(input, 'ab');
    expect(onChangeText).toHaveBeenCalledWith('ab');
    expect(ref.current!.getValue()).toBe('a');
    expect(callback).not.toHaveBeenCalled();
    expect(input.props.value).toBe('a');
    await rerender(tree('AB'));
    expect(input.props.value).toBe('AB');
    expect(ref.current!.getValue()).toBe('AB');
    await rerender(tree('AB'));
    await act(() => ref.current!.clear());
    expect(callback.mock.calls).toEqual([['AB', 'a']]);
    await rerender(tree(''));
    expect(callback.mock.calls).toEqual([
      ['AB', 'a'],
      ['', 'AB'],
    ]);

    await unmount();
    expect(ref.current).toBeNull();
    expect(background.current).toBeNull();
  });
});
