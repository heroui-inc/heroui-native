import type { Ref } from 'react';
import type {
  PressableRef,
  RenderablePressableProps,
  RenderableTextProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';

/** Selection mode of a TagGroup */
type SelectionMode = 'none' | 'single' | 'multiple';

/** Selected tag(s): a string (or none) in single mode, an array in multiple mode */
type TagGroupValue = string | string[] | undefined;

/**
 * Options of `subscribe` on the TagGroup root ref
 */
type TagGroupSubscribeOptions = {
  /**
   * Called when the selected tag(s) change, with the new and the previous
   * value. Not called at subscribe time. In controlled mode it follows the
   * accepted `value` prop, not the requests sent through `onValueChange`.
   */
  callback: (value: TagGroupValue, previousValue: TagGroupValue) => void;
  /** Unsubscribes when this signal aborts */
  signal?: AbortSignal;
};

/**
 * Methods on the TagGroup root ref, on top of the native view
 */
type RootMethods = {
  /** The currently selected tag(s), read without re-rendering */
  getValue: () => TagGroupValue;
  /**
   * Listens to selection changes without re-rendering.
   * @returns The unsubscribe function
   */
  subscribe: (options: TagGroupSubscribeOptions) => () => void;
};

/**
 * Root settings held in the TagGroup store. Replaced as a whole when one of
 * them changes; tags re-render once with the new object.
 */
type TagGroupConfig = {
  selectionMode: SelectionMode;
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
  /** Whether `onRemove` is set (the handler itself is read at press time) */
  allowsRemoving: boolean;
  /**
   * Settings of the styled layer (size, variant), kept in the same store so
   * tags read every setting through their single subscription. Opaque to
   * the primitive.
   */
  extra: unknown;
};

/**
 * Root state for app code (`useTagGroup`)
 */
type RootContext = {
  /** The type of selection allowed in the tag group */
  selectionMode: SelectionMode;
  /** Selected tag(s): a string for single, an array for multiple */
  value: TagGroupValue;
  /** Requests a new selection */
  onValueChange: (value: TagGroupValue) => void;
  /** Values of the tags that are disabled */
  disabledValues: readonly string[];
  /** Whether the whole tag group is disabled */
  isDisabled: boolean;
  /** Whether the tag group is invalid (form validation) */
  isInvalid: boolean;
  /** Whether the tag group is required (form validation) */
  isRequired: boolean;
};

/**
 * Props without selection (`selectionMode="none"`, the default)
 */
type NoneRootProps = {
  /** No selection: tags are not selectable */
  selectionMode?: 'none';
  defaultValue?: undefined;
  value?: undefined;
  onValueChange?: undefined;
};

/**
 * Props for single selection
 */
type SingleRootProps = {
  /** One tag at a time; pressing the selected tag deselects it */
  selectionMode: 'single';
  /** Selected tag in uncontrolled mode */
  defaultValue?: string;
  /** Selected tag (controlled) */
  value?: string;
  /** Called when the selected tag changes */
  onValueChange?: (value: string | undefined) => void;
};

/**
 * Props for multiple selection
 */
type MultipleRootProps = {
  /** Any number of tags */
  selectionMode: 'multiple';
  /** Selected tags in uncontrolled mode */
  defaultValue?: string[];
  /** Selected tags (controlled) */
  value?: string[];
  /** Called when the selected tags change */
  onValueChange?: (value: string[]) => void;
};

/**
 * Props for the TagGroup root component
 */
type RootProps = (NoneRootProps | SingleRootProps | MultipleRootProps) & {
  /** Values of the tags that are disabled */
  disabledValues?: readonly string[];
  /** Whether the whole tag group is disabled @default false */
  isDisabled?: boolean;
  /** Whether the tag group is invalid (form validation) @default false */
  isInvalid?: boolean;
  /** Whether the tag group is required (form validation) @default false */
  isRequired?: boolean;
  /**
   * Called with a tag's value when its remove button is pressed. Read at
   * press time, so an inline handler does not re-render the tags.
   */
  onRemove?: (value: string) => void;
  /**
   * @internal Settings of the styled layer stored with the root settings.
   * Pass a memoized object: a new identity re-renders every tag.
   */
  extra?: unknown;
  /** The native view, plus `getValue()` and `subscribe()` */
  ref?: Ref<RootRef>;
} & Omit<RenderableViewProps, 'ref'>;

type RootRef = ViewRef & RootMethods;

/**
 * Props for the TagGroup list container
 */
type ListProps = Omit<RenderableViewProps, 'ref'> & { ref?: Ref<ListRef> };

type ListRef = ViewRef;

/**
 * Props for one tag
 */
type ItemProps = Omit<RenderablePressableProps, 'ref' | 'disabled'> & {
  /** Unique value of this tag */
  value: string;
  /** Whether this tag is disabled */
  isDisabled?: boolean;
  ref?: Ref<ItemRef>;
};

type ItemRef = PressableRef;

/**
 * State of one tag, shared with its parts
 */
type ItemContextValue = {
  /** The tag's value */
  value: string;
  /** Id of the tag view */
  nativeID: string;
  /** Whether the tag is selected */
  isSelected: boolean;
  /** Whether the tag is disabled (root, `disabledValues` or its own prop) */
  isDisabled: boolean;
  /** Root settings, read through the tag's subscription */
  config: TagGroupConfig;
};

/** Props for the tag label */
type ItemLabelProps = Omit<RenderableTextProps, 'ref'> & {
  ref?: Ref<ItemLabelRef>;
};

type ItemLabelRef = TextRef;

/** Props for the tag remove button */
type RemoveButtonProps = Omit<RenderablePressableProps, 'ref'> & {
  ref?: Ref<RemoveButtonRef>;
};

type RemoveButtonRef = PressableRef;

export type {
  ItemContextValue,
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  ListProps,
  ListRef,
  RemoveButtonProps,
  RemoveButtonRef,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  SelectionMode,
  TagGroupConfig,
  TagGroupSubscribeOptions,
  TagGroupValue,
};
