import { act, render, screen } from '@testing-library/react-native';
import { useLayoutEffect, useRef } from 'react';
import { Text } from 'react-native';
import { useSignals } from '../helpers/internal/hooks/use-signal';
import {
  keyedSelector,
  keyedSignal,
  signal,
} from '../helpers/internal/utils/signal';

function setup() {
  const labels = keyedSignal((id: number) => `Item ${id}`);
  const checked = keyedSignal((_id: number) => false);
  const selection = signal(-1);
  const selected = keyedSelector(selection, (id: number) => id);
  const query = signal('');
  return { labels, checked, selection, selected, query };
}

type Stores = ReturnType<typeof setup>;
const renders = new Map<number, number>();

function Row({ id, stores }: { id: number; stores: Stores }) {
  renders.set(id, (renders.get(id) ?? 0) + 1);
  const row = useSignals(
    [
      stores.labels.at(id),
      stores.checked.at(id),
      stores.selected.at(id),
      stores.query,
    ],
    (label, isChecked, isSelected, text) => ({
      label,
      isChecked,
      isSelected,
      isVisible: text === '' || label.includes(text),
    })
  );
  return (
    <Text testID={`row-${id}`}>
      {`${row.label}|${row.isChecked}|${row.isSelected}|${row.isVisible}`}
    </Text>
  );
}

const rowText = (id: number) => screen.getByTestId(`row-${id}`).props.children;

beforeEach(() => renders.clear());

describe('useSignals', () => {
  it('re-renders only the rows whose sources changed', async () => {
    const stores = setup();
    await render(
      <>
        {[0, 1, 2].map((id) => (
          <Row key={id} id={id} stores={stores} />
        ))}
      </>
    );
    renders.clear();

    await act(() => stores.checked.set(1, true));
    expect(rowText(1)).toBe('Item 1|true|false|true');
    expect([...renders]).toEqual([[1, 1]]);

    renders.clear();
    await act(() => stores.selection.set(2));
    expect(rowText(2)).toBe('Item 2|false|true|true');
    expect([...renders]).toEqual([[2, 1]]);

    renders.clear();
    await act(() => stores.selection.set(0));
    expect([...renders.keys()].sort()).toEqual([0, 2]);
  });

  it('re-renders only when the selected result changes', async () => {
    const stores = setup();
    await render(
      <>
        {[1, 2, 12].map((id) => (
          <Row key={id} id={id} stores={stores} />
        ))}
      </>
    );
    renders.clear();

    // Every row reads the query, but only rows whose visibility flips render.
    await act(() => stores.query.set('Item 1'));
    expect(rowText(2)).toBe('Item 2|false|false|false');
    expect([...renders.keys()]).toEqual([2]);

    renders.clear();
    await act(() => stores.query.set('Item 12'));
    expect(rowText(1)).toBe('Item 1|false|false|false');
    expect([...renders.keys()]).toEqual([1]);
  });

  it('returns the values as a tuple that keeps its identity until a change', async () => {
    const a = signal(1);
    const b = signal('x');
    const seen: Array<readonly [number, string]> = [];
    function Probe() {
      const values = useSignals([a, b]);
      seen.push(values);
      return <Text testID="probe">{`${values[0]}${values[1]}`}</Text>;
    }
    const { rerender } = await render(<Probe />);
    await rerender(<Probe />);
    expect(seen[1]).toBe(seen[0]);

    await act(() => a.set(2));
    expect(screen.getByTestId('probe').props.children).toBe('2x');
    expect(seen[seen.length - 1]).not.toBe(seen[0]);
    expect(seen[seen.length - 1]).toEqual([2, 'x']);
  });

  it('follows new sources when a key changes', async () => {
    const stores = setup();
    const { rerender } = await render(<Row id={1} stores={stores} />);
    await rerender(<Row id={2} stores={stores} />);
    expect(rowText(2)).toBe('Item 2|false|false|true');

    renders.clear();
    await act(() => stores.checked.set(1, true));
    // The old key no longer wakes the row.
    expect(renders.size).toBe(0);
    await act(() => stores.checked.set(2, true));
    expect(rowText(2)).toBe('Item 2|true|false|true');
  });

  it('does not miss a write between render and subscription', async () => {
    const stores = setup();
    function WriteOnMount() {
      // Runs after the rows rendered, before their passive subscriptions.
      const done = useRef(false);
      useLayoutEffect(() => {
        if (!done.current) {
          done.current = true;
          stores.checked.set(1, true);
        }
      });
      return null;
    }
    await render(
      <>
        <Row id={1} stores={stores} />
        <WriteOnMount />
      </>
    );
    expect(rowText(1)).toBe('Item 1|true|false|true');
  });
});

describe('per-key handles', () => {
  it('keep their identity per key', () => {
    const stores = setup();
    expect(stores.labels.at(1)).toBe(stores.labels.at(1));
    expect(stores.labels.at(1)).not.toBe(stores.labels.at(2));
    expect(stores.selected.at(3)).toBe(stores.selected.at(3));
  });
});
