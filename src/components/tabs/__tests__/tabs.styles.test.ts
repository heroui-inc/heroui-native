import { tabsClassNames } from '../tabs.styles';

describe('tabsClassNames', () => {
  it('switches the list and both scroll slots together without leaking primary styles', () => {
    const secondary = { variant: 'secondary' } as const;

    expect(tabsClassNames.list()).toContain('tabs__list--variant-primary');
    expect(tabsClassNames.list(secondary)).toContain(
      'tabs__list--variant-secondary'
    );
    expect(tabsClassNames.list(secondary)).not.toContain('--variant-primary');
    expect(tabsClassNames.scrollView()).toContain(
      'tabs__scroll-view--variant-primary'
    );
    expect(tabsClassNames.scrollViewContentContainer()).toContain(
      'tabs__scroll-view-content-container--variant-primary'
    );
    expect(tabsClassNames.scrollView(secondary)).not.toContain(
      '--variant-primary'
    );
    expect(tabsClassNames.scrollViewContentContainer(secondary)).not.toContain(
      '--variant-primary'
    );
  });

  it('only applies disabled styling to disabled triggers', () => {
    const disabled = 'disabled:element-disabled';
    expect(tabsClassNames.trigger()).not.toContain(disabled);
    expect(tabsClassNames.trigger({ isDisabled: false })).not.toContain(
      disabled
    );
    expect(tabsClassNames.trigger({ isDisabled: true })).toContain(disabled);
  });

  it('uses mutually exclusive selected and unselected label classes', () => {
    const selected = tabsClassNames.label({ isSelected: true }).split(' ');
    const unselected = tabsClassNames.label({ isSelected: false }).split(' ');

    expect(selected).toContain('tabs__label--is-selected');
    expect(selected).not.toContain('tabs__label--is-selected-false');
    expect(unselected).toContain('tabs__label--is-selected-false');
    expect(unselected).not.toContain('tabs__label--is-selected');
  });

  it('applies the scrolling indicator modifier only to the primary variant', () => {
    const modifier = 'tabs__indicator--variant-primary--is-scroll-view';
    expect(tabsClassNames.indicator()).not.toContain(modifier);
    expect(tabsClassNames.indicator({ isScrollView: true })).toContain(
      modifier
    );

    expect(tabsClassNames.indicator()).toContain('shadow-sm');
    for (const isScrollView of [false, true]) {
      const secondary = tabsClassNames.indicator({
        variant: 'secondary',
        isScrollView,
      });
      expect(secondary).toContain('tabs__indicator--variant-secondary');
      expect(secondary).not.toContain('--variant-primary');
      expect(secondary).not.toContain('shadow-sm');
      expect(secondary).not.toContain('shadow-surface/25');
    }
  });

  it('lets the caller override the primary shadow without losing scroll positioning', () => {
    const classes = tabsClassNames
      .indicator({
        isScrollView: true,
        className: 'shadow-none',
      })
      .split(' ');
    expect(classes).toContain('shadow-none');
    expect(classes).not.toContain('shadow-sm');
    expect(classes).toContain(
      'tabs__indicator--variant-primary--is-scroll-view'
    );
  });
});
