import { tv } from '../../helpers/external/utils';

// Mirrors src/components/select/select.styles.ts. Shadows are applied natively.
const trigger = tv({
  base: '',
  variants: {
    variant: { default: 'select__trigger--variant-default', unstyled: '' },
    isDisabled: { true: 'select__trigger--is-disabled', false: '' },
  },
  defaultVariants: { variant: 'default' },
});

const value = tv({
  base: 'select__value',
  variants: {
    isSelected: { true: 'select__value--is-selected', false: 'select__value--is-selected-false' },
  },
});

const triggerIndicator = tv({ base: 'select__trigger-indicator' });
const portal = tv({ base: 'select__portal' });
const overlay = tv({ base: 'select__overlay' });

/** Position, scale, translation and opacity are set natively; classes for them have no effect. */
const content = tv({ base: 'select__content' });

const dialogContent = tv({
  slots: {
    wrapper: 'select__dialog-content-wrapper',
    content: 'select__dialog-content',
  },
});

const listLabel = tv({ base: 'select__list-label' });
const item = tv({
  base: 'select__item',
  variants: { isDisabled: { true: 'element-disabled', false: '' } },
});
const itemLabel = tv({ base: 'select__item-label' });
const itemDescription = tv({ base: 'select__item-description' });
const itemIndicator = tv({ base: 'select__item-indicator' });

export const selectClassNames = {
  trigger,
  value,
  triggerIndicator,
  portal,
  overlay,
  content,
  dialogContent,
  listLabel,
  item,
  itemLabel,
  itemDescription,
  itemIndicator,
};
