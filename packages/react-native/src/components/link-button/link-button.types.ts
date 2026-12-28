import type {
  ButtonLabelProps,
  ButtonRootPropsScale,
} from '../button/button.types';

/**
 * Props for the LinkButton component.
 *
 * Button props without `variant` and `feedbackVariant`: the ghost variant
 * and the press scale without a highlight are fixed.
 */
export type LinkButtonProps = Omit<
  ButtonRootPropsScale,
  'variant' | 'feedbackVariant' | 'classNames'
>;

/**
 * Props for the LinkButton.Label sub-component.
 * Equivalent to ButtonLabelProps.
 */
export type LinkButtonLabelProps = ButtonLabelProps;
