import { createTabsLayoutStore } from '../tabs.context';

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
