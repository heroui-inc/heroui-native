import { accordionClassNames } from '../accordion.styles';

describe('accordionClassNames', () => {
  it('applies surface styling to both root slots, the trigger and the content', () => {
    const options = { variant: 'surface' } as const;
    const root = accordionClassNames.root(options);

    expect(root.container()).toContain(
      'accordion__root-container--variant-surface'
    );
    expect(root.separator()).toContain(
      'accordion__root-separator--variant-surface'
    );
    expect(accordionClassNames.trigger(options)).toContain(
      'accordion__trigger--variant-surface'
    );
    expect(accordionClassNames.content(options)).toContain(
      'accordion__content--variant-surface'
    );
    expect(accordionClassNames.root().container()).not.toContain(
      '--variant-surface'
    );
  });

  it('only applies rotation styling to the built-in chevron', () => {
    expect(accordionClassNames.indicator({ hasChevron: true })).toContain(
      'accordion__indicator--chevron'
    );
    const custom = accordionClassNames.indicator({ className: 'rotate-90' });
    expect(custom).toContain('rotate-90');
    expect(custom).not.toContain('accordion__indicator--chevron');
  });
});
