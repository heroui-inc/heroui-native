import { readFileSync } from 'fs';
import { join } from 'path';
import { tabsClassNames, tabsStyleSheet } from '../tabs.styles';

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

  it('keeps the disabled trigger and selected label CSS rules reachable with caller overrides', () => {
    const css = readFileSync(
      join(__dirname, '../../../styles/components/tabs.css'),
      'utf8'
    );
    const trigger = tabsClassNames.trigger({
      className: 'data-[disabled=true]:opacity-40',
    });
    const label = tabsClassNames.label({
      className: 'data-[selected=true]:text-accent',
    });

    expect(trigger.split(' ')).toEqual(
      expect.arrayContaining([
        'tabs__trigger',
        'data-[disabled=true]:opacity-40',
      ])
    );
    expect(label.split(' ')).toEqual(
      expect.arrayContaining([
        'tabs__label',
        'data-[selected=true]:text-accent',
      ])
    );
    expect(css).toMatch(
      /\.tabs__trigger\[data-disabled=['"]true['"]\]\s*\{[^}]*element-disabled/
    );
    expect(css).toMatch(
      /\.tabs__label\[data-selected=['"]true['"]\]\s*\{[^}]*--color-segment-foreground/
    );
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

describe('native page layout', () => {
  it('fills the bounded viewport without forcing an intrinsic height on standalone panels', () => {
    expect(tabsStyleSheet.page).toMatchObject({
      width: '100%',
      height: '100%',
    });
    expect(tabsClassNames.content()).not.toContain('flex-1');
    expect(tabsClassNames.content({ className: 'flex-1' })).toContain('flex-1');
  });
});
