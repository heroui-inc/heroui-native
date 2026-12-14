/**
 * Tabs.Content and React's `<Activity>`: deselected panels stay mounted but
 * hidden (state kept, effects cleaned up), mount lazily on first selection,
 * and `disableActivity` falls back to unmounting.
 */
import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import {
  Committed,
  createCommitCounter,
  pressByTestId,
  renderModes,
} from 'test-utils';
import { Content, Root, Trigger } from '../tabs';
import { useStore } from '../tabs.hooks';

type Store = ReturnType<typeof useStore>;

function StoreProbe({ onStore }: { onStore: (store: Store) => void }) {
  onStore(useStore());
  return null;
}

/** Panel state that a remount would reset. */
function Counter({ id }: { id: string }) {
  const [count, setCount] = useState(0);
  return (
    <Text testID={`count-${id}`} onPress={() => setCount((c) => c + 1)}>
      {String(count)}
    </Text>
  );
}

/** Logs effect mounts and cleanups, to see what hiding does to effects. */
const effects: string[] = [];
function EffectProbe({ id }: { id: string }) {
  useEffect(() => {
    effects.push(`mount-${id}`);
    return () => {
      effects.push(`cleanup-${id}`);
    };
  }, [id]);
  return null;
}

beforeEach(() => {
  effects.length = 0;
});

const TABS = ['a', 'b', 'c'];

function Panels({ disableActivity }: { disableActivity?: boolean }) {
  return (
    <>
      {TABS.map((value) => (
        <Trigger key={value} value={value} testID={`trigger-${value}`} />
      ))}
      {TABS.map((value) => (
        <Content
          key={value}
          value={value}
          testID={`panel-${value}`}
          disableActivity={disableActivity}
        >
          <Counter id={value} />
          <EffectProbe id={value} />
        </Content>
      ))}
    </>
  );
}

const press = (value: string) => pressByTestId(`trigger-${value}`);
const increment = (value: string) =>
  fireEvent.press(
    screen.getByTestId(`count-${value}`, { includeHiddenElements: true })
  );
const count = (value: string) =>
  screen.getByTestId(`count-${value}`, { includeHiddenElements: true }).props
    .children;
/** Visible to the user (hidden Activity content is excluded). */
const isVisible = (value: string) =>
  screen.queryByTestId(`panel-${value}`) !== null;
/** Mounted at all, visible or hidden. */
const isMounted = (value: string) =>
  screen.queryByTestId(`panel-${value}`, { includeHiddenElements: true }) !==
  null;

describe('Tabs.Content with Activity (default)', () => {
  it('mounts panels lazily, on their first selection', async () => {
    await render(
      <Root defaultValue="a">
        <Panels />
      </Root>
    );
    expect(TABS.map(isMounted)).toEqual([true, false, false]);
    expect(effects).toEqual(['mount-a']);
  });

  it('does not reuse a hidden panel for a never-selected value', async () => {
    const panel = (value: string) => (
      <Root defaultValue="a">
        <Trigger value="b" testID="trigger-b" />
        <Content value={value} testID={`panel-${value}`} />
      </Root>
    );

    const { rerender } = await render(panel('a'));
    await press('b');
    expect(isMounted('a')).toBe(true);

    await rerender(panel('c'));
    expect(isMounted('c')).toBe(false);

    await rerender(panel('a'));
    expect(isMounted('a')).toBe(false);
  });

  it('hides a deselected panel instead of unmounting it', async () => {
    await render(
      <Root defaultValue="a">
        <Panels />
      </Root>
    );

    await press('b');

    expect(TABS.map(isVisible)).toEqual([false, true, false]);
    expect(TABS.map(isMounted)).toEqual([true, true, false]);
  });

  it('cleans up effects while hidden and re-runs them when shown', async () => {
    await render(
      <Root defaultValue="a">
        <Panels />
      </Root>
    );

    await press('b');
    expect(effects).toEqual(['mount-a', 'cleanup-a', 'mount-b']);

    effects.length = 0;
    await press('a');
    expect(effects).toEqual(['cleanup-b', 'mount-a']);
  });

  it('commits only the panels that are shown or hidden', async () => {
    const commits = createCommitCounter();
    await render(
      <Root defaultValue="a">
        {TABS.map((value) => (
          <Trigger key={value} value={value} testID={`trigger-${value}`} />
        ))}
        {TABS.map((value) => (
          <Committed key={value} id={value} counter={commits}>
            <Content value={value}>
              <Counter id={value} />
            </Content>
          </Committed>
        ))}
      </Root>
    );
    await press('b');
    await press('c');
    commits.clear();

    // a stays hidden: its subtree does not commit.
    await press('b');
    expect(commits.ids()).toEqual(['b', 'c']);
  });
});

describe('Tabs.Content with disableActivity', () => {
  it('unmounts a deselected panel', async () => {
    await render(
      <Root defaultValue="a">
        <Panels disableActivity />
      </Root>
    );

    await press('b');

    expect(TABS.map(isMounted)).toEqual([false, true, false]);
    expect(effects).toEqual(['mount-a', 'cleanup-a', 'mount-b']);
  });

  it('resets panel state when the tab comes back', async () => {
    await render(
      <Root defaultValue="a">
        <Panels disableActivity />
      </Root>
    );
    await increment('a');
    expect(count('a')).toBe('1');

    await press('b');
    await press('a');

    expect(count('a')).toBe('0');
  });

  it('does not remount hidden panels when Activity is re-enabled', async () => {
    const tabs = (disableActivity: boolean) => (
      <Root defaultValue="a">
        <Panels disableActivity={disableActivity} />
      </Root>
    );

    const { rerender } = await render(tabs(false));
    await press('b');
    await rerender(tabs(true));
    await rerender(tabs(false));

    expect(TABS.map(isMounted)).toEqual([false, true, false]);
  });

  it('unmounts a hidden panel when Activity is turned off later', async () => {
    let disable: (() => void) | undefined;
    function Toggle() {
      const [disableActivity, setDisableActivity] = useState(false);
      disable = () => setDisableActivity(true);
      return (
        <Root defaultValue="a">
          <Panels disableActivity={disableActivity} />
        </Root>
      );
    }
    await render(<Toggle />);
    await press('b');
    expect(isMounted('a')).toBe(true);

    await act(() => disable?.());

    expect(TABS.map(isMounted)).toEqual([false, true, false]);
  });
});

describe.each(renderModes)(
  'Tabs.Content with Activity, %s',
  (_mode, renderIn) => {
    it('keeps panel state across tab switches', async () => {
      await renderIn(
        <Root defaultValue="a">
          <Panels />
        </Root>
      );
      await increment('a');

      await press('b');
      await press('a');

      expect(count('a')).toBe('1');
    });

    it('keeps one subscription per panel while hidden and releases it on unmount', async () => {
      let store: Store | undefined;
      const { unmount } = await renderIn(
        <Root defaultValue="a">
          <StoreProbe onStore={(next) => (store = next)} />
          <Panels />
        </Root>
      );
      await press('b');

      // Trigger + panel per mounted tab; the hidden panel still listens so
      // it can become visible again.
      expect(countSubscribers(store!.selected.at('a'))).toBe(2);
      expect(countSubscribers(store!.selected.at('b'))).toBe(2);

      await unmount();

      for (const value of TABS) {
        expect(countSubscribers(store!.selected.at(value))).toBe(0);
      }
    });
  }
);
