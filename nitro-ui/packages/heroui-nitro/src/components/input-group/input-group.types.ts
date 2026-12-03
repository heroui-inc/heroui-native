import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { InputProps } from '../input/input.types';

/** Root animation: `'disable-all'` turns off the animations of everything inside. */
export type InputGroupRootAnimation = 'disable-all' | undefined;

/**
 * Shared with InputGroup's parts: the measured Prefix and Suffix widths, applied as the Input's
 * leading and trailing padding.
 */
export interface InputGroupContextValue {
  /** Whether the entire input group is disabled */
  isDisabled: boolean;
  /** Measured width of the Prefix (0 when absent) */
  prefixWidth: number;
  /** Measured width of the Suffix (0 when absent) */
  suffixWidth: number;
  setPrefixWidth: (width: number) => void;
  setSuffixWidth: (width: number) => void;
}

/**
 * Props for the InputGroup root: a layout container for Prefix, Input and Suffix.
 */
export interface InputGroupProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /**
   * Disables the group: the affixes dim and stop taking touches, and the Input is disabled.
   * @default false
   */
  isDisabled?: boolean;
  animation?: InputGroupRootAnimation;
}

interface InputGroupDecoratorBaseProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /**
   * Non-interactive: touches pass through to the Input underneath (focusing it).
   * @default false
   */
  isDecorative?: boolean;
}

/** Props for InputGroup.Prefix, on the leading side of the Input. */
export interface InputGroupPrefixProps extends InputGroupDecoratorBaseProps {}

/** Props for InputGroup.Suffix, on the trailing side of the Input. */
export interface InputGroupSuffixProps extends InputGroupDecoratorBaseProps {}

/** Props for InputGroup.Input: Input's. */
export interface InputGroupInputProps extends InputProps {}
