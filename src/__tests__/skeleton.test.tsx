/**
 * What a skeleton shows and when, and what it takes from its group.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { mergeSettings } from '../components/skeleton/skeleton.context';
import {
  HeroUINativeProvider,
  Skeleton,
  SkeletonGroup,
  type SkeletonSettings,
} from '../index';

jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  return require('../../test-utils/mock-loose-module').mockLooseModule({
    createAnimatedComponent: (Component: unknown) => Component,
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useReducedMotion: jest.fn(() => false),
    css: { keyframes: (frames: unknown) => frames },
    cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
    linear: (...points: number[]) => `linear(${points.length})`,
  });
});
jest.mock('react-native-worklets', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule({
    scheduleOnUI: () => {},
  })
);
jest.mock('react-native-gesture-handler', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('react-native-svg', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule({
    default: require('react-native').View,
  })
);
jest.mock('@lodev09/react-native-true-sheet', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('@lodev09/react-native-true-sheet/reanimated', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('react-native-safe-area-context', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  })
);

const CONFIG = { devInfo: { stylingPrinciples: false } };

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <HeroUINativeProvider config={CONFIG}>{children}</HeroUINativeProvider>
);

const show = (ui: React.ReactElement) => render(ui, { wrapper });

/** Placeholders are hidden from screen readers, so from queries as well */
const hidden = { includeHiddenElements: true };

/** Gives a placeholder its place in the window */
const layOut = (testID: string, x: number, width = 100, height = 40) =>
  fireEvent(screen.getByTestId(testID, hidden), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
    currentTarget: {
      measureInWindow: (
        callback: (x: number, y: number, width: number, height: number) => void
      ) => callback(x, 0, width, height),
    },
  });

/** Styles of the loops running inside a placeholder */
const getLoops = (testID: string) =>
  screen
    .getByTestId(testID, hidden)
    .queryAll((node) => {
      const style = StyleSheet.flatten(node.props.style) as any;
      return style?.animationIterationCount === 'infinite';
    })
    .map((node) => StyleSheet.flatten(node.props.style) as any);

beforeEach(() => {
  (useReducedMotion as jest.Mock).mockReturnValue(false);
});

describe('Skeleton content', () => {
  it('shows the children only once loaded', async () => {
    const ui = (isLoading?: boolean) => (
      <Skeleton testID="skeleton" isLoading={isLoading}>
        <Text>Loaded</Text>
      </Skeleton>
    );
    const { rerender } = await show(ui());
    expect(screen.getByTestId('skeleton', hidden)).toBeTruthy();
    expect(screen.queryByText('Loaded', hidden)).toBeNull();

    await rerender(ui(false));
    expect(screen.queryByTestId('skeleton', hidden)).toBeNull();
    expect(screen.getByText('Loaded')).toBeTruthy();
  });

  it('loads until there is data, and calls the function only then', async () => {
    const children = jest.fn((post: { title: string }) => (
      <Text>{post.title}</Text>
    ));
    const ui = (data?: { title: string } | null, isLoading?: boolean) => (
      <Skeleton testID="skeleton" data={data} isLoading={isLoading}>
        {children}
      </Skeleton>
    );
    const { rerender } = await show(ui(undefined));
    expect(screen.getByTestId('skeleton', hidden)).toBeTruthy();
    await rerender(ui(null));
    expect(screen.getByTestId('skeleton', hidden)).toBeTruthy();
    expect(children).not.toHaveBeenCalled();

    await rerender(ui({ title: 'Hello' }));
    expect(screen.queryByTestId('skeleton', hidden)).toBeNull();
    expect(screen.getByText('Hello')).toBeTruthy();

    // An explicit `isLoading` wins, both ways
    await rerender(ui({ title: 'Hello' }, true));
    expect(screen.getByTestId('skeleton', hidden)).toBeTruthy();
    await rerender(ui(undefined, false));
    expect(screen.queryByTestId('skeleton', hidden)).toBeNull();
    expect(screen.queryByText('Hello')).toBeNull();
  });

  it('counts falsy data as data', async () => {
    await show(
      <Skeleton data={0}>{(count) => <Text>{`${count} likes`}</Text>}</Skeleton>
    );
    expect(screen.getByText('0 likes')).toBeTruthy();
  });

  it('leaves nothing behind without children', async () => {
    await show(
      <View testID="parent">
        <Skeleton isLoading={false} />
        <Skeleton isLoading={false}>{undefined}</Skeleton>
        <Skeleton isLoading={false}>{false}</Skeleton>
        <Skeleton.Text isLoading={false}>{undefined}</Skeleton.Text>
      </View>
    );
    expect(screen.getByTestId('parent').children).toHaveLength(0);
  });

  it('shows the placeholder content only while loading', async () => {
    const ui = (isLoading: boolean) => (
      <Skeleton isLoading={isLoading} placeholder={<View testID="icon" />}>
        <Text>Loaded</Text>
      </Skeleton>
    );
    const { rerender } = await show(ui(true));
    expect(screen.getByTestId('icon', hidden)).toBeTruthy();
    await rerender(ui(false));
    expect(screen.queryByTestId('icon', hidden)).toBeNull();
  });

  it('keeps the children mounted, hidden at the size of the skeleton', async () => {
    const onMount = jest.fn();
    const Content = () => {
      const { useEffect } = require('react');
      useEffect(onMount, []);
      return <Text>Loaded</Text>;
    };
    const ui = (isLoading: boolean) => (
      <Skeleton testID="skeleton" keepMounted isLoading={isLoading}>
        <Content />
      </Skeleton>
    );
    const { rerender } = await show(ui(true));
    await layOut('skeleton', 0, 320, 180);

    const getWrapper = () => screen.getByText('Loaded', hidden).parent!;
    expect(screen.queryByText('Loaded')).toBeNull();
    expect(StyleSheet.flatten(getWrapper().props.style)).toMatchObject({
      position: 'absolute',
      opacity: 0,
      width: 320,
      height: 180,
    });

    await rerender(ui(false));
    expect(screen.getByText('Loaded')).toBeTruthy();
    const loaded = StyleSheet.flatten(getWrapper().props.style) as any;
    expect(loaded.position).toBeUndefined();
    expect(loaded.opacity).toBeUndefined();
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  it('calls the `onLayout` it is given and still measures', async () => {
    const onLayout = jest.fn();
    await show(
      <Skeleton testID="skeleton" highlightColor="#fff" onLayout={onLayout} />
    );
    await layOut('skeleton', 0);
    expect(onLayout).toHaveBeenCalledTimes(1);
    expect(getLoops('skeleton')).toHaveLength(1);
  });
});

describe('Skeleton.Text', () => {
  it('draws a bar per line, then the text', async () => {
    const ui = (text?: string) => (
      <Skeleton.Text
        data={text}
        lines={3}
        className="text-base"
        classNames={{ line: 'bar' }}
      >
        {text}
      </Skeleton.Text>
    );
    const countBars = () =>
      screen.root!.queryAll((node) =>
        String(node.props.className ?? '').includes('skeleton__text-bar ')
      ).length;

    const { rerender } = await show(
      <View collapsable={false}>{ui(undefined)}</View>
    );
    expect(countBars()).toBe(3);

    await rerender(<View collapsable={false}>{ui('Loaded')}</View>);
    expect(countBars()).toBe(0);
    expect(screen.getByText('Loaded')).toBeTruthy();
  });

  it('follows its group', async () => {
    await show(
      <SkeletonGroup isLoading={false}>
        <Skeleton.Text>Loaded</Skeleton.Text>
      </SkeletonGroup>
    );
    expect(screen.getByText('Loaded')).toBeTruthy();
  });
});

describe('SkeletonGroup', () => {
  it('sets every skeleton inside, unless one has its own value', async () => {
    await show(
      <SkeletonGroup isLoading={false}>
        <Skeleton>
          <Text>Plain</Text>
        </Skeleton>
        <SkeletonGroup.Item isLoading={undefined}>
          <Text>Item</Text>
        </SkeletonGroup.Item>
        <SkeletonGroup>
          <Skeleton>
            <Text>Nested</Text>
          </Skeleton>
        </SkeletonGroup>
        <Skeleton isLoading testID="own">
          <Text>Own</Text>
        </Skeleton>
      </SkeletonGroup>
    );
    expect(screen.getByText('Plain')).toBeTruthy();
    expect(screen.getByText('Item')).toBeTruthy();
    expect(screen.getByText('Nested')).toBeTruthy();
    expect(screen.getByTestId('own', hidden)).toBeTruthy();
  });

  it('keeps view props for its own view, and says it is busy', async () => {
    const onLayout = jest.fn();
    await show(
      <SkeletonGroup isLoading testID="group" onLayout={onLayout}>
        <Skeleton testID="item" />
      </SkeletonGroup>
    );
    expect(screen.getAllByTestId('group', hidden)).toHaveLength(1);
    expect(screen.getByTestId('group')).toBeBusy();
    await layOut('item', 0);
    expect(onLayout).not.toHaveBeenCalled();
  });

  it('hides with `isSkeletonOnly` only once loaded', async () => {
    const ui = (isLoading?: boolean) => (
      <SkeletonGroup isSkeletonOnly isLoading={isLoading} testID="group" />
    );
    const { rerender } = await show(ui());
    expect(screen.getByTestId('group')).toBeTruthy();
    await rerender(ui(false));
    expect(screen.queryByTestId('group')).toBeNull();
  });
});

describe('mergeSettings', () => {
  const merge = (base: SkeletonSettings, own: SkeletonSettings) =>
    mergeSettings(base, own);

  it('merges the timing and keeps what is not set', () => {
    const entering = { duration: 100 };
    expect(
      merge(
        { animation: { duration: 800, entering }, variant: 'pulse' },
        { animation: { delay: 150 }, variant: undefined }
      )
    ).toMatchObject({
      animation: { duration: 800, delay: 150, entering },
      variant: 'pulse',
    });
  });

  it('replaces when either side turns motion off', () => {
    const timing = { duration: 800 };
    expect(merge({ animation: timing }, { animation: false }).animation).toBe(
      false
    );
    expect(merge({ animation: false }, { animation: timing }).animation).toBe(
      timing
    );
  });

  it('merges classes, and lets a closer class beat a farther color', () => {
    expect(
      merge(
        { classNames: { highlight: 'bg-red-500', content: 'flex-1' } },
        { classNames: { highlight: 'bg-blue-500' } }
      ).classNames
    ).toEqual({ highlight: 'bg-blue-500', content: 'flex-1' });
    expect(
      merge(
        { highlightColor: 'red' },
        { classNames: { highlight: 'bg-blue-500' } }
      ).highlightColor
    ).toBeUndefined();
  });
});

describe('the shimmer', () => {
  const sweep = async (ui: React.ReactElement) => {
    await show(ui);
    await layOut('a', 0);
    await layOut('b', 200);
    return [getLoops('a')[0], getLoops('b')[0]];
  };

  it('is one sweep, reached later by skeletons farther along', async () => {
    jest.useFakeTimers({ now: 10_000 });
    const [a, b] = await sweep(
      <>
        <Skeleton testID="a" highlightColor="#fff" />
        <Skeleton testID="b" highlightColor="#fff" />
      </>
    );
    // Same keyframes and width: one speed for both
    expect(b.animationName).toBe(a.animationName);
    expect(b.width).toBe(a.width);

    // 200 of the 750 pt window plus its 375 pt highlight, of 1500 ms
    expect(a.animationDelay).toBe(-(10_000 % 1500));
    expect(b.animationDelay).toBeCloseTo(
      -((10_000 - (200 / (750 * 1.5)) * 1500) % 1500)
    );
    jest.useRealTimers();
  });

  it('is not drawn with motion off', async () => {
    (useReducedMotion as jest.Mock).mockReturnValue(true);
    const loops = await sweep(
      <>
        <Skeleton testID="a" highlightColor="#fff" />
        <Skeleton testID="b" highlightColor="#fff" />
      </>
    );
    expect(loops).toEqual([undefined, undefined]);
  });
});
