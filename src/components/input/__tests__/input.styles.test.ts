import { inputClassNames as styles } from '../input.styles';

it('defaults to primary and limits the platform shadows to that variant', () => {
  expect(styles.input()).toBe(styles.input({ variant: 'primary' }));

  const primary = styles.input().split(' ');
  const secondary = styles.input({ variant: 'secondary' }).split(' ');

  for (const token of [
    'input__input--variant-primary',
    'ios:shadow-field',
    'android:[elevation:1]',
  ]) {
    expect(primary).toContain(token);
    expect(secondary).not.toContain(token);
  }
  expect(secondary).toContain('input__input--variant-secondary');
  expect(primary).not.toContain('input__input--variant-secondary');

  for (const tokens of [primary, secondary]) {
    expect(tokens).toContain('rtl:text-right');
    expect(tokens).toContain('ios:outline-(color:--input-ring-color)');
    expect(tokens).toContain('android:border-(color:--input-ring-color)');
  }
});

it('keeps ring, text and background overrides local to their slots', () => {
  const input = styles
    .input({
      className:
        'w-8 w-10 data-[focused=true]:border-success data-[invalid=true]:border-danger',
    })
    .split(' ');
  expect(input).toContain('w-10');
  expect(input).not.toContain('w-8');
  expect(input).toContain('data-[focused=true]:border-success');
  expect(input).toContain('data-[invalid=true]:border-danger');

  expect(styles.container({ className: 'flex-none flex-1' })).toBe('flex-1');
  expect(
    styles.background({ className: 'opacity-50 opacity-100' }).split(' ')
  ).toEqual(['input__background', 'opacity-100']);
  expect(styles.placeholderTextColor({ className: 'accent-muted' })).toBe(
    'accent-muted'
  );
  expect(styles.inputSelectionColor().split(' ')).toEqual([
    'accent-accent',
    'data-[invalid=true]:accent-danger',
  ]);
  expect(
    styles
      .inputSelectionColor({ className: 'data-[invalid=true]:accent-warning' })
      .split(' ')
  ).toEqual(['accent-accent', 'data-[invalid=true]:accent-warning']);
});
