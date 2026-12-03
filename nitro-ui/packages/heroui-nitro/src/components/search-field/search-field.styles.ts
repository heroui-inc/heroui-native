import { tv } from '../../helpers/external/utils';

// Mirrors src/components/search-field/search-field.styles.ts. heroui's classes place the icon,
// the clear button and the input's paddings with logical properties (`inset-inline-*`,
// `padding-inline-*`), which NitroUI doesn't apply yet, so the physical ones are added.
const root = tv({
  base: 'search-field__root',
});

const group = tv({
  base: 'search-field__group',
});

const searchIcon = tv({
  base: 'search-field__search-icon left-3',
});

/**
 * The Input's field (container): `flex-1` stretches it in the row group. NitroUI's Input puts its
 * classes on the field around the native input, so these and the input overrides go together.
 */
const input = tv({
  base: 'search-field__input-container search-field__input',
  variants: {
    hasSearchIcon: {
      true: 'search-field__input--with-search-icon pl-9',
    },
    hasClearButton: {
      true: 'search-field__input--with-clear-button pr-12',
    },
  },
  defaultVariants: {
    hasSearchIcon: false,
    hasClearButton: false,
  },
});

const clearButton = tv({
  base: 'search-field__clear-button right-3',
});

export const searchFieldClassNames = { root, group, searchIcon, input, clearButton };
