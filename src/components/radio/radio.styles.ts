import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/** Root item layout style */
const root = tv({
  base: 'radio__root',
});

/**
 * Indicator (the radio circle). Its states live in `radio.css` as
 * data-attribute rules (`data-selected`, `data-invalid`); override any of
 * them with utilities, e.g. `data-[selected=true]:bg-success`. The variant
 * stays a class: it is a look, not a state.
 */
const indicator = tv({
  base: 'radio__indicator',
  variants: {
    variant: {
      primary: 'radio__indicator--variant-primary',
      secondary: 'radio__indicator--variant-secondary',
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
});

/**
 * Indicator background style definition — generic absolute-fill container
 * behind the indicator content (clipped by the indicator's
 * `overflow: hidden`), hosting theme-specific layers (e.g. a glass blur
 * layer).
 */
const indicatorBackground = tv({
  base: 'radio__indicator-background',
});

/**
 * Indicator thumb. Hidden and larger while unselected, it fades in and
 * shrinks into place when selected (`radio.css`). Each of those values is a
 * class on a state, e.g. `scale-125 data-[selected=true]:scale-100`.
 */
const indicatorThumb = tv({
  base: 'radio__indicator-thumb',
});

export const radioClassNames = combineStyles({
  root,
  indicator,
  indicatorBackground,
  indicatorThumb,
});

export const radioStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
