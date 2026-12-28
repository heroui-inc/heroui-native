import { tv } from '../../helpers/external/utils';

// Mirrors src/components/menu/menu.styles.ts. Shadows are applied natively.
const portal = tv({ base: 'menu__portal' });
const overlay = tv({ base: 'menu__overlay' });

/** Position, scale, translation and opacity are set natively; classes for them have no effect. */
const content = tv({ base: 'menu__content' });

const label = tv({ base: 'menu__label' });

/** Press feedback (background and scale) is set natively. */
const item = tv({
  base: 'menu__item',
  variants: {
    // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
    isDisabled: { true: 'element-disabled', false: '' },
    isOutsideSubMenuOnOpen: { true: 'menu__item--is-outside-sub-menu-on-open', false: '' },
  },
});

/** The layer behind an item that fades in while it is pressed. */
const itemHighlight = tv({
  base: 'absolute inset-0 rounded-2xl',
  variants: {
    variant: { default: 'bg-default', danger: 'bg-danger-soft/10' },
  },
  defaultVariants: { variant: 'default' },
});

const itemTitle = tv({
  base: 'menu__item-title',
  variants: {
    variant: {
      default: 'menu__item-title--variant-default',
      danger: 'menu__item-title--variant-danger',
    },
  },
  defaultVariants: { variant: 'default' },
});

const itemDescription = tv({ base: 'menu__item-description' });
const itemIndicator = tv({ base: 'menu__item-indicator' });

export const menuClassNames = {
  portal,
  overlay,
  content,
  label,
  item,
  itemHighlight,
  itemTitle,
  itemDescription,
  itemIndicator,
};
