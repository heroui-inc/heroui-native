/**
 * Geometry plumbing of the styled Tabs, without a device: how a fixed list
 * measures its triggers, how the indicator follows the selected tab, how
 * `Tabs.ScrollView` turns children into list items and reads geometry
 * from LegendList. Native views and LegendList's state are small fakes.
 */
import { signal } from '@heroui-native/store-core';
import { act, fireEvent, render } from '@testing-library/react-native';
import {
  createRef,
  useImperativeHandle,
  useState,
  type ReactElement,
  type Ref,
} from 'react';
import { Text, View } from 'react-native';
import { useMergedRefs } from '../../../helpers/internal/hooks/use-merged-refs';
import type { ViewRef } from '../../../helpers/internal/types';
import type { LegendListRefLike } from '../../../optional/legend-list';
import { Root, Trigger as TabTrigger } from '../../../primitives/tabs';
import {
  connectLegendListGeometry,
  createTabsLayoutStore,
  scrollListToTab,
  scrollToKeyAligned,
} from '../tabs.context';
import { useIndicatorState, useTabsScroll } from '../tabs.hooks';
import { getScrollItems, getScrollViewPosition } from '../tabs.utils';

// --------------------------------------------------
// Fakes
// --------------------------------------------------

type Frame = { x: number; width: number; height: number };
type FakeNode = {
  frame: Frame;
  measureLayout: jest.Mock;
};

/** A host view whose `measureLayout` reports a fixed frame. */
function fakeNode(frame: Frame): FakeNode {
  const node: FakeNode = {
    frame,
    measureLayout: jest.fn(
      (
        _relativeTo: unknown,
        onSuccess: (x: number, y: number, w: number, h: number) => void
      ) => onSuccess(node.frame.x, 0, node.frame.width, node.frame.height)
    ),
  };
  return node;
}
const asView = (node: unknown) => node as ViewRef;

/** LegendList's state, driven by the test. */
function fakeLegendList() {
  const positions = new Map<string, number>();
  const sizes = new Map<string, number>();
  const listeners = new Map<string, Set<(value: number) => void>>();
  const positionListeners = new Map<string, Set<(value: number) => void>>();
  const viewport = { scroll: 0, length: 300 };

  const add = (
    map: Map<string, Set<(value: number) => void>>,
    key: string,
    cb: (value: number) => void
  ) => {
    const set = map.get(key) ?? new Set();
    set.add(cb);
    map.set(key, set);
    return () => set.delete(cb);
  };

  const list: LegendListRefLike = {
    getState: () => ({
      scroll: viewport.scroll,
      scrollLength: viewport.length,
      positionByKey: (key) => positions.get(key),
      sizes,
      listenToPosition: (key, cb) => add(positionListeners, key, cb),
      listen: (type, cb) => add(listeners, type, cb),
    }),
    scrollToKey: jest.fn(async () => {}),
  };

  return {
    list,
    sizes,
    viewport,
    emit: (type: string, value: number) =>
      listeners.get(type)?.forEach((cb) => cb(value)),
    move: (key: string, position: number) => {
      positions.set(key, position);
      positionListeners.get(key)?.forEach((cb) => cb(position));
    },
    listening: () =>
      [...listeners.values(), ...positionListeners.values()].reduce(
        (sum, set) => sum + set.size,
        0
      ),
    positionListenerCount: (key: string) =>
      positionListeners.get(key)?.size ?? 0,
  };
}

describe('controlled tab scrolling', () => {
  it('moves the indicator and list only after the parent accepts a selection', async () => {
    const fake = fakeLegendList();
    const layout = createTabsLayoutStore();
    const extra = { variant: 'primary', layout };
    const onValueChange = jest.fn();
    const items = ['a', 'b'].map((key) => ({
      key,
      element: <TabTrigger key={key} value={key} testID={key} />,
    }));
    fake.sizes.set('a', 80);
    fake.sizes.set('b', 120);
    fake.move('a', 0);
    fake.move('b', 80);

    function List({ ref }: { ref: Ref<LegendListRefLike> }) {
      useImperativeHandle(ref, () => fake.list, []);
      return <>{items.map((item) => item.element)}</>;
    }

    function Strip() {
      const { listRef } = useTabsScroll({
        layout,
        items,
        gap: 0,
        offsetX: 0,
        isRTL: false,
        scrollAlign: 'center',
      });
      const { activeMeasurements } = useIndicatorState(false);
      return (
        <>
          <List ref={listRef} />
          <Text testID="indicator">{activeMeasurements?.x}</Text>
        </>
      );
    }

    const tree = (value: string) => (
      <Root value={value} extra={extra} onValueChange={onValueChange}>
        <Strip />
      </Root>
    );
    const { getByTestId, rerender, unmount } = await render(tree('a'));
    await act(() => fake.emit('otherAxisSize', 36));
    expect(getByTestId('indicator')).toHaveTextContent(/^0$/);

    await fireEvent.press(getByTestId('b'));
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(getByTestId('indicator')).toHaveTextContent(/^0$/);
    expect(fake.list.scrollToKey).not.toHaveBeenCalled();

    await rerender(tree('b'));
    expect(getByTestId('indicator')).toHaveTextContent(/^80$/);
    expect(fake.list.scrollToKey).toHaveBeenCalledTimes(1);
    expect(fake.list.scrollToKey).toHaveBeenCalledWith({
      key: 'b',
      animated: true,
      viewPosition: 0.5,
    });

    await unmount();
    expect(fake.listening()).toBe(0);
    expect(layout.strip.get().isScrollView).toBe(false);
  });
});

// --------------------------------------------------
// Fixed list measurement
// --------------------------------------------------

describe('Tabs fixed list measurement', () => {
  it('measures every registered trigger against the list', () => {
    const layout = createTabsLayoutStore();
    layout.listNode.current = asView({});
    layout.triggerNodes.set(
      'a',
      asView(fakeNode({ x: 0, width: 80, height: 36 }))
    );
    layout.triggerNodes.set(
      'b',
      asView(fakeNode({ x: 80, width: 120, height: 36 }))
    );

    layout.measureTriggers();

    expect(layout.measurements.get('a')).toEqual({
      x: 0,
      width: 80,
      height: 36,
    });
    expect(layout.measurements.get('b')).toEqual({
      x: 80,
      width: 120,
      height: 36,
    });
  });

  it('measures against the list, so a wrapped trigger keeps its list offset', () => {
    const layout = createTabsLayoutStore();
    const list = asView({});
    layout.listNode.current = list;
    const node = fakeNode({ x: 200, width: 100, height: 36 });
    layout.triggerNodes.set('c', asView(node));

    layout.measureTrigger('c');

    expect(node.measureLayout).toHaveBeenCalledWith(
      list,
      expect.any(Function),
      expect.any(Function)
    );
    expect(layout.measurements.get('c')?.x).toBe(200);
  });

  it('re-measures after a native resize (rotation)', () => {
    const layout = createTabsLayoutStore();
    layout.listNode.current = asView({});
    const node = fakeNode({ x: 100, width: 100, height: 36 });
    layout.triggerNodes.set('b', asView(node));
    layout.measureTrigger('b');

    node.frame = { x: 300, width: 300, height: 36 };
    layout.measureTrigger('b');

    expect(layout.measurements.get('b')).toEqual({
      x: 300,
      width: 300,
      height: 36,
    });
  });

  it('measures nothing before the list is mounted', () => {
    const layout = createTabsLayoutStore();
    const node = fakeNode({ x: 0, width: 80, height: 36 });
    layout.triggerNodes.set('a', asView(node));

    layout.measureTriggers();

    expect(node.measureLayout).not.toHaveBeenCalled();
    expect(layout.measurements.get('a')).toBeUndefined();
  });
});

// --------------------------------------------------
// Tabs.ScrollView: children → items
// --------------------------------------------------

describe('getScrollItems', () => {
  const Indicator = () => null;
  const Trigger = (_props: { value: string }) => null;
  const Wrapped = (_props: { value: string }) => null;
  const isIndicator = (element: ReactElement) => element.type === Indicator;

  it('draws the indicator in the content and keys items by their value', () => {
    const { indicator, items } = getScrollItems(
      [
        <Indicator key="i" />,
        <Trigger key="1" value="general" />,
        <Wrapped key="2" value="profile" />,
      ],
      isIndicator
    );

    expect(indicator?.type).toBe(Indicator);
    expect(items.map((item) => item.key)).toEqual(['general', 'profile']);
  });

  it('skips non-element children and falls back to the element key', () => {
    const { items } = getScrollItems(
      [null, false, 'text', <View key="extra" />],
      isIndicator
    );
    expect(items).toHaveLength(1);
    expect(items[0]!.key).toBe('.$extra');
  });
});

// --------------------------------------------------
// Tabs.ScrollView: geometry from LegendList
// --------------------------------------------------

describe('connectLegendListGeometry', () => {
  function setup(
    options: {
      offsetX: number;
      gap: number;
      isRTL?: boolean;
      isLeftRightSwapped?: boolean;
    } = { offsetX: 1, gap: 4 }
  ) {
    const fake = fakeLegendList();
    const layout = createTabsLayoutStore();
    const value = signal<string | undefined>('a');
    fake.sizes.set('a', 84).set('b', 124);
    fake.move('a', 0);
    fake.move('b', 84);
    const connection = connectLegendListGeometry(
      fake.list,
      value,
      layout,
      options
    );
    return { fake, layout, value, connection };
  }

  it('refreshes the other swipe destinations when the viewport changes in RTL', () => {
    const { fake, layout, connection } = setup({
      offsetX: 1,
      gap: 4,
      isRTL: true,
    });
    fake.emit('totalSize', 208);
    fake.emit('otherAxisSize', 36);
    expect(layout.measurements.get('b')).toBeUndefined();

    layout.strip.set({
      isScrollView: true,
      pager: {
        keys: ['a', 'b'],
        mirror: false,
        progress: {
          get: () => 0,
        } as import('react-native-reanimated').SharedValue<number>,
      },
    });
    layout.refreshPages?.();
    expect(layout.measurements.get('b')?.x).toBe(5);
    connection.resize(410);
    expect(layout.measurements.get('b')?.x).toBe(205);
    connection.disconnect();
    expect(layout.refreshPages).toBeUndefined();
  });

  it('writes the selected tab once its height is known', () => {
    const { fake, layout } = setup();
    expect(layout.measurements.get('a')).toBeUndefined();

    fake.emit('otherAxisSize', 36);

    // x after the content padding; the gap is not part of the tab.
    expect(layout.measurements.get('a')).toEqual({
      x: 1,
      width: 80,
      height: 36,
    });
  });

  it('follows the selected tab when it moves', () => {
    const { fake, layout } = setup();
    fake.emit('otherAxisSize', 36);

    fake.move('a', 10);

    expect(layout.measurements.get('a')?.x).toBe(11);
  });

  it('switches to the new tab on selection and stops following the old one', () => {
    const { fake, layout, value } = setup();
    fake.emit('otherAxisSize', 36);

    value.set('b');

    expect(layout.measurements.get('b')).toEqual({
      x: 85,
      width: 120,
      height: 36,
    });
    expect(fake.positionListenerCount('a')).toBe(0);
    expect(fake.positionListenerCount('b')).toBe(1);
  });

  it('picks up a size change of an unmoved tab through sync', () => {
    const { fake, layout, connection } = setup();
    fake.emit('otherAxisSize', 36);

    fake.sizes.set('a', 104);
    connection.sync('a');

    expect(layout.measurements.get('a')?.width).toBe(100);
  });

  it('reports the content width with its padding', () => {
    const { fake, layout } = setup();
    fake.emit('totalSize', 208);
    expect(layout.listWidth.get()).toBe(210);
  });

  it('retains measured sizes across direction changes without a new size event', () => {
    const fake = fakeLegendList();
    const layout = createTabsLayoutStore();
    const selected = signal<string | undefined>('notifications');
    const dimensions = { height: 0, total: 0, viewport: 0 };
    const connect = (isRTL: boolean) =>
      connectLegendListGeometry(
        fake.list,
        selected,
        layout,
        { isRTL, gap: 4, offsetX: 1 },
        dimensions
      );

    fake.sizes.set('notifications', 119);
    fake.move('notifications', 196);
    const rtl = connect(true);
    fake.emit('otherAxisSize', 36);
    fake.emit('totalSize', 389);
    rtl.disconnect();

    const ltr = connect(false);
    expect(layout.measurements.get('notifications')).toEqual({
      x: 197,
      width: 115,
      height: 36,
    });
    fake.move('notifications', 208);
    expect(layout.measurements.get('notifications')?.x).toBe(209);
    ltr.disconnect();
  });

  it('keeps short RTL strips anchored to the trailing edge through rotation', () => {
    const { fake, layout, connection } = setup({
      offsetX: 1,
      gap: 4,
      isRTL: true,
    });
    fake.emit('otherAxisSize', 36);
    fake.emit('totalSize', 208);
    connection.resize(800);
    expect(layout.measurements.get('a')?.x).toBe(719);
    connection.resize(180);
    expect(layout.measurements.get('a')?.x).toBe(129);
  });

  it('mirrors positions under soft RTL (items laid out from the right)', () => {
    // Tab "a" is first, so under RTL it is the rightmost item.
    const { fake, layout } = setup({ offsetX: 1, gap: 4, isRTL: true });
    fake.emit('otherAxisSize', 36);
    expect(layout.measurements.get('a')).toBeUndefined(); // waits for the size

    fake.emit('totalSize', 208);

    // The 4pt trailing gap sits to the left of the 80pt RTL trigger.
    expect(layout.measurements.get('a')).toEqual({
      x: 129,
      width: 80,
      height: 36,
    });
  });

  it('keeps the logical position when React Native swaps left and right (app-wide RTL)', () => {
    const { fake, layout } = setup({
      offsetX: 1,
      gap: 4,
      isRTL: true,
      isLeftRightSwapped: true,
    });
    fake.emit('otherAxisSize', 36);
    fake.emit('totalSize', 208);

    // The 80pt trigger starts at 128, React Native mirrors its position:
    // from the left edge that is the logical position again; the indicator
    // re-bases it against its own mirrored anchor.
    expect(layout.measurements.get('a')?.x).toBe(1);
  });

  it('releases every listener on disconnect', () => {
    const { fake, value, connection } = setup();
    expect(fake.listening()).toBeGreaterThan(0);

    connection.disconnect();
    value.set('b');

    expect(fake.listening()).toBe(0);
  });
});

// --------------------------------------------------
// useMergedRefs
// --------------------------------------------------

describe('useMergedRefs', () => {
  it('forwards the instance to object and callback refs with a stable identity', async () => {
    const objectRef = createRef<ViewRef>();
    const callbackRef = jest.fn();
    const identities = new Set<unknown>();
    let rerender: (() => void) | undefined;

    function Probe() {
      const [, setTick] = useState(0);
      rerender = () => setTick((tick) => tick + 1);
      const ref = useMergedRefs<ViewRef>(objectRef, callbackRef);
      identities.add(ref);
      return (
        <View ref={ref}>
          <Text>probe</Text>
        </View>
      );
    }
    const { unmount } = await render(<Probe />);
    await act(() => rerender?.());

    expect(objectRef.current).not.toBeNull();
    expect(callbackRef).toHaveBeenCalledWith(objectRef.current);
    expect(identities.size).toBe(1);

    await unmount();
    expect(objectRef.current).toBeNull();
    expect(callbackRef).toHaveBeenLastCalledWith(null);
  });
});

// --------------------------------------------------
// scrollToTab
// --------------------------------------------------

describe('getScrollViewPosition', () => {
  const viewport = { scroll: 100, length: 300 }; // shows 100..400

  it.each([
    ['start', 0],
    ['center', 0.5],
    ['end', 1],
  ] as const)('maps %s to a fixed view position', (align, expected) => {
    expect(
      getScrollViewPosition(align, { position: 150, size: 50 }, viewport)
    ).toBe(expected);
  });

  it.each([
    ['fully visible', { position: 150, size: 50 }, undefined],
    ['touching both edges', { position: 100, size: 300 }, undefined],
    ['cut off at the start', { position: 80, size: 50 }, 0],
    ['before the viewport', { position: 0, size: 50 }, 0],
    ['cut off at the end', { position: 380, size: 50 }, 1],
    ['after the viewport', { position: 900, size: 50 }, 1],
    ['wider than the viewport', { position: 50, size: 400 }, 0],
  ] as const)('nearest: %s', (_case, tab, expected) => {
    expect(getScrollViewPosition('nearest', tab, viewport)).toBe(expected);
  });

  it('nearest: centers a tab that has not been measured', () => {
    expect(getScrollViewPosition('nearest', undefined, viewport)).toBe(0.5);
  });
});

describe('scrollListToTab', () => {
  function setup() {
    const fake = fakeLegendList();
    fake.move('a', 0);
    fake.move('b', 120);
    fake.move('c', 500);
    fake.sizes.set('a', 100).set('b', 100).set('c', 100);
    return fake;
  }

  it('scrolls to the tab with the requested alignment', async () => {
    const { list } = setup();

    await scrollListToTab(list, 'c', 'start', true);

    expect(list.scrollToKey).toHaveBeenCalledWith({
      key: 'c',
      animated: true,
      viewPosition: 0,
    });
  });

  it('nearest: does not scroll to a tab that is already visible', async () => {
    const { list } = setup();

    await scrollListToTab(list, 'b', 'nearest', true);

    expect(list.scrollToKey).not.toHaveBeenCalled();
  });

  it('nearest: scrolls just far enough to show a cut-off tab', async () => {
    const { list, viewport } = setup();
    viewport.scroll = 50; // shows 50..350: 'a' is cut off at the start

    await scrollListToTab(list, 'a', 'nearest', false);
    await scrollListToTab(list, 'c', 'nearest', false);

    expect(list.scrollToKey).toHaveBeenNthCalledWith(1, {
      key: 'a',
      animated: false,
      viewPosition: 0,
    });
    expect(list.scrollToKey).toHaveBeenNthCalledWith(2, {
      key: 'c',
      animated: false,
      viewPosition: 1,
    });
  });

  it('ignores an unknown tab and a list that is not mounted', async () => {
    const { list } = setup();

    await scrollListToTab(list, 'missing', 'center', true);
    await scrollListToTab(null, 'a', 'center', true);

    expect(list.scrollToKey).not.toHaveBeenCalled();
  });
});

describe('scrollToKeyAligned', () => {
  it('scrolls once when the layout is already measured', async () => {
    const fake = fakeLegendList();
    fake.move('c', 500);
    fake.sizes.set('c', 100);

    await scrollToKeyAligned(fake.list, 'c', 0, true);

    expect(fake.list.scrollToKey).toHaveBeenCalledTimes(1);
  });

  it('aims again, without animation, when the tab moved during the scroll', async () => {
    // The first scroll aims from estimated sizes; measuring the tabs on
    // the way moves the target, so it lands off by the estimation error.
    const fake = fakeLegendList();
    fake.move('c', 2000);
    jest.mocked(fake.list.scrollToKey).mockImplementationOnce(async () => {
      fake.move('c', 1400);
      fake.sizes.set('c', 76);
    });

    await scrollToKeyAligned(fake.list, 'c', 0.5, true);

    expect(fake.list.scrollToKey).toHaveBeenCalledTimes(2);
    expect(fake.list.scrollToKey).toHaveBeenLastCalledWith({
      key: 'c',
      animated: false,
      viewPosition: 0.5,
    });
  });

  it('stops correcting after a few attempts if the layout never settles', async () => {
    const fake = fakeLegendList();
    let position = 0;
    jest.mocked(fake.list.scrollToKey).mockImplementation(async () => {
      position += 10;
      fake.move('c', position);
    });

    await scrollToKeyAligned(fake.list, 'c', 0, true);

    expect(fake.list.scrollToKey).toHaveBeenCalledTimes(4);
  });
});
