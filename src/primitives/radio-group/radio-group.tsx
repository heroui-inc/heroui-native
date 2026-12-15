import { Pressable, View, type GestureResponderEvent } from 'react-native';
import * as Render from '../render';
import {
  StoreContext,
  useItemState,
  useRoot,
  useStore,
} from './radio-group.hooks';
import type { ItemProps, ItemState, RootProps } from './radio-group.types';

const Root = (props: RootProps) => {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} role="radiogroup" {...viewProps} />
    </StoreContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.RadioGroup.Root';

// --------------------------------------------------

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  state: ItemState;
};

const ItemView = ({ state, onPress: onPressProp, ...props }: ItemViewProps) => {
  const { setValue } = useStore();
  const { value, isDisabled, isSelected } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    setValue(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <Component
      role="radio"
      onPress={onPress}
      aria-checked={isSelected}
      disabled={isDisabled}
      accessibilityState={{ disabled: isDisabled, checked: isSelected }}
      {...props}
    />
  );
};

ItemView.displayName = 'HeroUINative.Primitive.RadioGroup.ItemView';

const Item = ({ value, isDisabled, ...props }: ItemProps) => {
  const state = useItemState(value, isDisabled);

  return <ItemView state={state} {...props} />;
};

Item.displayName = 'HeroUINative.Primitive.RadioGroup.Item';

export { Item, ItemView, Root };
