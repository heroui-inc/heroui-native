import { Pressable, View, type GestureResponderEvent } from 'react-native';
import * as Render from '../render';
import {
  StoreContext,
  useItemState,
  useRoot,
  useStore,
} from './checkbox-group.hooks';
import type { ItemProps, ItemState, RootProps } from './checkbox-group.types';

const Root = (props: RootProps) => {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} role="group" {...viewProps} />
    </StoreContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.CheckboxGroup.Root';

// --------------------------------------------------

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  /** From `useItemState`, called by the component that renders this view */
  state: ItemState;
};

const ItemView = ({ state, onPress: onPressProp, ...props }: ItemViewProps) => {
  const { toggle } = useStore();
  const { value, isDisabled, isSelected } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    toggle(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <Component
      role="checkbox"
      onPress={onPress}
      aria-checked={isSelected}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      accessibilityState={{ disabled: isDisabled, checked: isSelected }}
      {...props}
    />
  );
};

ItemView.displayName = 'HeroUINative.Primitive.CheckboxGroup.ItemView';

const Item = ({ value, isDisabled, ...props }: ItemProps) => {
  const state = useItemState(value, isDisabled);

  return <ItemView state={state} {...props} />;
};

Item.displayName = 'HeroUINative.Primitive.CheckboxGroup.Item';

export { Item, ItemView, Root };
