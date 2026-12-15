jest.mock('../../../helpers/internal/hooks', () =>
  jest.requireActual('../../../helpers/internal/hooks/use-controllable-state')
);

import { render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { createRenderCounter, pressByTestId, renderModes } from 'test-utils';
import { Group, Item, Root } from '../../../primitives/menu';
import { useMenuGroup, useMenuGroupSubscription } from '../menu.hooks';
import type { MenuGroupRef, MenuGroupSubscribeOptions } from '../menu.types';

describe.each(renderModes)(
  'useMenuGroupSubscription (%s)',
  (_mode, renderIn) => {
    it.each(['controlled', 'uncontrolled'])(
      'reports %s changes without rerendering the analytics listener',
      async (mode) => {
        const ref = createRef<MenuGroupRef>();
        const track = jest.fn();
        const renders = createRenderCounter();

        function Options() {
          const [value, setValue] = useState<string | undefined>('a');
          const selection =
            mode === 'controlled'
              ? { value, onValueChange: setValue }
              : { defaultValue: 'a' };

          return (
            <Root>
              <Group ref={ref} selectionMode="single" {...selection}>
                <Item value="a" testID="a" />
                <Item value="b" testID="b" />
              </Group>
            </Root>
          );
        }

        function Analytics() {
          renders.count('analytics');
          useMenuGroupSubscription(ref, { callback: track });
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
          ['b', 'a'],
          ['a', 'b'],
        ]);
        expect(renders.names()).toEqual([]);
      }
    );
  }
);

it('uses the latest callback, skips rejected requests and cleans up on abort or unmount', async () => {
  const ref = createRef<MenuGroupRef>();
  const first = jest.fn();
  const second = jest.fn();
  const controller = new AbortController();
  const replacement = new AbortController();
  let snapshot!: ReturnType<typeof useMenuGroup>;

  function Listener(options: MenuGroupSubscribeOptions) {
    useMenuGroupSubscription(ref, options);
    snapshot = useMenuGroup();
    return null;
  }

  const tree = (value: string, options?: MenuGroupSubscribeOptions) => (
    <Root>
      <Group ref={ref} value={value} selectionMode="single">
        <Item value="b" testID="b" />
        {options && <Listener {...options} />}
      </Group>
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
    shouldCloseOnSelect: true,
    selectionMode: 'single',
    disallowEmptySelection: false,
    disabledValues: [],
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
