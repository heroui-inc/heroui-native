import { tagGroupClassNames as styles } from '../tag-group.styles';

it('defaults to medium tags and uses the default surface', () => {
  expect(styles.tag()).toBe(styles.tag({ size: 'md', variant: 'default' }));
  expect(styles.tagLabel()).toBe(styles.tagLabel({ size: 'md' }));
  expect(styles.tagBackground()).toBe(styles.tagBackground({ size: 'md' }));
});

it.each(['sm', 'md', 'lg'] as const)(
  'keeps %s tag, label and background sizes aligned',
  (size) => {
    for (const variant of ['default', 'surface'] as const) {
      const tokens = styles.tag({ size, variant }).split(' ');
      expect(tokens.filter((token) => token.includes('--'))).toEqual([
        `tag-group__tag--variant-${variant}`,
        `tag-group__tag--size-${size}`,
      ]);
    }

    expect(styles.tagLabel({ size }).split(' ')).toContain(
      `tag-group__tag-label--size-${size}`
    );
    expect(styles.tagBackground({ size }).split(' ')).toContain(
      `tag-group__tag-background--size-${size}`
    );
  }
);

it('resolves conflicting utilities within their own slot and state', () => {
  const tag = styles
    .tag({
      variant: 'surface',
      className:
        'gap-1 gap-3 data-[selected=true]:bg-success data-[disabled=true]:opacity-50',
    })
    .split(' ');
  expect(tag).toContain('gap-3');
  expect(tag).not.toContain('gap-1');
  expect(tag).toContain('tag-group__tag--variant-surface');
  expect(tag).toContain('data-[selected=true]:bg-success');
  expect(tag).toContain('data-[disabled=true]:opacity-50');

  const icon = styles
    .removeButtonIcon({
      className: 'data-[selected=true]:accent-success',
    })
    .split(' ');
  expect(icon).toContain('accent-field-foreground');
  expect(icon).toContain('data-[selected=true]:accent-success');
  expect(icon).not.toContain(
    'data-[selected=true]:accent-accent-soft-foreground'
  );
  expect(styles.removeButton()).not.toContain('accent-success');
});
