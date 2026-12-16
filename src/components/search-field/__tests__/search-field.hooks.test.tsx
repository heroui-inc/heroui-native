import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { Text } from 'react-native';
import { createRenderCounter, renderModes } from 'test-utils';
import {
  SearchField,
  useSearchField,
  useSearchFieldSubscription,
  type SearchFieldRef,
  type SearchFieldSubscribeOptions,
} from '../../../../test-utils/search-field';

it('tracks accepted values, form flags and the current handler inside the field', async () => {
  const onChange = jest.fn();
  function Status() {
    const state = useSearchField();
    return (
      <Text testID="state" onPress={() => state.onChange?.('request')}>
        {JSON.stringify(state)}
      </Text>
    );
  }
  const status = <Status />;
  const { rerender } = await render(
    <SearchField defaultValue="a">
      <SearchField.Input testID="field" />
      {status}
    </SearchField>
  );
  await fireEvent.changeText(screen.getByTestId('field'), 'abc');
  expect(JSON.parse(screen.getByTestId('state').props.children)).toEqual({
    value: 'abc',
    isDisabled: false,
    isRequired: false,
    isInvalid: false,
  });

  await rerender(
    <SearchField
      value="parent"
      onChange={onChange}
      isRequired
      isInvalid
      isDisabled
    >
      {status}
    </SearchField>
  );
  const state = screen.getByTestId('state');
  expect(JSON.parse(state.props.children)).toEqual({
    value: 'parent',
    isDisabled: true,
    isRequired: true,
    isInvalid: true,
  });
  await fireEvent.press(state);
  expect(onChange.mock.calls).toEqual([['request']]);
});

describe.each(renderModes)(
  'useSearchFieldSubscription (%s)',
  (_mode, renderIn) => {
    it.each(['controlled', 'uncontrolled'])(
      'reports %s edits without rendering the listener',
      async (mode) => {
        const ref = createRef<SearchFieldRef>();
        const renders = createRenderCounter();
        const callback = jest.fn();

        function Field() {
          const [value, setValue] = useState('');
          return (
            <SearchField
              ref={ref}
              value={mode === 'controlled' ? value : undefined}
              onChange={mode === 'controlled' ? setValue : undefined}
            >
              <SearchField.Input testID="field" />
            </SearchField>
          );
        }

        function Listener() {
          renders.count('listener');
          useSearchFieldSubscription(ref, { callback });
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
  }
);

it('switches callbacks without resubscribing and releases aborted and unmounted listeners', async () => {
  const ref = createRef<SearchFieldRef>();
  function Listener(options: SearchFieldSubscribeOptions) {
    useSearchFieldSubscription(ref, options);
    return null;
  }

  const tree = (options?: SearchFieldSubscribeOptions) => (
    <>
      <SearchField ref={ref}>
        <SearchField.Input testID="field" />
      </SearchField>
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
