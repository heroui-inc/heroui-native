import React, { createContext, forwardRef, useContext, useMemo } from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useControllableState } from '../../helpers/internal/hooks';
import {
  PopupProvider,
  usePopupRoot,
  usePopupRootRef,
  usePopupStore,
} from '../popup';
import * as Render from '../render';
import type {
  GroupLabelProps,
  GroupLabelRef,
  GroupProps,
  GroupRef,
  IRootContext,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  RootProps,
  RootRef,
  SelectionMode,
  SelectValue,
  TriggerIndicatorProps,
  TriggerIndicatorRef,
  ValueProps,
  ValueRef,
} from './select.types';
import { formatSelectedLabels, isItemSelected } from './select.utils';

/** The select's value, next to the popup store that holds its open state */
const RootContext = createContext<IRootContext | null>(null);

const useRootContext = () => {
  const context = useContext(RootContext);
  if (!context) {
    throw new Error(
      'Select compound components cannot be rendered outside the Select component'
    );
  }
  return context;
};

function Root<M extends SelectionMode = 'single'>({
  ref,
  value: valueProp,
  defaultValue,
  onValueChange: onValueChangeProp,
  isOpen,
  isDefaultOpen,
  onOpenChange,
  isDisabled,
  isDismissable,
  selectionMode = 'single' as M,
  presentation = 'popover',
  ...viewProps
}: RootProps<M> & { ref?: React.Ref<RootRef> }) {
  // Widen to SelectValue internally so the context can serve both modes.
  const [value, onValueChange] = useControllableState<SelectValue>({
    prop: valueProp as SelectValue,
    defaultProp: defaultValue as SelectValue,
    onChange: onValueChangeProp as ((value: SelectValue) => void) | undefined,
  });

  const store = usePopupRoot({
    isOpen,
    isDefaultOpen,
    onOpenChange,
    isDisabled,
    isDismissable,
    presentation,
  });

  const contextValue = useMemo<IRootContext>(
    () => ({ value, onValueChange, selectionMode }),
    [value, onValueChange, selectionMode]
  );

  const nodeRef = usePopupRootRef(ref, store);

  const Component = viewProps.render ? Render.View : View;
  return (
    <PopupProvider value={store}>
      <RootContext.Provider value={contextValue}>
        <Component ref={nodeRef} {...viewProps} />
      </RootContext.Provider>
    </PopupProvider>
  );
}

// --------------------------------------------------

const Value = React.forwardRef<ValueRef, ValueProps>(
  ({ placeholder, ...props }, ref) => {
    const { value, selectionMode } = useRootContext();

    /** Resolves the display text based on selection mode and current value */
    const displayText = useMemo(() => {
      if (selectionMode === 'multiple') {
        const values = Array.isArray(value) ? value : value ? [value] : [];
        const labels = values
          .map((v) => v?.label)
          .filter((label): label is string => typeof label === 'string');

        return formatSelectedLabels(labels) ?? placeholder;
      }

      // Single mode — preserve backward-compatible behavior
      if (Array.isArray(value)) {
        return value[0]?.label ?? placeholder;
      }

      return value?.label ?? placeholder;
    }, [value, selectionMode, placeholder]);

    return (
      <Text ref={ref} {...props}>
        {displayText}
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

const ItemContext = createContext<{
  itemValue: string;
  label: string;
} | null>(null);

function useItemContext() {
  const context = useContext(ItemContext);
  if (!context) {
    throw new Error(
      'Item compound components cannot be rendered outside of an Item component'
    );
  }
  return context;
}

// --------------------------------------------------

const Item = React.forwardRef<ItemRef, ItemProps>(
  (
    {
      value: itemValue,
      label,
      onPress: onPressProp,
      disabled = false,
      closeOnPress: closeOnPressProp,
      ...props
    },
    ref
  ) => {
    const store = usePopupStore();
    const { value, onValueChange, selectionMode } = useRootContext();

    /** Default closeOnPress to `true` for single mode, `false` for multiple mode */
    const closeOnPress = closeOnPressProp ?? selectionMode === 'single';
    const checked = isItemSelected(value, itemValue);

    function onPress(ev: GestureResponderEvent) {
      if (selectionMode === 'multiple') {
        // Toggle item in the selected values array
        const currentValues = Array.isArray(value)
          ? value
          : value
            ? [value]
            : [];

        const nextValues = checked
          ? currentValues.filter((v) => v?.value !== itemValue)
          : [...currentValues, { value: itemValue, label }];

        onValueChange(nextValues);
      } else {
        onValueChange({ value: itemValue, label });
      }

      if (closeOnPress) {
        store.close();
      }

      onPressProp?.(ev);
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <ItemContext.Provider value={{ itemValue, label }}>
        <Component
          ref={ref}
          role="option"
          onPress={onPress}
          disabled={disabled}
          aria-checked={checked}
          aria-valuetext={label}
          aria-disabled={!!disabled}
          accessibilityState={{
            disabled: !!disabled,
            checked,
          }}
          {...props}
        />
      </ItemContext.Provider>
    );
  }
);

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
  ({ forceMount, ...props }, ref) => {
    const { itemValue } = useItemContext();
    const { value } = useRootContext();

    if (!forceMount) {
      if (!isItemSelected(value, itemValue)) {
        return null;
      }
    }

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
  Root,
  TriggerIndicator,
  useItemContext,
  useRootContext,
  Value,
};
