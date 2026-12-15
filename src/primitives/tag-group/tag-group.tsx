import {
  Pressable,
  Text,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
} from 'react-native';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
  useStore,
} from './tag-group.hooks';
import type {
  ItemContextValue,
  ItemLabelProps,
  ItemProps,
  ListProps,
  RemoveButtonProps,
  RootProps,
} from './tag-group.types';

const Root = (props: RootProps) => {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </StoreContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.TagGroup.Root';

const List = (props: ListProps) => {
  const Component = props.render ? Render.View : View;
  return <Component role="list" {...props} />;
};

List.displayName = 'HeroUINative.Primitive.TagGroup.List';

const REMOVE_ACTION = { name: 'remove', label: 'Remove' } as const;

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  /** From `useItemState`, called by the component that renders this view */
  state: ItemContextValue;
};

/**
 * Provider + pressable of a tag whose state was read by the caller. Lets the
 * styled Item read the state once (it needs `isSelected` for its classes and
 * render props) and share that one subscription with the parts.
 */
const ItemView = ({
  state,
  onPress: onPressProp,
  accessibilityActions: accessibilityActionsProp,
  onAccessibilityAction: onAccessibilityActionProp,
  ref,
  ...props
}: ItemViewProps) => {
  const { toggle, remove } = useStore();
  const { value, nativeID, isSelected, isDisabled, config } = state;
  const { selectionMode, allowsRemoving } = config;
  const isSelectable = selectionMode !== 'none';

  // VoiceOver merges a tag's children into one element, so its remove
  // button cannot be focused on its own: removal is also offered as an
  // accessibility action on the tag (actions rotor / TalkBack actions).
  const canRemove = allowsRemoving && !isDisabled;
  const accessibilityActions = canRemove
    ? [...(accessibilityActionsProp ?? []), REMOVE_ACTION]
    : accessibilityActionsProp;

  function onAccessibilityAction(event: AccessibilityActionEvent) {
    if (canRemove && event.nativeEvent.actionName === REMOVE_ACTION.name) {
      remove(value);
    }
    onAccessibilityActionProp?.(event);
  }

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    toggle(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <ItemContext.Provider value={state}>
      <Component
        ref={ref}
        nativeID={nativeID}
        role="listitem"
        aria-selected={isSelectable ? isSelected : undefined}
        aria-disabled={isDisabled}
        disabled={isDisabled}
        accessibilityState={{
          selected: isSelectable ? isSelected : undefined,
          disabled: isDisabled,
        }}
        accessibilityActions={accessibilityActions}
        onAccessibilityAction={onAccessibilityAction}
        onPress={onPress}
        {...props}
      />
    </ItemContext.Provider>
  );
};

ItemView.displayName = 'HeroUINative.Primitive.TagGroup.ItemView';

const Item = ({ value, isDisabled, ref, ...props }: ItemProps) => {
  const state = useItemState(value, isDisabled);
  return <ItemView ref={ref} state={state} {...props} />;
};

Item.displayName = 'HeroUINative.Primitive.TagGroup.Item';

const ItemLabel = (props: ItemLabelProps) => {
  const Component = props.render ? Render.Text : Text;

  return <Component {...props} />;
};

ItemLabel.displayName = 'HeroUINative.Primitive.TagGroup.ItemLabel';

// --------------------------------------------------

const RemoveButton = ({
  onPress: onPressProp,
  ...props
}: RemoveButtonProps) => {
  const { remove } = useStore();
  const { value, isDisabled } = useItemContext();

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    remove(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <Component
      role="button"
      aria-label="Remove"
      aria-disabled={isDisabled}
      disabled={isDisabled}
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      {...props}
    />
  );
};

RemoveButton.displayName = 'HeroUINative.Primitive.TagGroup.RemoveButton';

export { Item, ItemLabel, ItemView, List, RemoveButton, Root };
