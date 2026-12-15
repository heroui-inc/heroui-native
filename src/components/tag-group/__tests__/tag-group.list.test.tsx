/**
 * The `items` API of TagGroup.List (React-only module): memoized rows,
 * `renderItem` read through a ref, `extraData` invalidation and keys.
 */
import { act, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { createRenderCounter } from 'test-utils';
import { defaultKeyExtractor, useTagGroupItems } from '../tag-group.list';
import type { TagGroupRenderItemInfo } from '../tag-group.types';

type Row = { id: string; name: string };

const renders = createRenderCounter();
beforeEach(() => renders.clear());

function Rows<T>(props: {
  items: readonly T[];
  renderItem: (info: TagGroupRenderItemInfo<T>) => React.ReactElement | null;
  keyExtractor?: (item: T, index: number) => string;
  extraData?: unknown;
}) {
  return (
    <>
      {useTagGroupItems({
        items: props.items,
        renderItem: props.renderItem,
        keyExtractor: props.keyExtractor,
        extraData: props.extraData,
      })}
    </>
  );
}

const ROWS: Row[] = [
  { id: 'a', name: 'Alpha' },
  { id: 'b', name: 'Beta' },
];

function renderRow({ item, index }: TagGroupRenderItemInfo<Row>) {
  renders.count(item.id);
  return <Text testID={`row-${item.id}`}>{`${index}:${item.name}`}</Text>;
}

describe('TagGroup.List items', () => {
  it('renders every item with its index', async () => {
    await render(<Rows items={ROWS} renderItem={renderRow} />);

    expect(screen.getByTestId('row-a').props.children).toBe('0:Alpha');
    expect(screen.getByTestId('row-b').props.children).toBe('1:Beta');
  });

  it('skips unchanged rows when the parent re-renders with an inline renderItem', async () => {
    let rerenderParent: (() => void) | undefined;
    function Parent() {
      const [, setTick] = useState(0);
      rerenderParent = () => setTick((tick) => tick + 1);
      return <Rows items={ROWS} renderItem={(info) => renderRow(info)} />;
    }
    await render(<Parent />);
    renders.clear();

    await act(() => rerenderParent?.());

    expect(renders.names()).toEqual([]);
  });

  it('re-renders only the item whose object changed', async () => {
    let update: (() => void) | undefined;
    function Parent() {
      const [rows, setRows] = useState(ROWS);
      update = () => setRows([ROWS[0]!, { id: 'b', name: 'Beta 2' }]);
      return <Rows items={rows} renderItem={renderRow} />;
    }
    await render(<Parent />);
    renders.clear();

    await act(() => update?.());

    expect(renders.names()).toEqual(['b']);
    expect(screen.getByTestId('row-b').props.children).toBe('1:Beta 2');
  });

  it('re-renders every row when extraData changes', async () => {
    let bump: (() => void) | undefined;
    function Parent() {
      const [suffix, setSuffix] = useState('');
      bump = () => setSuffix('!');
      return (
        <Rows
          items={ROWS}
          extraData={suffix}
          renderItem={({ item }) => {
            renders.count(item.id);
            return <Text testID={`row-${item.id}`}>{item.name + suffix}</Text>;
          }}
        />
      );
    }
    await render(<Parent />);
    renders.clear();

    await act(() => bump?.());

    expect(renders.names()).toEqual(['a', 'b']);
    expect(screen.getByTestId('row-a').props.children).toBe('Alpha!');
  });

  it('keeps showing stale renderItem output for state not passed as extraData', async () => {
    // Documents the contract: state read by renderItem must be extraData.
    let bump: (() => void) | undefined;
    function Parent() {
      const [suffix, setSuffix] = useState('');
      bump = () => setSuffix('!');
      return (
        <Rows
          items={ROWS}
          renderItem={({ item }) => (
            <Text testID={`row-${item.id}`}>{item.name + suffix}</Text>
          )}
        />
      );
    }
    await render(<Parent />);

    await act(() => bump?.());

    expect(screen.getByTestId('row-a').props.children).toBe('Alpha');
  });

  it('falls back from key to id to the index', () => {
    expect(defaultKeyExtractor({ key: 'k', id: 'i' }, 0)).toBe('k');
    expect(defaultKeyExtractor({ id: 7 }, 0)).toBe('7');
    expect(defaultKeyExtractor('plain', 3)).toBe('3');
  });
});
