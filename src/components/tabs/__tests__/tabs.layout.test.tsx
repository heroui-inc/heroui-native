/**
 * Layout state of the styled Tabs: the measurement store behind the
 * indicator, and the deprecated `useTabsMeasurements` hook built on it.
 * Both are React-only, so Jest loads them without the styled components.
 */
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { pressByTestId } from 'test-utils';
import { Root, Trigger } from '../../../primitives/tabs';
import {
  createTabsLayoutStore,
  useTabsMeasurements,
  useTabsTrigger,
  type TabsStyleConfig,
} from '../tabs.context';
import type {
  MeasurementsContextValue,
  TabsTriggerContextValue,
} from '../tabs.types';

const tab = (x: number, width = 100, height = 40) => ({ x, width, height });

describe('Tabs layout store', () => {
  it('notifies only the subscribers of the measured tab', () => {
    const layout = createTabsLayoutStore();
    const onA = jest.fn();
    const onB = jest.fn();
    layout.measurements.at('a').subscribe(onA);
    layout.measurements.at('b').subscribe(onB);

    layout.setMeasurements('a', tab(0));

    expect(layout.measurements.get('a')).toEqual(tab(0));
    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).not.toHaveBeenCalled();
  });

  it('ignores a re-measure with the same layout', () => {
    // Every `onLayout` re-reports the trigger; an unchanged one must not
    // wake the indicator or the scroll view.
    const layout = createTabsLayoutStore();
    layout.setMeasurements('a', tab(0));
    const record = layout.measurementsRecord.get();
    const onA = jest.fn();
    layout.measurements.at('a').subscribe(onA);

    layout.setMeasurements('a', tab(0));

    expect(onA).not.toHaveBeenCalled();
    expect(layout.measurementsRecord.get()).toBe(record);
  });

  it('stores a changed layout and keeps every tab in the record', () => {
    const layout = createTabsLayoutStore();
    layout.setMeasurements('a', tab(0));
    layout.setMeasurements('b', tab(100));

    layout.setMeasurements('a', tab(0, 120));

    expect(layout.measurements.get('a')).toEqual(tab(0, 120));
    expect(layout.measurementsRecord.get()).toEqual({
      a: tab(0, 120),
      b: tab(100),
    });
  });
});

describe('useTabsMeasurements (deprecated)', () => {
  function renderHook() {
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
    const { result, rendered } = renderHook();
    await rendered;

    expect(result.current).toMatchObject({
      variant: 'secondary',
      measurements: {},
      listWidth: 0,
      isScrollView: false,
    });
  });

  it('follows measurements written through its setters', async () => {
    const { result, rendered } = renderHook();
    await rendered;

    await act(() => {
      result.current!.setMeasurements('a', tab(10));
      result.current!.setListWidth(300);
      result.current!.setIsScrollView(true);
    });

    expect(result.current).toMatchObject({
      measurements: { a: tab(10) },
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
