import type {
  PressableRef,
  RenderablePressableProps,
  RenderableTextProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';

/** Key type for identifying tags within a TagGroup */
type TagKey = string | number;

/** Selection mode for the TagGroup */
type SelectionMode = 'none' | 'single' | 'multiple';

/**
 * Props for the TagGroup root component.
 * Manages selection state, disabled keys, and remove functionality.
 *
 * @extends RenderableViewProps Inherits view props with the `render` prop
 */
type RootProps = RenderableViewProps & {
  /** The type of selection allowed in the tag group @default "none" */
  selectionMode?: SelectionMode;
  /** The currently selected keys (controlled) */
  selectedKeys?: Iterable<TagKey>;
  /** The initial selected keys (uncontrolled) */
  defaultSelectedKeys?: Iterable<TagKey>;
  /** Handler called when the selection changes */
  onSelectionChange?: (keys: Set<TagKey>) => void;
  /** Keys of tags that should be disabled */
  disabledKeys?: Iterable<TagKey>;
  /** Whether the entire tag group is disabled */
  isDisabled?: boolean;
  /** Whether the tag group is in an invalid state (e.g. form validation) */
  isInvalid?: boolean;
  /** Whether the tag group is required (e.g. form validation) */
  isRequired?: boolean;
  /** Handler called when tags are removed */
  onRemove?: (keys: Set<TagKey>) => void;
};

/**
 * Root context value for TagGroup.
 * Derived from RootProps with internal Set representation for key collections.
 */
type RootContextValue = Required<
  Pick<RootProps, 'selectionMode' | 'isDisabled' | 'isInvalid' | 'isRequired'>
> &
  Pick<RootProps, 'onRemove'> & {
    selectedKeys: Set<TagKey>;
    disabledKeys: Set<TagKey>;
    onSelectionChange: NonNullable<RootProps['onSelectionChange']>;
  };

/**
 * Props for the TagGroup list container component.
 *
 * @extends RenderableViewProps Inherits view props with the `render` prop
 */
type ListProps = RenderableViewProps;

/**
 * Props for an individual tag item component.
 *
 * @extends RenderablePressableProps Inherits pressable props with the `render` prop
 */
type ItemProps = Omit<RenderablePressableProps, 'id'> & {
  /** Unique identifier for this tag */
  id: TagKey;
  /** Whether this specific tag is disabled */
  isDisabled?: boolean;
};

/**
 * Props for the tag item label component.
 * Renders the text content of a tag and provides accessibility labeling.
 *
 * @extends RenderableTextProps Inherits text props with the `render` prop
 */
type ItemLabelProps = RenderableTextProps;

/**
 * Props for the tag remove button component.
 *
 * @extends RenderablePressableProps Inherits pressable props with the `render` prop
 */
type RemoveButtonProps = RenderablePressableProps;

/** Reference type for the TagGroup root component */
type RootRef = ViewRef;

/** Reference type for the TagGroup list component */
type ListRef = ViewRef;

/** Reference type for the tag item component */
type ItemRef = PressableRef;

/** Reference type for the tag item label component */
type ItemLabelRef = TextRef;

/** Reference type for the tag remove button component */
type RemoveButtonRef = PressableRef;

export type {
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  ListProps,
  ListRef,
  RemoveButtonProps,
  RemoveButtonRef,
  RootContextValue,
  RootProps,
  RootRef,
  SelectionMode,
  TagKey,
};
