import { selectClassNames as styles } from '../select.styles';

it('keeps trigger state overrides when the default surface is removed', () => {
  const className = 'px-2 px-4 data-[disabled=true]:opacity-50';
  const styled = styles.trigger({ className });
  expect(styled).toBe(styles.trigger({ variant: 'default', className }));
  expect(styled.split(' ')).toContain('select__trigger--variant-default');

  const unstyled = styles.trigger({ variant: 'unstyled', className });
  expect(unstyled.split(' ')).toEqual([
    'select__trigger',
    'px-4',
    'data-[disabled=true]:opacity-50',
  ]);
});

it('keeps the dialog wrapper, panel and popover overrides independent', () => {
  const { wrapper, content } = styles.dialogContent();
  const frame = wrapper({ className: 'p-4' }).split(' ');
  const panel = content({ className: ['p-2 rounded-lg', 'p-6'] }).split(' ');

  expect(frame).toEqual(['select__dialog-content-wrapper', 'p-4']);
  expect(panel).toEqual(['select__dialog-content', 'rounded-lg', 'p-6']);
  expect(styles.content().split(' ')).not.toContain('p-6');
});

it.each([
  ['triggerIndicatorIcon', 'accent-foreground', 'open'],
  ['itemIndicatorIcon', 'accent-accent-soft-foreground', 'selected'],
] as const)(
  'preserves state colors when overriding %s',
  (slot, color, state) => {
    const stateColor = 'data-[' + state + '=true]:accent-danger';
    const icon = styles[slot]({ className: 'accent-success ' + stateColor });
    expect(icon.split(' ')).toEqual(['accent-success', stateColor]);
    expect(styles[slot]()).toBe(color);
  }
);

it('keeps selection and disabled classes on the item when overriding spacing', () => {
  const item = styles.item({
    className:
      'gap-1 gap-3 data-[selected=true]:bg-accent data-[disabled=true]:opacity-50',
  });
  expect(item.split(' ')).toEqual([
    'select__item',
    'gap-3',
    'data-[selected=true]:bg-accent',
    'data-[disabled=true]:opacity-50',
  ]);
  expect(styles.itemLabel().split(' ')).not.toContain('gap-3');
});
