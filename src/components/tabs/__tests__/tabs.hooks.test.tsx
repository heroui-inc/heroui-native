import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Pressable, Text } from 'react-native';
import { pressByTestId } from 'test-utils';
import { Root, Trigger, useRootStore } from '../../../primitives/tabs';
import { createTabsLayoutStore, type TabsStyleConfig } from '../tabs.context';
import {
  useIndicatorState,
  useTabsMeasurements,
  useTabsSubscription,
  useTabsTrigger,
  useTriggerLayout,
} from '../tabs.hooks';
import type {
  MeasurementsContextValue,
  TabsRootRef,
  TabsSubscribeOptions,
  TabsTriggerContextValue,
} from '../tabs.types';

describe('useTriggerLayout', () => {
  it('keeps the replacement trigger registered when the old one unmounts', async () => {
    const layout = createTabsLayoutStore();
    function Button() {
      const { triggerRef } = useTriggerLayout({ layout, value: 'a' });
      return <Pressable ref={triggerRef} />;
    }

    const { rerender, unmount } = await render(<Button key="old" />);
    const original = layout.triggerNodes.get('a');
    expect(original).toBeDefined();

    await rerender(
      <>
        <Button key="old" />
        <Button key="new" />
      </>
    );
    const replacement = layout.triggerNodes.get('a');
    expect(replacement).toBeDefined();
    expect(replacement).not.toBe(original);

    await rerender(<Button key="new" />);
    expect(layout.triggerNodes.get('a')).toBe(replacement);

    await unmount();
    expect(layout.triggerNodes.has('a')).toBe(false);
  });
});

describe('useTabsSubscription', () => {
  it('uses the latest callback without resubscribing and stops on unmount', async () => {
    const ref = createRef<TabsRootRef>();
    function Listener(options: TabsSubscribeOptions) {
      useTabsSubscription(ref, options);
      return null;
    }
    const tree = (callback?: TabsSubscribeOptions['callback']) => (
      <Root ref={ref} defaultValue="a">
        <Trigger value="a" testID="a" />
        <Trigger value="b" testID="b" />
        {callback && <Listener callback={callback} />}
      </Root>
    );
    const { rerender } = await render(tree());
    const subscribe = jest.spyOn(ref.current!, 'subscribe');
    const first = jest.fn();
    const second = jest.fn();

    await rerender(tree(first));
    await rerender(tree(second));
    await pressByTestId('b');
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('b', 'a');

    await rerender(tree());
    await pressByTestId('a');
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('useIndicatorState', () => {
  async function renderIndicator(
    layout: ReturnType<typeof createTabsLayoutStore>,
    mirrored = false
  ) {
    const rendered = jest.fn();
    const extra = { variant: 'primary', layout };
    const hook = await renderHook(
      () => {
        rendered();
        return { store: useRootStore(), ...useIndicatorState(mirrored) };
      },
      {
        wrapper: ({ children }) => (
          <Root defaultValue="a" extra={extra}>
            {children}
          </Root>
        ),
      }
    );

    return { ...hook, rendered };
  }

  it('renders only for the selected tab’s measurements', async () => {
    const layout = createTabsLayoutStore();
    layout.setMeasurements('a', { x: 0, width: 80, height: 36 });
    layout.setMeasurements('b', { x: 80, width: 120, height: 36 });
    const { result, rendered } = await renderIndicator(layout);
    expect(result.current.activeMeasurements?.x).toBe(0);
    await act(() => result.current.store.setValue('b'));
    expect(result.current.activeMeasurements?.x).toBe(80);
    rendered.mockClear();
    await act(() => layout.listWidth.set(500));
    await act(() =>
      layout.setMeasurements('a', { x: 0, width: 90, height: 36 })
    );
    expect(rendered).not.toHaveBeenCalled();
    await act(() =>
      layout.setMeasurements('b', { x: 90, width: 120, height: 36 })
    );
    expect(result.current.activeMeasurements?.x).toBe(90);
  });

  it('tracks strip width for mirrored anchors without reading the aggregate record', async () => {
    const layout = createTabsLayoutStore();
    const { result } = await renderIndicator(layout, true);

    await act(() => layout.listWidth.set(500));
    expect(result.current.listWidth).toBe(500);
    expect(countSubscribers(layout.measurementsRecord)).toBe(0);
  });

  it('moves between unmeasured keys and releases the new key on unmount', async () => {
    const layout = createTabsLayoutStore();
    const { result, unmount } = await renderIndicator(layout);
    const { store } = result.current;
    await act(() => store.setValue('b'));
    expect(countSubscribers(layout.measurements.at('a'))).toBe(0);
    await act(() => layout.setMeasurements('b', { x: 0, width: 1, height: 1 }));
    expect(result.current.activeMeasurements?.width).toBe(1);
    await unmount();
    expect(countSubscribers(layout.measurements.at('b'))).toBe(0);
    expect(countSubscribers(store.value)).toBe(0);
  });
});

describe('useTabsMeasurements (deprecated)', () => {
  function renderMeasurements() {
    const layout = createTabsLayoutStore();
    const extra: TabsStyleConfig = { variant: 'secondary', layout };
    const result: { current?: MeasurementsContextValue } = {};
    function Probe() {
      result.current = useTabsMeasurements();
      return null;
    }
    return {
      layout,
      result,
      rendered: render(
        <Root defaultValue="a" extra={extra}>
          <Probe />
        </Root>
      ),
    };
  }

  it('returns the variant and the current layout', async () => {
    const { result, rendered } = renderMeasurements();
    await rendered;

    expect(result.current).toMatchObject({
      variant: 'secondary',
      measurements: {},
      listWidth: 0,
      isScrollView: false,
    });
  });

  it('follows measurements written through its setters', async () => {
    const { result, rendered } = renderMeasurements();
    await rendered;

    await act(() => {
      result.current!.setMeasurements('a', { x: 10, width: 100, height: 40 });
      result.current!.setListWidth(300);
      result.current!.setIsScrollView(true);
    });

    expect(result.current).toMatchObject({
      measurements: { a: { x: 10, width: 100, height: 40 } },
      listWidth: 300,
      isScrollView: true,
    });
  });
});

describe('useTabsTrigger', () => {
  it('returns the trigger state as plain values, without the store', async () => {
    const extra: TabsStyleConfig = {
      variant: 'secondary',
      layout: createTabsLayoutStore(),
    };
    const results: Record<string, TabsTriggerContextValue> = {};
    function Probe() {
      const state = useTabsTrigger();
      results[state.value] = state;
      return <Text>{state.value}</Text>;
    }
    await render(
      <Root defaultValue="a" extra={extra}>
        <Trigger value="a" testID="trigger-a">
          <Probe />
        </Trigger>
        <Trigger value="b" testID="trigger-b" disabled>
          <Probe />
        </Trigger>
      </Root>
    );

    expect(results.a).toEqual({
      value: 'a',
      nativeID: expect.any(String),
      isSelected: true,
      isDisabled: false,
      variant: 'secondary',
    });
    expect(results.b).toMatchObject({ isSelected: false, isDisabled: true });
    expect(screen.getByText('a')).toBeTruthy();
  });

  it('follows the selection', async () => {
    const extra: TabsStyleConfig = {
      variant: 'primary',
      layout: createTabsLayoutStore(),
    };
    const results: Record<string, TabsTriggerContextValue> = {};
    function Probe() {
      const state = useTabsTrigger();
      results[state.value] = state;
      return null;
    }
    await render(
      <Root defaultValue="a" extra={extra}>
        <Trigger value="a" testID="trigger-a">
          <Probe />
        </Trigger>
        <Trigger value="b" testID="trigger-b">
          <Probe />
        </Trigger>
      </Root>
    );

    await pressByTestId('trigger-b');

    expect(results.a!.isSelected).toBe(false);
    expect(results.b!.isSelected).toBe(true);
  });
});
