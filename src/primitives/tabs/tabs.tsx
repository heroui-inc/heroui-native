import { Activity } from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import * as Render from '../render';
import {
  StoreContext,
  TriggerContext,
  useContentMode,
  useRoot,
  useStore,
  useTriggerContext,
  useTriggerState,
} from './tabs.hooks';
import type {
  ContentProps,
  IndicatorProps,
  LabelProps,
  ListProps,
  RootProps,
  TriggerContextValue,
  TriggerProps,
} from './tabs.types';
import { getTabNativeID } from './tabs.utils';

const Root = (props: RootProps) => {
  const { store, viewRef, viewProps } = useRoot(props);

  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </StoreContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Tabs.Root';

// --------------------------------------------------

const List = (props: ListProps) => {
  const Component = props.render ? Render.View : View;
  return <Component role="tablist" {...props} />;
};

List.displayName = 'HeroUINative.Primitive.Tabs.List';

// --------------------------------------------------

const Indicator = (props: IndicatorProps) => {
  return <View role="presentation" aria-hidden={true} {...props} />;
};

Indicator.displayName = 'HeroUINative.Primitive.Tabs.Indicator';

// --------------------------------------------------

type TriggerViewProps = Omit<TriggerProps, 'value' | 'disabled'> & {
  state: TriggerContextValue;
};

const TriggerView = ({
  state,
  onPress: onPressProp,
  ...props
}: TriggerViewProps) => {
  const { setValue } = useStore();
  const { value, nativeID, isSelected, isDisabled } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;
    setValue(value);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <TriggerContext.Provider value={state}>
      <Component
        nativeID={nativeID}
        aria-disabled={isDisabled}
        aria-selected={isSelected}
        role="tab"
        onPress={onPress}
        accessibilityState={{
          selected: isSelected,
          disabled: isDisabled,
        }}
        disabled={isDisabled}
        {...props}
      />
    </TriggerContext.Provider>
  );
};

TriggerView.displayName = 'HeroUINative.Primitive.Tabs.TriggerView';

const Trigger = ({ value, disabled, ...props }: TriggerProps) => {
  const state = useTriggerState(value, disabled ?? undefined);
  return <TriggerView state={state} {...props} />;
};

Trigger.displayName = 'HeroUINative.Primitive.Tabs.Trigger';

// --------------------------------------------------

const Label = (props: LabelProps) => {
  const { nativeID } = useTriggerContext();
  return (
    <Text
      nativeID={`${nativeID}-label`}
      aria-labelledby={nativeID}
      {...props}
    />
  );
};

Label.displayName = 'HeroUINative.Primitive.Tabs.Label';

// --------------------------------------------------

function renderPanel(
  labelledBy: string,
  selected: boolean,
  props: Omit<ContentProps, 'value' | 'disableActivity'>
) {
  const Component = props.render ? Render.View : View;
  return (
    <Component
      aria-labelledby={labelledBy}
      role="tabpanel"
      {...props}
      data-selected={selected}
    />
  );
}

const PageContent = ({
  value,
  isSelected,
  disableActivity: _disableActivity,
  ...props
}: ContentProps & { isSelected: boolean }) => {
  const store = useStore();
  return renderPanel(getTabNativeID(store.nativeID, value), isSelected, {
    ...props,
    // Keep Fabric from reparenting every child when accessibility changes.
    'collapsable': false,
    'aria-hidden': !isSelected,
    'importantForAccessibility': isSelected ? 'auto' : 'no-hide-descendants',
  });
};

const Content = ({
  value: tabValue,
  disableActivity = false,
  ...props
}: ContentProps) => {
  const store = useStore();

  const mode = useContentMode(store, tabValue, disableActivity);

  if (!mode) return null;

  const panel = renderPanel(
    getTabNativeID(store.nativeID, tabValue),
    mode === 'visible',
    props
  );

  if (disableActivity) {
    return panel;
  }

  return <Activity mode={mode}>{panel}</Activity>;
};

Content.displayName = 'HeroUINative.Primitive.Tabs.Content';

export {
  Content,
  Indicator,
  Label,
  List,
  PageContent,
  Root,
  Trigger,
  TriggerView,
};
