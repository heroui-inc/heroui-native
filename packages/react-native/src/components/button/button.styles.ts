import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Button root. It carries `data-pressed` and `data-disabled` (from
 * PressableFeedback): the disabled look is a CSS rule on `data-disabled`.
 */
const root = tv({
  base: 'button__root',
  variants: {
    variant: {
      primary: 'button__root--variant-primary',
      secondary: 'button__root--variant-secondary',
      tertiary: 'button__root--variant-tertiary',
      outline: 'button__root--variant-outline',
      ghost: 'button__root--variant-ghost',
      danger: 'button__root--variant-danger',
      ['danger-soft']: 'button__root--variant-danger-soft',
    },
    size: {
      sm: 'button__root--size-sm',
      md: 'button__root--size-md',
      lg: 'button__root--size-lg',
    },
    isIconOnly: {
      true: 'button__root--is-icon-only',
    },
    feedbackVariant: {
      'scale-highlight': '',
      'scale-ripple': '',
      'scale': '',
      'none': 'button__root--no-scale',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
    isIconOnly: false,
    feedbackVariant: 'scale-highlight',
  },
});

const label = tv({
  base: 'button__label',
  variants: {
    variant: {
      primary: 'button__label--variant-primary',
      secondary: 'button__label--variant-secondary',
      tertiary: 'button__label--variant-tertiary',
      outline: 'button__label--variant-outline',
      ghost: 'button__label--variant-ghost',
      danger: 'button__label--variant-danger',
      ['danger-soft']: 'button__label--variant-danger-soft',
    },
    size: {
      sm: 'button__label--size-sm',
      md: 'button__label--size-md',
      lg: 'button__label--size-lg',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
  },
});

/**
 * Button background style definition.
 * Absolute-fill container rendered behind the button surface, matching the
 * root's border radius per size and clipping its content.
 */
const background = tv({
  base: 'button__background',
  variants: {
    size: {
      sm: 'button__background--size-sm',
      md: 'button__background--size-md',
      lg: 'button__background--size-lg',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

/**
 * The press feedback's color per variant: the background of the highlight
 * and the wave of the ripple. On a theme that draws its own background
 * (e.g. glass) the soft variants use a subtler color.
 */
const feedback = tv({
  base: 'button__feedback',
  variants: {
    variant: {
      primary: 'button__feedback--variant-primary',
      secondary: 'button__feedback--variant-secondary',
      tertiary: 'button__feedback--variant-tertiary',
      outline: 'button__feedback--variant-outline',
      ghost: 'button__feedback--variant-ghost',
      danger: 'button__feedback--variant-danger',
      ['danger-soft']: 'button__feedback--variant-danger-soft',
    },
    hasThemeBackground: {
      true: '',
    },
  },
  compoundVariants: [
    {
      variant: ['secondary', 'tertiary'],
      hasThemeBackground: true,
      class: 'button__feedback--soft-on-theme-background',
    },
    {
      variant: ['outline', 'ghost'],
      hasThemeBackground: true,
      class: 'button__feedback--clear-on-theme-background',
    },
  ],
  defaultVariants: {
    variant: 'primary',
    hasThemeBackground: false,
  },
});

export const buttonClassNames = combineStyles({
  root,
  label,
  background,
  feedback,
});
