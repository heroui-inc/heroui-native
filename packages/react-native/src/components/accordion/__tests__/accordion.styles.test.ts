import { accordionClassNames } from '../accordion.styles';

describe('accordionClassNames', () => {
  it('keeps surface styling off all default slots', () => {
    const { container, separator } = accordionClassNames.root();

    expect(container()).not.toContain('--variant-surface');
    expect(separator()).not.toContain('--variant-surface');
    expect(accordionClassNames.trigger()).not.toContain('--variant-surface');
    expect(accordionClassNames.content()).not.toContain('--variant-surface');
  });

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
  });

  it('lets the container slot override root spacing without affecting the separator', () => {
    const { container, separator } = accordionClassNames.root({
      variant: 'surface',
    });
    const classes = container({ className: ['p-2', 'p-6'] }).split(' ');

    expect(classes).toContain('p-6');
    expect(classes).not.toContain('p-2');
    expect(classes).toContain('accordion__root-container--variant-surface');
    expect(separator({ className: 'hidden' }).split(' ')).toEqual(
      expect.arrayContaining([
        'accordion__root-separator--variant-surface',
        'hidden',
      ])
    );
    expect(separator()).not.toContain('p-6');
    expect(container()).not.toContain('hidden');
  });

  it('only applies rotation styling to the built-in chevron', () => {
    expect(accordionClassNames.indicator({ hasChevron: true })).toContain(
      'accordion__indicator--chevron'
    );
    const custom = accordionClassNames.indicator({
      hasChevron: false,
      className: 'rotate-90',
    });
    expect(custom).toContain('rotate-90');
    expect(custom).not.toContain('accordion__indicator--chevron');
  });
});
