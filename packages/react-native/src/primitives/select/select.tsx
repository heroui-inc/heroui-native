import React, { forwardRef } from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { PopupProvider } from '../popup';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
  useStore,
  useValueLabel,
} from './select.hooks';
import type {
  GroupLabelProps,
  GroupLabelRef,
  GroupProps,
  GroupRef,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  RootProps,
  SelectionMode,
  TriggerIndicatorProps,
  TriggerIndicatorRef,
  ValueProps,
  ValueRef,
} from './select.types';

/**
 * The select's value store, next to the popup store that holds its open
 * state.
 */
function Root<M extends SelectionMode = 'single'>(props: RootProps<M>) {
  const { store, popup, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <PopupProvider value={popup}>
      <StoreContext.Provider value={store}>
        <Component ref={viewRef} {...viewProps} />
      </StoreContext.Provider>
    </PopupProvider>
  );
}

// --------------------------------------------------

const Value = React.forwardRef<ValueRef, ValueProps>(
  ({ placeholder, ...props }, ref) => {
    const label = useValueLabel();
    return (
      <Text ref={ref} {...props}>
        {label ?? placeholder}
      </Text>
    );
  }
);

// --------------------------------------------------

const TriggerIndicator = forwardRef<TriggerIndicatorRef, TriggerIndicatorProps>(
  (props, ref) => {
    return <View ref={ref} role="presentation" aria-hidden={true} {...props} />;
  }
);

// --------------------------------------------------

type ItemViewProps = Omit<ItemProps, 'value' | 'label' | 'disabled'> & {
  state: ReturnType<typeof useItemState>;
  ref?: React.Ref<ItemRef>;
};

function ItemView({
  state,
  onPress: onPressProp,
  closeOnPress,
  ...props
}: ItemViewProps) {
  const { select } = useStore();
  const { itemValue, label, isDisabled, isSelected } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    select({ value: itemValue, label }, closeOnPress);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <ItemContext.Provider value={state}>
      <Component
        role="option"
        onPress={onPress}
        disabled={isDisabled}
        aria-checked={isSelected}
        aria-valuetext={label}
        aria-disabled={isDisabled}
        accessibilityState={{ disabled: isDisabled, checked: isSelected }}
        {...props}
      />
    </ItemContext.Provider>
  );
}

function Item({
  value,
  label,
  disabled,
  ...props
}: ItemProps & { ref?: React.Ref<ItemRef> }) {
  const state = useItemState({ value, label, disabled });
  return <ItemView state={state} {...props} />;
}

// --------------------------------------------------

const ItemLabel = React.forwardRef<ItemLabelRef, ItemLabelProps>(
  (props, ref) => {
    const { label } = useItemContext();

    return (
      <Text ref={ref} {...props}>
        {label}
      </Text>
    );
  }
);

// --------------------------------------------------

const ItemIndicator = React.forwardRef<ItemIndicatorRef, ItemIndicatorProps>(
  (props, ref) => {
    const { isSelected } = useItemContext();

    if (!isSelected) return null;

    return <View ref={ref} role="presentation" {...props} />;
  }
);

// --------------------------------------------------

const Group = React.forwardRef<GroupRef, GroupProps>((props, ref) => {
  const Component = props.render ? Render.View : View;

  return <Component ref={ref} role="group" {...props} />;
});

// --------------------------------------------------

const GroupLabel = React.forwardRef<GroupLabelRef, GroupLabelProps>(
  (props, ref) => {
    return <Text ref={ref} {...props} />;
  }
);

// --------------------------------------------------

Root.displayName = 'HeroUINative.Primitive.Select.Root';
TriggerIndicator.displayName = 'HeroUINative.Primitive.Select.TriggerIndicator';
Value.displayName = 'HeroUINative.Primitive.Select.Value';
Item.displayName = 'HeroUINative.Primitive.Select.Item';
ItemLabel.displayName = 'HeroUINative.Primitive.Select.ItemLabel';
ItemIndicator.displayName = 'HeroUINative.Primitive.Select.ItemIndicator';
Group.displayName = 'HeroUINative.Primitive.Select.Group';
GroupLabel.displayName = 'HeroUINative.Primitive.Select.GroupLabel';

export {
  Group,
  GroupLabel,
  Item,
  ItemIndicator,
  ItemLabel,
  ItemView,
  Root,
  TriggerIndicator,
  Value,
};
