import { tabsClassNames } from '../tabs.styles';

describe('tabsClassNames', () => {
  it('applies the scrolling indicator modifier only to the primary variant', () => {
    const modifier = 'tabs__indicator--variant-primary--is-scroll-view';
    expect(tabsClassNames.indicator()).not.toContain(modifier);
    expect(tabsClassNames.indicator({ isScrollView: true })).toContain(
      modifier
    );

    const secondary = tabsClassNames.indicator({
      variant: 'secondary',
      isScrollView: true,
    });
    expect(secondary).toContain('tabs__indicator--variant-secondary');
    expect(secondary).not.toContain(modifier);
    expect(secondary).not.toContain('shadow-sm');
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
