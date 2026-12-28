import type { ReactNode, Ref } from 'react';
import type { ColorValue, TextInputRef, ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { ButtonRootProps } from '../button/button.types';
import type { InputProps } from '../input/input.types';

/** Root animation: `'disable-all'` turns off the animations of everything inside. */
export type SearchFieldRootAnimation = 'disable-all' | undefined;

/** Shared with SearchField's parts. */
export interface SearchFieldContextValue {
  /** The search text when controlled */
  value?: string;
  onChange?: (value: string) => void;
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
}

/** Which optional parts are composed, so the Input pads for them. */
export interface SearchFieldSlotsContextValue {
  hasSearchIcon: boolean;
  hasClearButton: boolean;
  setHasSearchIcon: (isPresent: boolean) => void;
  setHasClearButton: (isPresent: boolean) => void;
  /** The native input, which ClearButton empties. */
  input: { current: TextInputRef | null };
}

export interface SearchFieldProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** The search text (controlled). */
  value?: string;
  /** Called as the text changes, and with `''` when cleared. */
  onChange?: (value: string) => void;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** @default false */
  isRequired?: boolean;
  animation?: SearchFieldRootAnimation;
}

export interface SearchFieldGroupProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
}

export interface SearchFieldSearchIconIconProps {
  /** @default 16 */
  size?: number;
  /** @default theme `muted` */
  color?: ColorValue;
}

export interface SearchFieldSearchIconProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the magnifying glass. */
  children?: ReactNode;
  iconProps?: SearchFieldSearchIconIconProps;
}

/** Input's props, with search defaults: "Search..." placeholder and the search return key. */
export interface SearchFieldInputProps extends InputProps {}

export interface SearchFieldClearButtonIconProps {
  /** @default 14 */
  size?: number;
  /** @default theme `muted` */
  color?: ColorValue;
}

export interface SearchFieldClearButtonProps extends Omit<ButtonRootProps, 'children'> {
  /** Replaces the close icon. */
  children?: ReactNode;
  iconProps?: SearchFieldClearButtonIconProps;
}
