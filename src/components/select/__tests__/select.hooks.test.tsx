jest.mock('../../../helpers/internal/hooks', () => ({}));

import { render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { createRenderCounter, pressByTestId, renderModes } from 'test-utils';
import type { SelectOption, SelectRef, SelectSubscribeOptions } from '..';
import { Item, Root } from '../../../primitives/select/select';
import { useSelect, useSelectSubscription } from '../select.hooks';

const first = { value: 'a', label: 'Apple' };
const second = { value: 'b', label: 'Berry' };

describe.each(renderModes)('useSelectSubscription (%s)', (_mode, renderIn) => {
  it.each(['controlled', 'uncontrolled'])(
    'observes %s selection without rerendering the listener',
    async (mode) => {
      const ref = createRef<SelectRef>();
      const track = jest.fn();
      const renders = createRenderCounter();

      function Options() {
        const [value, setValue] = useState<SelectOption>(first);
        const props =
          mode === 'controlled'
            ? { value, onValueChange: setValue }
            : { defaultValue: first };
        return (
          <Root ref={ref} {...props}>
            <Item {...first} testID="a" />
            <Item {...second} testID="b" />
          </Root>
        );
      }
      function Analytics() {
        renders.count('listener');
        useSelectSubscription(ref, { callback: track });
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
      await pressByTestId('a');
      expect(track.mock.calls).toEqual([
        [second, first],
        [first, second],
      ]);
      expect(renders.names()).toEqual([]);
    }
  );
});

it('uses the latest callback, skips rejected requests and cleans up when aborted or removed', async () => {
  const ref = createRef<SelectRef>();
  const old = jest.fn();
  const current = jest.fn();
  const initial = new AbortController();
  const replacement = new AbortController();
  let snapshot!: ReturnType<typeof useSelect>;

  function Listener(options: SelectSubscribeOptions) {
    useSelectSubscription(ref, options);
    snapshot = useSelect();
    return null;
  }
  const tree = (value: SelectOption, options?: SelectSubscribeOptions) => (
    <Root ref={ref} value={value}>
      <Item {...second} testID="b" />
      {options && <Listener {...options} />}
    </Root>
  );
  const { rerender } = await render(tree(first));
  const subscribe = jest.spyOn(ref.current!, 'subscribe');
  await rerender(tree(first, { callback: old, signal: initial.signal }));
  await pressByTestId('b');
  expect(old).not.toHaveBeenCalled();
  expect(snapshot.value).toEqual(first);

  const options = { callback: current, signal: initial.signal };
  await rerender(tree(first, options));
  await rerender(tree(second, options));
  expect(subscribe).toHaveBeenCalledTimes(1);
  expect(old).not.toHaveBeenCalled();
  expect(snapshot.value).toEqual(second);
  expect(snapshot).not.toHaveProperty('selected');

  initial.abort();
  await rerender(tree(first, options));
  const nextOptions = { callback: current, signal: replacement.signal };
  await rerender(tree(first, nextOptions));
  await rerender(tree(second, nextOptions));
  await rerender(tree(second));
  await rerender(tree(first));
  expect(current.mock.calls).toEqual([
    [second, first],
    [second, first],
  ]);
});
