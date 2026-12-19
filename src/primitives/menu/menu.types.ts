import type {
  ForceMountable,
  PlainTextProps,
  PlainViewProps,
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';

// --------------------------------------------------
// Menu Key
// --------------------------------------------------

/** Key type for identifying items within a Menu Group */
type MenuKey = string | number;

/** Selection mode for a Menu Group */
type GroupSelectionMode = 'none' | 'single' | 'multiple';

// --------------------------------------------------
// Group
// --------------------------------------------------

/**
 * Props for the Menu Group component.
 * Manages selection state and disabled keys for grouped menu items.
 *
 * @extends RenderableViewProps Inherits view props with the `render` prop
 */
type GroupProps = RenderableViewProps & {
  /** The type of selection allowed in the group @default "none" */
  selectionMode?: GroupSelectionMode;
  /** The currently selected keys (controlled) */
  selectedKeys?: Iterable<MenuKey>;
  /** The initial selected keys (uncontrolled) */
  defaultSelectedKeys?: Iterable<MenuKey>;
  /** Handler called when the selection changes */
  onSelectionChange?: (keys: Set<MenuKey>) => void;
  /** Keys of items that should be disabled */
  disabledKeys?: Iterable<MenuKey>;
  /** Whether the entire group is disabled */
  isDisabled?: boolean;
  /**
   * Whether selecting an item in this group should close the menu.
   * Applied to all child items unless overridden at the item level.
   * When `undefined`, falls back to the default behavior based on `selectionMode`
   * (`false` for `"multiple"`, `true` otherwise).
   */
  shouldCloseOnSelect?: boolean;
  /**
   * Whether to prevent deselecting the last selected item in `"single"` selection mode.
   * When `true`, pressing an already-selected item is a no-op (radio-group behavior).
   * Has no effect when `selectionMode` is `"multiple"` or `"none"`.
   * @default false
   */
  disallowEmptySelection?: boolean;
};

/**
 * Internal context value for a Menu Group.
 * Holds resolved selection state and callbacks.
 */
type GroupContextValue = Required<
  Pick<GroupProps, 'selectionMode' | 'isDisabled'>
> & {
  /** Resolved set of currently selected keys */
  selectedKeys: Set<MenuKey>;
  /** Resolved set of disabled keys */
  disabledKeys: Set<MenuKey>;
  /** Callback to update the selection */
  onSelectionChange: NonNullable<GroupProps['onSelectionChange']>;
  /**
   * Group-level close-on-select preference.
   * `undefined` means no group-level override (use default behavior).
   */
  shouldCloseOnSelect: boolean | undefined;
  /**
   * Whether deselecting the last item is prevented in single-selection mode.
   */
  disallowEmptySelection: boolean;
};

// --------------------------------------------------
// Item
// --------------------------------------------------

/**
 * Visual variant for a menu item.
 * - `'default'` – Standard menu item styling.
 * - `'danger'`  – Destructive-action styling (e.g. red text).
 */
type ItemVariant = 'default' | 'danger';

/**
 * Internal context value exposed to Menu Item children
 * (ItemTitle, ItemDescription, ItemIndicator).
 */
interface IItemContext {
  /** Item identifier (undefined for standalone items without id) */
  id: MenuKey | undefined;
  /** Whether the item is currently selected */
  isSelected: boolean;
  /** Whether the item is disabled */
  isDisabled: boolean;
  /**
   * Visual variant of the item.
   * @default 'default'
   */
  variant: ItemVariant;
}

/**
 * Props for the Menu Item component.
 * When used standalone, acts as a regular pressable with optional selection.
 * When used inside a Menu Group, participates in the group's selection logic.
 *
 * @extends RenderablePressableProps Inherits pressable props except 'disabled'
 */
type ItemProps = Omit<RenderablePressableProps, 'disabled'> & {
  /**
   * Unique identifier for this item. Required when inside a Menu Group.
   */
  id?: MenuKey;
  /** Whether this item is disabled */
  isDisabled?: boolean;
  /**
   * Whether pressing this item should close the menu.
   * Defaults to `true`. Forced to `false` when inside a Group with
   * `selectionMode="multiple"`.
   * @default true
   */
  shouldCloseOnSelect?: boolean;
  /**
   * Controlled selected state for standalone items.
   * Enables ItemIndicator support without a Group.
   * Ignored when inside a Group (selection is managed by Group).
   */
  isSelected?: boolean;
  /**
   * Callback fired when the standalone item's selected state changes.
   * Ignored when inside a Group (selection is managed by Group).
   * @param selected - The new selected state
   */
  onSelectedChange?: (selected: boolean) => void;
  /**
   * Visual variant of the menu item.
   * @default 'default'
   */
  variant?: ItemVariant;
};

// --------------------------------------------------
// Label
// --------------------------------------------------

/**
 * Props for the Menu Label component.
 * Renders a non-interactive text label within the menu (e.g. section heading).
 *
 */
type LabelProps = PlainTextProps;

// --------------------------------------------------
// Item sub-components
// --------------------------------------------------

/**
 * Props for the Menu ItemTitle component.
 * Renders the primary label text of a menu item.
 *
 */
type ItemTitleProps = PlainTextProps;

/**
 * Props for the Menu ItemDescription component.
 * Renders secondary description text of a menu item.
 *
 */
type ItemDescriptionProps = PlainTextProps;

/**
 * Props for the Menu ItemIndicator component.
 * Renders a visual selection indicator (e.g. checkmark) within a menu item.
 * Only visible when the parent item is selected unless `forceMount` is set.
 *
 * @extends ForceMountable Supports forced mounting behavior
 */
type ItemIndicatorProps = PlainViewProps & ForceMountable;

// --------------------------------------------------
// Ref types
// --------------------------------------------------

/** Ref type for the Menu Group component */
type GroupRef = ViewRef;

/** Ref type for the Menu Label component */
type LabelRef = TextRef;

/** Ref type for the Menu Item component */
type ItemRef = PressableRef;

/** Ref type for the Menu ItemTitle component */
type ItemTitleRef = TextRef;

/** Ref type for the Menu ItemDescription component */
type ItemDescriptionRef = TextRef;

/** Ref type for the Menu ItemIndicator component */
type ItemIndicatorRef = ViewRef;

export type {
  GroupContextValue,
  GroupProps,
  GroupRef,
  GroupSelectionMode,
  IItemContext,
  ItemDescriptionProps,
  ItemDescriptionRef,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemProps,
  ItemRef,
  ItemTitleProps,
  ItemTitleRef,
  ItemVariant,
  LabelProps,
  LabelRef,
  MenuKey,
};
