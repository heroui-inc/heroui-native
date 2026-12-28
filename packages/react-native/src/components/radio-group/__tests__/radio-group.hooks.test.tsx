import { render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { createRenderCounter, pressByTestId, renderModes } from 'test-utils';
import type { RadioGroupRootRef, RadioGroupSubscribeOptions } from '..';
import { Item, Root } from '../../../primitives/radio-group';
import { useRadioGroup, useRadioGroupSubscription } from '../radio-group.hooks';

describe.each(renderModes)(
  'useRadioGroupSubscription (%s)',
  (_mode, renderIn) => {
    it.each(['controlled', 'uncontrolled'])(
      'reports %s changes without rerendering the analytics listener',
      async (mode) => {
        const ref = createRef<RadioGroupRootRef>();
        const track = jest.fn();
        const renders = createRenderCounter();

        function Options() {
          const [value, setValue] = useState('a');
          const selection =
            mode === 'controlled'
              ? { value, onValueChange: setValue }
              : { defaultValue: 'a' };

          return (
            <Root ref={ref} {...selection}>
              <Item value="a" testID="a" />
              <Item value="b" testID="b" />
            </Root>
          );
        }

        function Analytics() {
          renders.count('analytics');
          useRadioGroupSubscription(ref, { callback: track });
          return null;
        }

        await renderIn(
          <>
            <Options />
            <Analytics />
          </>
        );
        renders.clear();
        await pressByTestId('b');
        await pressByTestId('b');
        await pressByTestId('a');

        expect(track.mock.calls).toEqual([
          ['b', 'a'],
          ['a', 'b'],
        ]);
        expect(renders.names()).toEqual([]);
      }
    );
  }
);

it('uses the latest callback, skips rejected requests and cleans up on abort or unmount', async () => {
  const ref = createRef<RadioGroupRootRef>();
  const first = jest.fn();
  const second = jest.fn();
  const controller = new AbortController();
  const replacement = new AbortController();
  let snapshot!: ReturnType<typeof useRadioGroup>;

  function Listener(options: RadioGroupSubscribeOptions) {
    useRadioGroupSubscription(ref, options);
    snapshot = useRadioGroup();
    return null;
  }

  const tree = (value: string, options?: RadioGroupSubscribeOptions) => (
    <Root ref={ref} value={value} variant="secondary">
      <Item value="b" testID="b" />
      {options && <Listener {...options} />}
    </Root>
  );

  const { rerender } = await render(tree('a'));
  const subscribe = jest.spyOn(ref.current!, 'subscribe');

  await rerender(tree('a', { callback: first, signal: controller.signal }));
  await pressByTestId('b');
  expect(snapshot.value).toBe('a');
  expect(first).not.toHaveBeenCalled();

  await rerender(tree('b', { callback: second, signal: controller.signal }));
  expect(subscribe).toHaveBeenCalledTimes(1);
  expect(second.mock.calls).toEqual([['b', 'a']]);
  expect(snapshot).toEqual({
    value: 'b',
    isDisabled: false,
    isInvalid: false,
    variant: 'secondary',
    onValueChange: expect.any(Function),
  });

  controller.abort();
  await rerender(tree('c', { callback: second, signal: controller.signal }));
  const options = { callback: second, signal: replacement.signal };
  await rerender(tree('c', options));
  await rerender(tree('a', options));
  await rerender(tree('a'));
  await rerender(tree('b'));
  expect(second.mock.calls).toEqual([
    ['b', 'a'],
    ['a', 'c'],
  ]);
});
