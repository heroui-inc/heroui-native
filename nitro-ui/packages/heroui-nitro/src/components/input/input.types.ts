import type { Ref } from 'react';
import type { TextInputProps as NitroTextInputProps, TextInputRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';

/** The props Input sets itself from its classes; pass the others straight to NitroUI's TextInput. */
type StyledTextProps = 'ref' | 'style' | 'layout' | 'color' | 'placeholderColor' | 'selectionColor' | 'font' | 'fontSize' | 'fontWeight';

/**
 * heroui-native's Input with NitroUI's TextInput API: the field owns its text (`defaultValue`,
 * `onTextChanged`, `setText` on the ref), and edits can be decided synchronously with
 * `onBeforeTextChange`. `className`, `style` and `layout` style the field around the input.
 */
export interface InputProps extends Omit<NitroTextInputProps, StyledTextProps> {
  /** NitroUI's TextInput: `focus()`, `blur()`, `setText()`, `text`, `isFocused`. */
  ref?: Ref<TextInputRef>;
  /** Classes for the field (background, border, radius, padding, size). */
  className?: string;
  style?: ViewProps['style'];
  layout?: ViewProps['layout'];
  /** Invalid state. Defaults to the enclosing TextField's. */
  isInvalid?: boolean;
  /** Disabled state: dimmed, no focus and no edits. Defaults to the enclosing TextField's. */
  isDisabled?: boolean;
  /** `primary` (default) or `secondary`. Defaults to `secondary` on a Surface. */
  variant?: 'primary' | 'secondary';
  /** `accent-*` class for the caret and selection color. */
  selectionColorClassName?: string;
  /** `accent-*` class for the placeholder color. */
  placeholderColorClassName?: string;
}
