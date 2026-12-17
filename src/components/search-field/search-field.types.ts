import type { Ref, RefObject } from 'react';
import type { ViewProps } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type { TextInputRef, ViewRef } from '../../helpers/internal/types';
import type { ButtonRootProps } from '../button/button.types';
import type {
  InputProps,
  InputRef,
  InputSubscribeOptions,
} from '../input/input.types';

/**
 * Context value provided by SearchField root to child components.
 * Includes the accepted query, change callback and validation state.
 */
export interface SearchFieldContextType {
  /** Current accepted search text */
  value: string | undefined;
  /** Callback invoked when the search text changes */
  onChange: ((value: string) => void) | undefined;
  /** Whether the search field is disabled */
  isDisabled: boolean;
  /** Whether the search field is in an invalid state */
  isInvalid: boolean;
  /** Whether the search field is required */
  isRequired: boolean;
}

/**
 * Props for the SearchField root component
 */
export interface SearchFieldProps extends Omit<ViewProps, 'ref'> {
  ref?: Ref<SearchFieldRef>;

  /** Initial uncontrolled query, read once on mount. */
  defaultValue?: string;

  /**
   * Children elements to be rendered inside the search field
   */
  children?: React.ReactNode;

  /**
   * Controlled search text value
   */
  value?: string;

  /**
   * Callback fired when the search text changes
   */
  onChange?: (value: string) => void;

  /**
   * Whether the search field is disabled
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Whether the search field is in an invalid state
   * @default false
   */
  isInvalid?: boolean;

  /**
   * Whether the search field is required
   * @default false
   */
  isRequired?: boolean;

  /**
   * Classes for the root. Each state is a data attribute: `data-disabled`,
   * `data-invalid`, `data-required`; the search icon carries them too.
   * `SearchField.Input` has the Input's own (`data-focused`…).
   *
   * @example
   * <SearchField className="data-[disabled=true]:opacity-50" />
   */
  className?: string;

  /**
   * Animation configuration for search field
   * - `"disable-all"`: Disable all animations including children (cascades down)
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Props for the SearchField.Group component
 */
export interface SearchFieldGroupProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /**
   * Children elements to be rendered inside the group
   */
  children?: React.ReactNode;

  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Props for customizing the default search icon
 */
export interface SearchFieldSearchIconIconProps {
  /**
   * Size of the search icon
   * @default 16
   */
  size?: number;

  /**
   * Color of the search icon; wins over `colorClassName`
   */
  color?: string;

  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-foreground`). The icon carries the field's states, so a state
   * class works too: `data-[invalid=true]:accent-danger`.
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Props for the SearchField.SearchIcon component
 */
export interface SearchFieldSearchIconProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /**
   * Custom content to replace the default search icon
   */
  children?: React.ReactNode;

  /**
   * Classes for the icon container. It carries the field's
   * `data-disabled`, `data-invalid`, `data-required`.
   */
  className?: string;

  /**
   * Props for customizing the default search icon (ignored when children are provided)
   */
  iconProps?: SearchFieldSearchIconIconProps;
}

/**
 * Props for the SearchField.Input component.
 * Extends InputProps with search-specific defaults (placeholder, a11y role).
 * Omits `value` and `onChangeText` because they are provided by SearchField
 * root through the field store.
 */
export interface SearchFieldInputProps
  extends Omit<InputProps, 'value' | 'onChangeText' | 'bind'> {}

/**
 * Props for customizing the clear button icon
 */
export interface SearchFieldClearButtonIconProps {
  /**
   * Size of the icon
   * @default 14
   */
  size?: number;

  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;

  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-danger`). The icon carries the button's states, so a state
   * class works too: `data-[pressed=true]:accent-foreground`.
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Props for the SearchField.ClearButton component
 */
export type SearchFieldClearButtonProps = ButtonRootProps & {
  ref?: Ref<ViewRef>;
  /**
   * Props for customizing the clear button icon
   */
  iconProps?: SearchFieldClearButtonIconProps;
};

export type SearchFieldSubscribeOptions = InputSubscribeOptions;

export type SearchFieldRef = ViewRef & Pick<InputRef, 'getValue' | 'subscribe'>;

export type SearchFieldPropsWithNativeRef = Omit<SearchFieldProps, 'ref'> & {
  ref?: Ref<SearchFieldRef> | RefObject<ViewRef | null>;
};

export type SearchFieldInputPropsWithNativeRef = Omit<
  SearchFieldInputProps,
  'ref'
> & {
  ref?: Ref<InputRef> | RefObject<TextInputRef | null>;
};
