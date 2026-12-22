import { tv } from '../../helpers/external/utils';

// Mirrors src/components/slider/slider.styles.ts. The knob's field shadow is applied natively.
const root = tv({
  base: 'slider__root',
  variants: {
    orientation: {
      horizontal: 'slider__root--orientation-horizontal',
      vertical: 'slider__root--orientation-vertical',
    },
    isDisabled: { true: 'slider__root--is-disabled', false: '' },
  },
  defaultVariants: { orientation: 'horizontal', isDisabled: false },
});

const output = tv({ slots: { container: '', text: 'slider__output-text' } });

const track = tv({
  base: 'slider__track',
  variants: {
    orientation: {
      horizontal: 'slider__track--orientation-horizontal',
      vertical: 'slider__track--orientation-vertical',
    },
  },
  defaultVariants: { orientation: 'horizontal' },
});

/** The fill's position and length follow the value; `left`/`width` (or `bottom`/`height`) classes have no effect. */
const fill = tv({
  base: 'slider__fill',
  variants: {
    orientation: {
      horizontal: 'slider__fill--orientation-horizontal',
      vertical: 'slider__fill--orientation-vertical',
    },
  },
  defaultVariants: { orientation: 'horizontal' },
});

/** The thumb's position follows the value and the knob's scale is animated natively. */
const thumb = tv({
  slots: { thumbContainer: 'slider__thumb-container', thumbKnob: 'slider__thumb-knob' },
  variants: {
    orientation: {
      horizontal: { thumbContainer: 'slider__thumb-container--orientation-horizontal' },
      vertical: { thumbContainer: 'slider__thumb-container--orientation-vertical' },
    },
  },
  defaultVariants: { orientation: 'horizontal' },
});

export const sliderClassNames = { root, output, track, fill, thumb };
