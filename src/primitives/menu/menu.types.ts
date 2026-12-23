import type { Ref } from 'react';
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
// Group
// --------------------------------------------------

/** Selection mode of a menu group */
type GroupSelectionMode = 'none' | 'single' | 'multiple';

/** Selected item(s): a string (or none) in single mode, an array in multiple mode */
type MenuGroupValue = string | string[] | undefined;

/**
 * Options of `subscribe` on the Menu.Group ref
 */
type MenuGroupSubscribeOptions = {
  /**
   * Called when the selected item(s) change, with the new and the previous
   * value. Not called at subscribe time. In controlled mode it follows the
   * accepted `value` prop, not the requests sent through `onValueChange`.
   */
  callback: (value: MenuGroupValue, previousValue: MenuGroupValue) => void;
  /** Unsubscribes when this signal aborts */
  signal?: AbortSignal;
};

/**
 * Methods on the Menu.Group ref, on top of the native view
 */
type GroupMethods = {
  /** The currently selected item(s), read without re-rendering */
  getValue: () => MenuGroupValue;
  /**
   * Listens to selection changes without re-rendering.
   * @returns The unsubscribe function
   */
  subscribe: (options: MenuGroupSubscribeOptions) => () => void;
};

type MenuGroupConfig = {
  selectionMode: GroupSelectionMode;
  isDisabled: boolean;
  shouldCloseOnSelect: boolean;
};

type GroupContextValue = MenuGroupConfig & {
  value: MenuGroupValue;
  disabledValues: readonly string[];
  disallowEmptySelection: boolean;
  onValueChange: (value: MenuGroupValue) => void;
};

/**
 * Props without selection (`selectionMode="none"`, the default)
 */
type NoneGroupProps = {
  /** No selection: items are not selectable */
  selectionMode?: 'none';
  defaultValue?: undefined;
  value?: undefined;
  onValueChange?: undefined;
};

/**
 * Props for single selection
 */
type SingleGroupProps = {
  /** One item at a time */
  selectionMode: 'single';
  /** Selected item in uncontrolled mode */
  defaultValue?: string;
  /** Selected item (controlled) */
  value?: string;
  /** Called when the selected item changes */
  onValueChange?: (value: string | undefined) => void;
};

/**
 * Props for multiple selection
 */
type MultipleGroupProps = {
  /** Any number of items */
  selectionMode: 'multiple';
  /** Selected items in uncontrolled mode */
  defaultValue?: string[];
  /** Selected items (controlled) */
  value?: string[];
  /** Called when the selected items change */
  onValueChange?: (value: string[]) => void;
};

type GroupProps = (NoneGroupProps | SingleGroupProps | MultipleGroupProps) &
  Omit<RenderableViewProps, 'ref'> & {
    ref?: Ref<GroupRef>;
    /** Disable individual items by value. */
    disabledValues?: readonly string[];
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
  /** Item identifier (undefined for standalone items without a value) */
  value: string | undefined;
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
type ItemProps = Omit<
  RenderablePressableProps,
  'disabled' | 'id' | 'ref' | 'children'
> & {
  ref?: Ref<ItemRef>;
  children?: React.ReactNode;
  /**
   * Unique identifier for this item. Required when inside a Menu Group.
   */
  value?: string;
  /** Whether this item is disabled */
  isDisabled?: boolean;
  /**
   * Whether pressing this item should close the menu.
   * Overrides the group setting. Multiple selection defaults to staying open.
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
type GroupRef = ViewRef & GroupMethods;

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
  GroupMethods,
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
  MenuGroupConfig,
  MenuGroupSubscribeOptions,
  MenuGroupValue,
};
