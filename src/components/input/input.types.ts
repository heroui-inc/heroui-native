import type { ReactNode, Ref, RefObject } from 'react';
import type { TextInputProps } from 'react-native';
import type { ThemeColor } from '../../helpers/external/hooks';
import type {
  PlainViewProps,
  TextInputRef,
  ViewRef,
} from '../../helpers/internal/types';

/**
 * Props for the Input.Background sub-component.
 * Generic absolute-fill container behind the text input. When no `children`
 * are given, the active library theme decides the default content (e.g. a
 * frosted-glass blur layer when the theme is `glass`).
 */
export type InputBackgroundProps = PlainViewProps & {
  ref?: Ref<ViewRef>;
  /**
   * Classes for the background. Inside an Input it carries the input's
   * state: `data-focused`, `data-invalid`, `data-disabled`,
   * `data-readonly`.
   */
  className?: string;
  /**
   * Theme color token forwarded to the theme content as the opaque fallback
   * on platforms without native blur (Android / web)
   * @default 'field'
   */
  fallbackColor?: ThemeColor;
};

/**
 * Props for the Input component
 */
interface BaseInputProps extends Omit<TextInputProps, 'ref'> {
  ref?: Ref<InputRef>;
  /**
   * Whether the input is in an invalid state (overrides context)
   * @default undefined
   */
  isInvalid?: boolean;
  /**
   * Whether the input is disabled (overrides context)
   * @default undefined
   */
  isDisabled?: boolean;
  /**
   * Variant style for the input
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';
  /**
   * Classes for the text input. Each state is a data attribute:
   * `data-focused`, `data-invalid`, `data-disabled`, `data-readonly`
   * (not editable while enabled); the container and the background carry
   * them too.
   *
   * @example
   * <Input className="data-[focused=true]:outline-success data-[focused=true]:border-success" />
   */
  className?: string;
  /**
   * Additional CSS classes for the outer container that wraps the
   * background layer and the text input (e.g. `flex-1` in row layouts).
   * When no background layer is present the text input is the root element,
   * so these classes are merged onto it instead — root-level layout stays
   * consistent across themes either way. Carries the same data attributes
   * as the text input.
   */
  containerClassName?: string;
  /**
   * Background layer rendered behind the text input.
   * - `undefined` (default): renders `Input.Background` when the active
   *   library theme registers default background content (e.g. `glass`);
   *   the fallback color follows the variant (primary → field token,
   *   secondary → default token); otherwise no layer and no wrapper
   * - custom node: replaces the default layer entirely and wraps the text
   *   input (wrap content in `Input.Background` to keep absolute-fill and
   *   clipping)
   * - `null`: removes the background layer (bare text input root)
   */
  background?: ReactNode;
  /**
   * Custom className for the selection color. Matched against the text
   * input's data attributes.
   * @default "accent-accent data-[invalid=true]:accent-danger"
   */
  selectionColorClassName?: string;
  /**
   * Custom className for the placeholder text color
   * @default "field-placeholder"
   */
  placeholderColorClassName?: string;
}

interface InputSource<T> {
  peek(): T;
  subscribe(listener: (value: T) => void): { dispose(): void };
}

/** A writable text source. Form fields may also handle edits, blur and validation. */
export interface InputBinding extends InputSource<string> {
  set(value: string): void;
  change?(value: string): void;
  blur?(): void;
  readonly invalid?: InputSource<boolean>;
  readonly disabled?: InputSource<boolean>;
  readonly required?: InputSource<boolean>;
  readonly readOnly?: InputSource<boolean>;
  readonly focused?: { set(value: boolean): void };
  readonly error?: InputSource<string | undefined>;
}

type InputOwnership =
  | { bind?: never }
  | {
      /**
       * Edit this source instead of the inherited TextField binding.
       * Siblings keep the parent binding. Omit value and defaultValue
       * for both direct and inherited bindings.
       */
      bind: InputBinding;
      value?: never;
      defaultValue?: never;
    };

export type InputProps = BaseInputProps & InputOwnership;

// Existing native ref objects can receive the same augmented instance.
export type InputPropsWithNativeRef = Omit<BaseInputProps, 'ref'> &
  InputOwnership & {
    ref?: Ref<InputRef> | RefObject<TextInputRef | null>;
  };

/**
 * Reference type for the Input component.
 * Resolves to the native text input instance (`TextInputInstance` under
 * React Native's Strict TypeScript API), so refs can call `.focus()`,
 * `.blur()`, `.clear()`, and other instance methods.
 */
export type InputRef = TextInputRef & {
  /** The last accepted text, including uncontrolled edits. */
  getValue: () => string;
  /** Listen for accepted changes. Returns an unsubscribe function. */
  subscribe: (options: InputSubscribeOptions) => () => void;
};

export type InputSubscribeOptions = {
  /** Called only when the accepted text changes, without an initial call. */
  callback: (next: string, previous: string) => void;
  signal?: AbortSignal;
};
