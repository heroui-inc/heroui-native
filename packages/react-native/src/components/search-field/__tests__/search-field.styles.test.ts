import { searchFieldClassNames as styles } from '../search-field.styles';

it.each([
  [false, false],
  [false, true],
  [true, false],
  [true, true],
])(
  'reserves only composed slots (icon %s, clear %s)',
  (hasSearchIcon, hasClearButton) => {
    const tokens = styles.input({ hasSearchIcon, hasClearButton }).split(' ');
    expect(tokens).toContain('search-field__input');
    expect(tokens).toContain('rtl:text-right');
    expect(tokens.includes('search-field__input--with-search-icon')).toBe(
      hasSearchIcon
    );
    expect(tokens.includes('search-field__input--with-clear-button')).toBe(
      hasClearButton
    );
  }
);

it('keeps layout and state classes local to their slot', () => {
  expect(styles.input()).toBe(
    styles.input({ hasSearchIcon: false, hasClearButton: false })
  );
  expect(styles.searchIcon().split(' ')).toContain('rtl:-scale-x-100');
  for (const slot of [
    'root',
    'group',
    'inputContainer',
    'input',
    'searchIcon',
    'clearButton',
  ] as const) {
    const classes = styles[slot]({
      className: 'w-5 w-8 data-[disabled=true]:opacity-50',
    }).split(' ');
    expect(classes).toContain('w-8');
    expect(classes).not.toContain('w-5');
    expect(classes).toContain('data-[disabled=true]:opacity-50');
    expect(styles[slot]()).not.toContain('w-8');
  }
  for (const color of [styles.searchIconColor, styles.clearButtonIconColor]) {
    expect(color()).toBe('accent-muted');
    expect(
      color({
        className: 'accent-danger data-[pressed=true]:accent-foreground',
      })
    ).toBe('accent-danger data-[pressed=true]:accent-foreground');
  }
});
