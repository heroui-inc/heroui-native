import { Pressable, View, type GestureResponderEvent } from 'react-native';
import * as Slot from '../slot';
import {
  AccordionContext,
  AccordionItemContext,
  useItemContext,
  useItemState,
  useRoot,
  useRootStore,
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
import { getNextValue } from './accordion.utils';

const Root = (props: RootProps) => {
  const { store, viewRef, asChild, viewProps } = useRoot(props);

  const Component = asChild ? Slot.View : View;

  return (
    <AccordionContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </AccordionContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Accordion.Root';

// --------------------------------------------------

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  state: ItemContextValue;
};

const ItemView = ({ asChild, state, ref, ...viewProps }: ItemViewProps) => {
  const Component = asChild ? Slot.View : View;

  return (
    <AccordionItemContext.Provider value={state}>
      <Component ref={ref} {...viewProps} />
    </AccordionItemContext.Provider>
  );
};

ItemView.displayName = 'HeroUINative.Primitive.Accordion.ItemView';

const Item = ({ value, isDisabled, ref, ...viewProps }: ItemProps) => {
  const state = useItemState(value, isDisabled);
  return <ItemView ref={ref} state={state} {...viewProps} />;
};

Item.displayName = 'HeroUINative.Primitive.Accordion.Item';

// --------------------------------------------------

const Header = ({ asChild, ref, ...props }: HeaderProps) => {
  const { isDisabled: itemDisabled, isExpanded, config } = useItemContext();

  const Component = asChild ? Slot.View : View;
  return (
    <Component
      ref={ref}
      role="heading"
      aria-expanded={isExpanded}
      aria-disabled={config.isDisabled ?? itemDisabled}
      {...props}
    />
  );
};

Header.displayName = 'HeroUINative.Primitive.Accordion.Header';

// --------------------------------------------------

const Trigger = ({
  asChild,
  onPress: onPressProp,
  isDisabled: disabledProp,
  ref,
  ...props
}: TriggerProps) => {
  const { setValue, expanded } = useRootStore();

  const {
    nativeID,
    isDisabled: itemDisabled,
    value,
    isExpanded,
    config,
  } = useItemContext();

  const { isDisabled: rootDisabled, selectionMode, isCollapsible } = config;

  function onPress(event: GestureResponderEvent) {
    if (rootDisabled || itemDisabled) return;

    setValue((latest) => {
      const next = getNextValue(latest, value, selectionMode, isCollapsible);
      if (latest !== next && Array.isArray(latest) && Array.isArray(next)) {
        expanded.hintToggle(latest, next, value);
      }
      return next;
    });

    onPressProp?.(event);
  }

  const isTriggerDisabled = disabledProp || rootDisabled || itemDisabled;

  const Component = asChild ? Slot.Pressable : Pressable;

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

const Indicator = ({ asChild, ref, ...props }: IndicatorProps) => {
  const Component = asChild ? Slot.View : View;

  return (
    <Component ref={ref} role="presentation" aria-hidden={true} {...props} />
  );
};

Indicator.displayName = 'HeroUINative.Primitive.Accordion.Indicator';

// --------------------------------------------------

const Content = ({ asChild, ref, ...props }: ContentProps) => {
  const { nativeID, isExpanded } = useItemContext();

  if (!isExpanded) {
    return null;
  }

  const Component = asChild ? Slot.View : View;
  return (
    <Component ref={ref} aria-labelledby={nativeID} role="region" {...props} />
  );
};

Content.displayName = 'HeroUINative.Primitive.Accordion.Content';

export {
  useItemContext,
  useItemState,
  useRootContext,
  useRootStore,
} from './accordion.hooks';

export { Content, Header, Indicator, Item, ItemView, Root, Trigger };
