import { menuClassNames as styles } from '../menu.styles';

it('defaults to a standard item and title', () => {
  expect(styles.item()).toBe(styles.item({ variant: 'default' }));
  expect(styles.itemTitle().split(' ')).toContain(
    'menu__item-title--variant-default'
  );
});

it.each(['default', 'danger'] as const)(
  'keeps the %s variant on the item and its title',
  (variant) => {
    const tokens = styles.item({ variant }).split(' ');
    expect(tokens.includes('menu__item--variant-danger')).toBe(
      variant === 'danger'
    );

    expect(
      styles
        .itemTitle({ variant })
        .split(' ')
        .filter((token) => token.includes('--variant-'))
    ).toEqual(['menu__item-title--variant-' + variant]);
  }
);

it('preserves state utilities and isolates overrides by slot', () => {
  const tokens = styles
    .item({
      variant: 'danger',
      className:
        'gap-1 gap-4 data-[selected=true]:bg-accent data-[disabled=true]:opacity-50',
    })
    .split(' ');
  expect(tokens).toEqual(
    expect.arrayContaining([
      'gap-4',
      'menu__item--variant-danger',
      'data-[selected=true]:bg-accent',
      'data-[disabled=true]:opacity-50',
    ])
  );
  expect(tokens).not.toContain('gap-1');
  const icon = styles
    .itemIndicatorIcon({
      className: 'accent-success data-[selected=true]:accent-danger',
    })
    .split(' ');
  expect(icon).toContain('accent-success');
  expect(icon).not.toContain('accent-muted');
  expect(icon).toContain('data-[selected=true]:accent-danger');
  expect(styles.itemIndicatorIcon()).toBe('accent-muted');
  expect(styles.itemIndicator().split(' ')).not.toContain('accent-success');
});
