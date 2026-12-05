import { act, render, screen } from '@testing-library/react-native';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import {
  defaultKeyExtractor,
  useAccordionList,
  useIsLastItem,
} from '../accordion.list';
import type { AccordionRenderItemInfo } from '../accordion.types';

/** Stands in for Accordion.Item: shows whether it would draw a separator. */
function Row({ id }: { id: string }) {
  const isLast = useIsLastItem();
  return <Text testID={`row-${id}`}>{isLast ? 'last' : 'separator'}</Text>;
}

function List<T>(props: {
  children?: ReactNode;
  items?: readonly T[];
  keyExtractor?: (item: T, index: number) => string;
  renderItem?: (info: AccordionRenderItemInfo<T>) => ReactElement | null;
  extraData?: unknown;
}) {
  return (
    <>
      {useAccordionList({
        children: props.children,
        items: props.items,
        keyExtractor: props.keyExtractor,
        renderItem: props.renderItem,
        extraData: props.extraData,
      })}
    </>
  );
}

const row = (id: string) => screen.getByTestId(`row-${id}`).props.children;

type Faq = { id: string };
const FAQS: Faq[] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('useAccordionList with children', () => {
  it('marks only the last child as last', async () => {
    await render(
      <List>
        <Row id="a" />
        <Row id="b" />
        <Row id="c" />
      </List>
    );
    expect([row('a'), row('b'), row('c')]).toEqual([
      'separator',
      'separator',
      'last',
    ]);
  });

  it('moves the last position when the last child is removed', async () => {
    function Removable() {
      const [ids, setIds] = useState(['a', 'b', 'c']);
      return (
        <>
          <List>
            {ids.map((id) => (
              <Row key={id} id={id} />
            ))}
          </List>
          <Text testID="remove" onPress={() => setIds(['a', 'b'])}>
            remove
          </Text>
        </>
      );
    }
    await render(<Removable />);
    await act(() => screen.getByTestId('remove').props.onPress());
    expect(row('b')).toBe('last');
  });

  it('counts an item outside the list as last', async () => {
    await render(<Row id="alone" />);
    expect(row('alone')).toBe('last');
  });
});

describe('useAccordionList with items', () => {
  it('renders every item with its position', async () => {
    await render(
      <List items={FAQS} renderItem={({ item }) => <Row id={item.id} />} />
    );
    expect([row('a'), row('b'), row('c')]).toEqual([
      'separator',
      'separator',
      'last',
    ]);
  });

  it('skips unchanged rows when the parent re-renders, with an inline renderItem', async () => {
    const commits = createCommitCounter();
    let rerender: (() => void) | undefined;
    function Parent() {
      const [tick, setTick] = useState(0);
      rerender = () => setTick((value) => value + 1);
      return (
        <>
          <Text testID="tick">{tick}</Text>
          <List
            items={FAQS}
            renderItem={({ item }) => (
              <Committed id={item.id} counter={commits}>
                <Row id={item.id} />
              </Committed>
            )}
          />
        </>
      );
    }
    await render(<Parent />);
    commits.clear();

    await act(() => rerender?.());

    expect(screen.getByTestId('tick').props.children).toBe(1);
    expect(commits.ids()).toEqual([]);
  });

  it('re-renders a row whose item changed', async () => {
    const commits = createCommitCounter();
    let replaceB: (() => void) | undefined;
    function Parent() {
      const [items, setItems] = useState(FAQS);
      replaceB = () => setItems([FAQS[0]!, { id: 'b' }, FAQS[2]!]);
      return (
        <List
          items={items}
          renderItem={({ item }) => (
            <Committed id={item.id} counter={commits}>
              <Row id={item.id} />
            </Committed>
          )}
        />
      );
    }
    await render(<Parent />);
    commits.clear();

    await act(() => replaceB?.());
    expect(commits.ids()).toEqual(['b']);
  });

  it('re-renders every row when extraData changes', async () => {
    let setSuffix: ((suffix: string) => void) | undefined;
    function Parent() {
      const [suffix, set] = useState('');
      setSuffix = set;
      return (
        <List
          items={FAQS}
          extraData={suffix}
          renderItem={({ item }) => (
            <Text testID={`title-${item.id}`}>{item.id + suffix}</Text>
          )}
        />
      );
    }
    await render(<Parent />);
    await act(() => setSuffix?.('!'));
    expect(screen.getByTestId('title-a').props.children).toBe('a!');
    expect(screen.getByTestId('title-c').props.children).toBe('c!');
  });

  it('keeps the closures of a skipped row until extraData changes', async () => {
    const pressed: string[] = [];
    let setMode: ((mode: string) => void) | undefined;
    function Parent({ withExtraData }: { withExtraData: boolean }) {
      const [mode, set] = useState('old');
      setMode = set;
      return (
        <List
          items={FAQS}
          extraData={withExtraData ? mode : undefined}
          renderItem={({ item }) => (
            <Text
              testID={`press-${item.id}`}
              onPress={() => pressed.push(`${item.id}:${mode}`)}
            >
              {item.id}
            </Text>
          )}
        />
      );
    }

    // Without extraData the row is skipped, so its handler still sees the
    // value from its last render; useCallback on renderItem would not help.
    const { rerender } = await render(<Parent withExtraData={false} />);
    await act(() => setMode?.('new'));
    await act(() => screen.getByTestId('press-a').props.onPress());
    expect(pressed).toEqual(['a:old']);

    // With the value in extraData the row re-renders and gets a fresh handler.
    await rerender(<Parent withExtraData />);
    await act(() => screen.getByTestId('press-a').props.onPress());
    expect(pressed).toEqual(['a:old', 'a:new']);
  });

  it('keeps row state across reorders with the default keys', async () => {
    let reverse: (() => void) | undefined;
    function Counter({ id }: { id: string }) {
      const [count, setCount] = useState(0);
      return (
        <Text testID={`count-${id}`} onPress={() => setCount((c) => c + 1)}>
          {count}
        </Text>
      );
    }
    function Parent() {
      const [items, setItems] = useState(FAQS);
      reverse = () => setItems([...FAQS].reverse());
      return (
        <List
          items={items}
          renderItem={({ item }) => <Counter id={item.id} />}
        />
      );
    }
    await render(<Parent />);
    await act(() => screen.getByTestId('count-a').props.onPress());
    await act(() => reverse?.());
    expect(screen.getByTestId('count-a').props.children).toBe(1);
  });
});

describe('defaultKeyExtractor', () => {
  it('uses key, then id, then the index', () => {
    expect(defaultKeyExtractor({ key: 'k', id: 'i' }, 0)).toBe('k');
    expect(defaultKeyExtractor({ id: 7 }, 0)).toBe('7');
    expect(defaultKeyExtractor('plain', 3)).toBe('3');
    expect(defaultKeyExtractor(null, 4)).toBe('4');
  });
});
