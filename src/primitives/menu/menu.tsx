import { forwardRef } from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { usePopupStore } from '../popup';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
} from './menu.hooks';
import type {
  GroupProps,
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
} from './menu.types';

// --------------------------------------------------
// Group
// --------------------------------------------------

const Group = (props: GroupProps) => {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} role="group" {...viewProps} />
    </StoreContext.Provider>
  );
};

// --------------------------------------------------
// Item
// --------------------------------------------------

type ItemViewProps = Omit<
  ItemProps,
  'value' | 'isDisabled' | 'isSelected' | 'variant' | 'ref'
> & {
  ref?: React.ForwardedRef<ItemRef>;
  state: ReturnType<typeof useItemState>;
};

const ItemView = ({
  state,
  onPress: onPressProp,
  onSelectedChange,
  shouldCloseOnSelect = state.shouldCloseOnSelect,
  ...props
}: ItemViewProps) => {
  const popup = usePopupStore();
  const { item, toggle } = state;
  const { value, isDisabled, isSelected } = item;
  const isCheckable =
    state.isCheckable || (!toggle && onSelectedChange !== undefined);

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    if (toggle && value !== undefined) {
      if (!toggle(value)) return;
    } else {
      onSelectedChange?.(!isSelected);
    }

    onPressProp?.(event);

    if (shouldCloseOnSelect) {
      // Selecting an item closes the whole menu, from any sub-menu card
      popup.root.close();
    }
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <ItemContext.Provider value={item}>
      <Component
        role="menuitem"
        aria-checked={isCheckable ? isSelected : undefined}
        aria-disabled={isDisabled}
        disabled={isDisabled}
        accessibilityState={{
          disabled: isDisabled,
          ...(isCheckable ? { checked: isSelected } : {}),
        }}
        onPress={onPress}
        {...props}
      />
    </ItemContext.Provider>
  );
};

const Item = ({
  value,
  isDisabled,
  isSelected,
  variant,
  ...props
}: ItemProps) => {
  const state = useItemState({ value, isDisabled, isSelected, variant });

  return <ItemView state={state} {...props} />;
};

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
  return <Text ref={ref} accessibilityRole="header" {...props} />;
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
  ItemView,
  Label,
};
