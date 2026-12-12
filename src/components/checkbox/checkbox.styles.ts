import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Root. Its states live in `checkbox.css` as data-attribute rules
 * (`data-selected`, `data-pressed`, `data-disabled`, `data-invalid`);
 * override any of them with utilities, e.g. `data-[pressed=true]:scale-90`.
 * The variant stays a class: it is a look, not a state.
 */
const root = tv({
  base: 'checkbox__root',
  variants: {
    variant: {
      primary: 'checkbox__root--variant-primary',
      secondary: 'checkbox__root--variant-secondary',
    },
    isSelected: {
      true: '',
      false: '',
    },
    isInvalid: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      isSelected: false,
      isInvalid: true,
      className: 'checkbox__root--is-selected-false--is-invalid',
    },
  ],
  defaultVariants: {
    variant: 'primary',
    isSelected: false,
    isInvalid: false,
  },
});

/**
 * Checkbox background style definition — generic absolute-fill container
 * behind the checkbox content (clipped by the root's `overflow: hidden`),
 * hosting theme-specific layers (e.g. a glass blur layer).
 */
const background = tv({
  base: 'checkbox__background',
});

/**
 * Indicator. Hidden while unselected, it fades, squares its corners, slides
 * and scales in when selected (`checkbox.css`). Every one of those values is
 * a class on a state, e.g. `data-[selected=true]:rounded-full`.
 */
const indicator = tv({
  base: 'checkbox__indicator',
});

/** The default check icon's color: an `accent-*` class becomes its `color` */
const icon = tv({
  base: 'accent-accent-foreground',
});

export const checkboxClassNames = combineStyles({
  root,
  background,
  indicator,
  icon,
});

export const checkboxStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
