import { Pressable, View, type GestureResponderEvent } from 'react-native';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
  useStore,
} from './accordion.hooks';
import type {
  ContentProps,
  HeaderProps,
  IndicatorProps,
  ItemContextValue,
  ItemProps,
  RootProps,
  TriggerProps,
} from './accordion.types';

const Root = (props: RootProps) => {
  const { store, viewRef, viewProps } = useRoot(props);

  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </StoreContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Accordion.Root';

// --------------------------------------------------

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  state: ItemContextValue;
};

const ItemView = ({ state, ref, ...viewProps }: ItemViewProps) => {
  const Component = viewProps.render ? Render.View : View;

  return (
    <ItemContext.Provider value={state}>
      <Component ref={ref} {...viewProps} />
    </ItemContext.Provider>
  );
};

ItemView.displayName = 'HeroUINative.Primitive.Accordion.ItemView';

const Item = ({ value, isDisabled, ref, ...viewProps }: ItemProps) => {
  const state = useItemState(value, isDisabled);
  return <ItemView ref={ref} state={state} {...viewProps} />;
};

Item.displayName = 'HeroUINative.Primitive.Accordion.Item';

// --------------------------------------------------

const Header = ({ ref, ...props }: HeaderProps) => {
  const { isDisabled: itemDisabled, isExpanded, config } = useItemContext();

  const Component = props.render ? Render.View : View;
  return (
    <Component
      ref={ref}
      role="heading"
      aria-expanded={isExpanded}
      aria-disabled={Boolean(config.isDisabled || itemDisabled)}
      {...props}
    />
  );
};

Header.displayName = 'HeroUINative.Primitive.Accordion.Header';

// --------------------------------------------------

const Trigger = ({
  onPress: onPressProp,
  isDisabled: disabledProp,
  ref,
  ...props
}: TriggerProps) => {
  const { toggle } = useStore();

  const {
    nativeID,
    isDisabled: itemDisabled,
    value,
    isExpanded,
    config,
  } = useItemContext();

  const isTriggerDisabled = disabledProp || config.isDisabled || itemDisabled;

  function onPress(event: GestureResponderEvent) {
    if (isTriggerDisabled) return;

    toggle(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <Component
      ref={ref}
      nativeID={nativeID}
      aria-disabled={isTriggerDisabled}
      role="button"
      onPress={onPress}
      accessibilityState={{
        expanded: isExpanded,
        disabled: isTriggerDisabled,
      }}
      disabled={isTriggerDisabled}
      {...props}
    />
  );
};

Trigger.displayName = 'HeroUINative.Primitive.Accordion.Trigger';

// --------------------------------------------------

const Indicator = ({ ref, ...props }: IndicatorProps) => {
  return <View ref={ref} role="presentation" aria-hidden={true} {...props} />;
};

Indicator.displayName = 'HeroUINative.Primitive.Accordion.Indicator';

// --------------------------------------------------

const Content = ({ ref, ...props }: ContentProps) => {
  const { nativeID, isExpanded } = useItemContext();

  if (!isExpanded) {
    return null;
  }

  const Component = props.render ? Render.View : View;

  return (
    <Component ref={ref} aria-labelledby={nativeID} role="region" {...props} />
  );
};

Content.displayName = 'HeroUINative.Primitive.Accordion.Content';

export { Content, Header, Indicator, Item, ItemView, Root, Trigger };
