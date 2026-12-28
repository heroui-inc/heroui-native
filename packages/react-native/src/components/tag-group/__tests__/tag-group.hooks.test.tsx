/**
 * The styled TagGroup's public hooks return plain values; the store
 * settings its parts read stay internal. React-only, so Jest loads it
 * without the styled components.
 */
import { render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { Text } from 'react-native';
import { createRenderCounter, pressByTestId, renderModes } from 'test-utils';
import type { TagGroupRootRef, TagGroupSubscribeOptions } from '..';
import { Item, Root } from '../../../primitives/tag-group';
import {
  useTagGroup,
  useTagGroupItem,
  useTagGroupSubscription,
} from '../tag-group.hooks';
import type {
  TagGroupItemContextValue,
  TagGroupRootContextValue,
  TagGroupStyleConfig,
} from '../tag-group.types';

const extra: TagGroupStyleConfig = { size: 'sm', variant: 'surface' };

type Results = Record<string, TagGroupItemContextValue>;

function Probe({ results }: { results: Results }) {
  const state = useTagGroupItem();
  results[state.value] = state;
  return <Text>{state.value}</Text>;
}

describe('useTagGroupItem', () => {
  it('returns the tag state as plain values, without the store', async () => {
    const results: Results = {};
    await render(
      <Root
        selectionMode="single"
        defaultValue="a"
        disabledValues={['b']}
        onRemove={() => {}}
        extra={extra}
      >
        <Item value="a" testID="tag-a">
          <Probe results={results} />
        </Item>
        <Item value="b" testID="tag-b">
          <Probe results={results} />
        </Item>
      </Root>
    );

    expect(results.a).toEqual({
      value: 'a',
      nativeID: expect.any(String),
      isSelected: true,
      isDisabled: false,
      allowsRemoving: true,
      size: 'sm',
      variant: 'surface',
    });
    expect(results.b).toMatchObject({ isSelected: false, isDisabled: true });
  });

  it('follows the selection', async () => {
    const results: Results = {};
    await render(
      <Root selectionMode="single" extra={extra}>
        <Item value="a" testID="tag-a">
          <Probe results={results} />
        </Item>
      </Root>
    );

    await pressByTestId('tag-a');

    expect(results.a!.isSelected).toBe(true);
  });
});

describe('useTagGroup', () => {
  it('returns the root state without the store or its settings', async () => {
    let root: TagGroupRootContextValue | undefined;
    function RootProbe() {
      root = useTagGroup();
      return null;
    }
    await render(
      <Root selectionMode="multiple" isInvalid extra={extra}>
        <RootProbe />
      </Root>
    );

    expect(Object.keys(root!).sort()).toEqual([
      'disabledValues',
      'isDisabled',
      'isInvalid',
      'isRequired',
      'onValueChange',
      'selectionMode',
      'value',
    ]);
    expect(root!.isInvalid).toBe(true);
  });
});

describe.each(renderModes)(
  'useTagGroupSubscription (%s)',
  (_mode, renderIn) => {
    it.each(['controlled', 'uncontrolled'])(
      'reports %s changes without rerendering the analytics listener',
      async (mode) => {
        const ref = createRef<TagGroupRootRef>();
        const track = jest.fn();
        const renders = createRenderCounter();

        function Options() {
          const [value, setValue] = useState<string | undefined>('a');
          const selection =
            mode === 'controlled'
              ? { value, onValueChange: setValue }
              : { defaultValue: 'a' };

          return (
            <Root ref={ref} selectionMode="single" {...selection}>
              <Item value="a" testID="a" />
              <Item value="b" testID="b" />
            </Root>
          );
        }

        function Analytics() {
          renders.count('analytics');
          useTagGroupSubscription(ref, { callback: track });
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
  const ref = createRef<TagGroupRootRef>();
  const first = jest.fn();
  const second = jest.fn();
  const controller = new AbortController();
  const replacement = new AbortController();
  let snapshot!: ReturnType<typeof useTagGroup>;

  function Listener(options: TagGroupSubscribeOptions) {
    useTagGroupSubscription(ref, options);
    snapshot = useTagGroup();
    return null;
  }

  const tree = (value: string, options?: TagGroupSubscribeOptions) => (
    <Root ref={ref} value={value} selectionMode="single">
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
    selectionMode: 'single',
    isRequired: false,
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
