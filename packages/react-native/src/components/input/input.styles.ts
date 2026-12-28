import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Container style definition — wraps the background layer and the text
 * input. The text input cannot host children, so the background renders as
 * a sibling behind it inside this container.
 */
const container = tv({
  base: '',
});

/**
 * Background style definition — absolute-fill container behind the text
 * input, hosting theme-specific layers (e.g. glass blur) or custom content
 * (gradients, images).
 */
const background = tv({
  base: 'input__background',
});

/**
 * @note The focus and invalid ring is iOS's outline and Android's border.
 * Platform-prefixed utilities (`ios:`, `android:`) stay here because the
 * uniwind CSS parser does not support them inside custom CSS classes, so
 * they paint the ring with `--input-ring-color`, and `input.css` sets that
 * variable per state (`[data-focused]`, `[data-invalid]`). The state rules
 * live in the components layer, so an app class such as
 * `data-[focused=true]:border-success` always wins over them. All plain
 * styles live in `styles/components/input.css`.
 *
 * @note `rtl:text-right` is required because React Native resolves a `TextInput`'s
 * `textAlign` physically (unlike `Text`), so the typed text and placeholder must be
 * explicitly aligned to the trailing side in RTL layouts.
 */
const input = tv({
  base: 'input__input ios:outline ios:outline-(color:--input-ring-color) android:border-[1.5px] android:border-(color:--input-ring-color) rtl:text-right',
  variants: {
    variant: {
      primary:
        'input__input--variant-primary ios:shadow-field android:[elevation:1]',
      secondary: 'input__input--variant-secondary',
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
});

const placeholderTextColor = tv({
  base: 'accent-field-placeholder',
});

/** Matched against the text input's data attributes */
const inputSelectionColor = tv({
  base: 'accent-accent data-[invalid=true]:accent-danger',
});

export const inputClassNames = combineStyles({
  container,
  background,
  input,
  inputSelectionColor,
  placeholderTextColor,
});

export const inputStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
