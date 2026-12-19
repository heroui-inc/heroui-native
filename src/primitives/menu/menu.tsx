import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { usePopupStore } from '../popup';
import * as Render from '../render';
import type {
  GroupContextValue,
  GroupProps,
  GroupRef,
  IItemContext,
  ItemDescriptionProps,
  ItemDescriptionRef,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemProps,
  ItemRef,
  ItemTitleProps,
  ItemTitleRef,
  LabelProps,
  LabelRef,
  MenuKey,
} from './menu.types';

// --------------------------------------------------
// Group Context
// --------------------------------------------------

const GroupContext = createContext<GroupContextValue | null>(null);

/**
 * Hook to access Menu Group context.
 * Provides selection state, disabled state, and selection mode.
 *
 * @throws Error if used outside a Menu Group component
 */
function useGroupContext() {
  const context = useContext(GroupContext);

  if (!context) {
    throw new Error(
      'Menu.Group compound components cannot be rendered outside Menu.Group'
    );
  }

  return context;
}

/**
 * Reads the Group context without throwing if absent.
 * Returns `null` when Item is used outside a Group (standalone mode).
 */
function useOptionalGroupContext() {
  return useContext(GroupContext);
}

// --------------------------------------------------
// Item Context
// --------------------------------------------------

const ItemContext = createContext<IItemContext | null>(null);

/**
 * An item's effective state: inside a `Menu.Group`, the group's `isDisabled`,
 * `disabledKeys` and `selectedKeys` decide it; alone, the item's own props.
 * The styled item reads the same state for its data attributes.
 */
function useItemState({
  id,
  isDisabled = false,
  isSelected,
}: {
  id?: MenuKey;
  isDisabled?: boolean;
  isSelected?: boolean;
}) {
  const groupContext = useOptionalGroupContext();

  if (groupContext === null) {
    return { isDisabled, isSelected: isSelected ?? false };
  }

  if (id === undefined) {
    throw new Error(
      'Menu.Item requires an `id` prop when used inside Menu.Group'
    );
  }

  return {
    isDisabled:
      groupContext.isDisabled ||
      isDisabled ||
      groupContext.disabledKeys.has(id),
    isSelected: groupContext.selectedKeys.has(id),
  };
}

/**
 * Hook to access Menu Item context.
 * Provides the item's id, selected state, and disabled state.
 *
 * @throws Error if used outside a Menu Item component
 */
function useItemContext() {
  const context = useContext(ItemContext);

  if (!context) {
    throw new Error(
      'Menu.Item compound components cannot be rendered outside Menu.Item'
    );
  }

  return context;
}

// --------------------------------------------------
// Group
// --------------------------------------------------

const Group = forwardRef<GroupRef, GroupProps>(
  (
    {
      selectionMode = 'none',
      selectedKeys: selectedKeysProp,
      defaultSelectedKeys,
      onSelectionChange: onSelectionChangeProp,
      disabledKeys: disabledKeysProp,
      isDisabled = false,
      shouldCloseOnSelect,
      disallowEmptySelection = false,
      ...viewProps
    },
    ref
  ) => {
    const isControlled = selectedKeysProp !== undefined;

    const [internalSelectedKeys, setInternalSelectedKeys] = useState<
      Set<MenuKey>
    >(() => new Set(defaultSelectedKeys ?? []));

    const selectedKeys = useMemo(
      () =>
        isControlled ? new Set(selectedKeysProp ?? []) : internalSelectedKeys,
      [isControlled, selectedKeysProp, internalSelectedKeys]
    );

    const disabledKeys = useMemo(
      () => new Set(disabledKeysProp ?? []),
      [disabledKeysProp]
    );

    const onSelectionChange = useCallback(
      (keys: Set<MenuKey>) => {
        if (!isControlled) {
          setInternalSelectedKeys(keys);
        }
        onSelectionChangeProp?.(keys);
      },
      [isControlled, onSelectionChangeProp]
    );

    const contextValue = useMemo<GroupContextValue>(
      () => ({
        selectionMode,
        selectedKeys,
        onSelectionChange,
        disabledKeys,
        isDisabled,
        shouldCloseOnSelect,
        disallowEmptySelection,
      }),
      [
        selectionMode,
        selectedKeys,
        onSelectionChange,
        disabledKeys,
        isDisabled,
        shouldCloseOnSelect,
        disallowEmptySelection,
      ]
    );

    const Component = viewProps.render ? Render.View : View;

    return (
      <GroupContext.Provider value={contextValue}>
        <Component ref={ref} role="group" {...viewProps} />
      </GroupContext.Provider>
    );
  }
);

// --------------------------------------------------
// Item
// --------------------------------------------------

const Item = forwardRef<ItemRef, ItemProps>(
  (
    {
      id: itemId,
      isDisabled: isDisabledProp = false,
      shouldCloseOnSelect: shouldCloseOnSelectProp,
      isSelected: isSelectedProp,
      onSelectedChange,
      onPress: onPressProp,
      variant = 'default',
      ...props
    },
    ref
  ) => {
    const store = usePopupStore();

    const groupContext = useOptionalGroupContext();
    const isInsideGroup = groupContext !== null;

    const { isDisabled: effectiveDisabled, isSelected } = useItemState({
      id: itemId,
      isDisabled: isDisabledProp,
      isSelected: isSelectedProp,
    });

    // -- Resolve shouldCloseOnSelect --
    // Priority: item prop > group prop > selectionMode default
    const defaultCloseOnSelect = isInsideGroup
      ? groupContext.selectionMode !== 'multiple'
      : true;

    const effectiveCloseOnSelect = isInsideGroup
      ? (shouldCloseOnSelectProp ??
        groupContext.shouldCloseOnSelect ??
        defaultCloseOnSelect)
      : (shouldCloseOnSelectProp ?? true);

    // -- Resolve ARIA role --
    // RN's Role type only supports "menuitem"; selection semantics are
    // conveyed via aria-checked and accessibilityState.checked instead.
    const role = 'menuitem' as const;

    // Selecting an item closes the whole menu, from any sub-menu card
    const closeMenu = useCallback(() => {
      store.root.close();
    }, [store]);

    const onPress = useCallback(
      (ev: GestureResponderEvent) => {
        if (effectiveDisabled) return;

        if (isInsideGroup && itemId !== undefined) {
          const { selectionMode, selectedKeys, onSelectionChange } =
            groupContext;

          if (selectionMode === 'single') {
            if (isSelected && groupContext.disallowEmptySelection) return;

            const newKeys = isSelected
              ? new Set<MenuKey>()
              : new Set<MenuKey>([itemId]);
            onSelectionChange(newKeys);
          } else if (selectionMode === 'multiple') {
            const newKeys = new Set(selectedKeys);
            if (isSelected) {
              newKeys.delete(itemId);
            } else {
              newKeys.add(itemId);
            }
            onSelectionChange(newKeys);
          }
        } else {
          // Standalone: toggle via callback if provided
          onSelectedChange?.(!isSelected);
        }

        onPressProp?.(ev);

        if (effectiveCloseOnSelect) {
          closeMenu();
        }
      },
      [
        effectiveDisabled,
        isInsideGroup,
        itemId,
        groupContext,
        isSelected,
        onSelectedChange,
        onPressProp,
        effectiveCloseOnSelect,
        closeMenu,
      ]
    );

    const itemContextValue = useMemo<IItemContext>(
      () => ({
        id: itemId,
        isSelected,
        isDisabled: effectiveDisabled,
        variant,
      }),
      [itemId, isSelected, effectiveDisabled, variant]
    );

    const isCheckable = isInsideGroup
      ? groupContext.selectionMode !== 'none'
      : isSelectedProp !== undefined || onSelectedChange !== undefined;

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <ItemContext.Provider value={itemContextValue}>
        <Component
          ref={ref}
          role={role}
          aria-checked={isCheckable ? isSelected : undefined}
          aria-disabled={effectiveDisabled}
          disabled={effectiveDisabled}
          accessibilityState={{
            disabled: effectiveDisabled,
            ...(isCheckable ? { checked: isSelected } : {}),
          }}
          onPress={onPress}
          {...props}
        />
      </ItemContext.Provider>
    );
  }
);

// --------------------------------------------------
// ItemTitle
// --------------------------------------------------

const ItemTitle = forwardRef<ItemTitleRef, ItemTitleProps>((props, ref) => {
  useItemContext();

  return <Text ref={ref} {...props} />;
});

// --------------------------------------------------
// ItemDescription
// --------------------------------------------------

const ItemDescription = forwardRef<ItemDescriptionRef, ItemDescriptionProps>(
  (props, ref) => {
    useItemContext();

    return <Text ref={ref} {...props} />;
  }
);

// --------------------------------------------------
// ItemIndicator
// --------------------------------------------------

const ItemIndicator = forwardRef<ItemIndicatorRef, ItemIndicatorProps>(
  ({ forceMount, ...props }, ref) => {
    const { isSelected } = useItemContext();

    if (!forceMount && !isSelected) {
      return null;
    }

    return (
      <View
        ref={ref}
        role="presentation"
        aria-hidden={!isSelected}
        {...props}
      />
    );
  }
);

// --------------------------------------------------
// Label
// --------------------------------------------------

const Label = forwardRef<LabelRef, LabelProps>((props, ref) => {
  return <View ref={ref} accessibilityRole="header" {...props} />;
});

// --------------------------------------------------

Group.displayName = 'HeroUINative.Menu.Group';
Item.displayName = 'HeroUINative.Menu.Item';
ItemTitle.displayName = 'HeroUINative.Menu.ItemTitle';
ItemDescription.displayName = 'HeroUINative.Menu.ItemDescription';
ItemIndicator.displayName = 'HeroUINative.Menu.ItemIndicator';
Label.displayName = 'HeroUINative.Menu.Label';

export {
  Group,
  Item,
  ItemDescription,
  ItemIndicator,
  ItemTitle,
  Label,
  useGroupContext,
  useItemContext,
  useItemState,
};
