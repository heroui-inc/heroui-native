import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, screen } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { Text } from 'react-native';
import { pressByTestId, renderModes } from 'test-utils';
import { Item, Root, useStore, type RootRef } from '..';

describe.each(renderModes)('RadioGroup (%s)', (_mode, renderIn) => {
  it.each(['controlled', 'uncontrolled'])(
    'selects once per change and still handles repeat presses in %s mode',
    async (mode) => {
      const ref = createRef<RootRef>();
      const request = jest.fn();
      const accepted = jest.fn();
      const press = jest.fn();

      function Group() {
        const [value, setValue] = useState('a');

        return (
          <Root
            ref={ref}
            defaultValue="a"
            value={mode === 'controlled' ? value : undefined}
            onValueChange={(next) => {
              request(next);
              if (mode === 'controlled') setValue(next);
            }}
          >
            <Item value="a" testID="a" />
            <Item value="" testID="empty" onPress={press} />
          </Root>
        );
      }

      await renderIn(<Group />);
      expect(typeof ref.current?.measure).toBe('function');
      expect(ref.current?.getValue()).toBe('a');
      const stop = ref.current!.subscribe({ callback: accepted });
      expect(accepted).not.toHaveBeenCalled();

      await pressByTestId('empty');
      await pressByTestId('empty');
      expect(ref.current?.getValue()).toBe('');
      expect(press).toHaveBeenCalledTimes(2);
      expect(request.mock.calls).toEqual([['']]);
      expect(accepted.mock.calls).toEqual([['', 'a']]);

      stop();
      stop();
      await pressByTestId('a');
      expect(accepted).toHaveBeenCalledTimes(1);
    }
  );

  it('releases ref listeners on unsubscribe and abort', async () => {
    const ref = createRef<RootRef>();
    let store!: ReturnType<typeof useStore>;

    function Probe() {
      store = useStore();
      return null;
    }

    await renderIn(
      <Root ref={ref}>
        <Probe />
      </Root>
    );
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
    await act(() => store.setValue('a'));
    expect(options.callback).not.toHaveBeenCalled();
  });
});

it('publishes only accepted values, including an external change and a reset', async () => {
  const ref = createRef<RootRef>();
  const callback = jest.fn();
  const request = jest.fn();
  const tree = (value?: string, defaultValue = 'a') => (
    <Root
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      onValueChange={request}
    >
      <Item value="b" testID="b">
        <Text>Blue</Text>
      </Item>
    </Root>
  );

  const { rerender } = await render(tree());
  ref.current!.subscribe({ callback });
  await pressByTestId('b');
  await rerender(tree(undefined, 'c'));
  expect(ref.current?.getValue()).toBe('b');

  await rerender(tree('a'));
  await pressByTestId('b');
  expect(ref.current?.getValue()).toBe('a');
  expect(
    screen.getByRole('radio', { name: 'Blue', checked: false })
  ).toBeOnTheScreen();

  await rerender(tree('b'));
  expect(
    screen.getByRole('radio', { name: 'Blue', checked: true })
  ).toBeOnTheScreen();
  await rerender(tree());
  expect(ref.current?.getValue()).toBeUndefined();
  await pressByTestId('b');

  expect(callback.mock.calls).toEqual([
    ['b', 'a'],
    ['a', 'b'],
    ['b', 'a'],
    [undefined, 'b'],
    ['b', undefined],
  ]);
  expect(request.mock.calls).toEqual([['b'], ['b'], ['b']]);
});
