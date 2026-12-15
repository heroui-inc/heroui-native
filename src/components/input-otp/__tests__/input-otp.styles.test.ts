import { inputOTPClassNames as styles } from '../input-otp.styles';

it('defaults to primary and keeps active and invalid overrides on the chosen variant', () => {
  expect(styles.slot()).toBe(styles.slot({ variant: 'primary' }));
  expect(styles.slot().split(' ')).toContain(
    'input-otp__slot--variant-primary'
  );
  const tokens = styles
    .slot({
      variant: 'secondary',
      className:
        'w-8 w-10 data-[active=true]:border-0 data-[invalid=true]:outline-danger',
    })
    .split(' ');
  expect(tokens).toEqual([
    'input-otp__slot',
    'input-otp__slot--variant-secondary',
    'w-10',
    'data-[active=true]:border-0',
    'data-[invalid=true]:outline-danger',
  ]);
});

it('merges placeholder and local text utilities independently from character and caret styles', () => {
  const placeholder = styles.slotPlaceholder({
    className: ['text-xs text-muted', 'text-xl'],
  });
  expect(placeholder.split(' ')).toEqual([
    'input-otp__slot-placeholder',
    'text-muted',
    'text-xl',
  ]);
  expect(
    styles.slotValue({ className: 'text-lg text-2xl' }).split(' ')
  ).toEqual(['input-otp__slot-value', 'text-2xl']);
  expect(
    styles.slotCaret({ className: 'opacity-50 opacity-100' }).split(' ')
  ).toEqual(['input-otp__slot-caret', 'opacity-100']);
});
