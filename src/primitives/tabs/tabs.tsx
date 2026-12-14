import { Activity } from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import * as Slot from '../slot';
import {
  TabsContext,
  TabsTriggerContext,
  useContentMode,
  useRoot,
  useRootStore,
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
  const { store, viewRef, asChild, viewProps } = useRoot(props);

  const Component = asChild ? Slot.View : View;

  return (
    <TabsContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </TabsContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Tabs.Root';

// --------------------------------------------------

const List = ({ asChild, ...props }: ListProps) => {
  const Component = asChild ? Slot.View : View;
  return <Component role="tablist" {...props} />;
};

List.displayName = 'HeroUINative.Primitive.Tabs.List';

// --------------------------------------------------

const Indicator = ({ asChild, ...props }: IndicatorProps) => {
  const Component = asChild ? Slot.View : View;
  return <Component role="presentation" aria-hidden={true} {...props} />;
};

Indicator.displayName = 'HeroUINative.Primitive.Tabs.Indicator';

// --------------------------------------------------

type TriggerViewProps = Omit<TriggerProps, 'value' | 'disabled'> & {
  state: TriggerContextValue;
};

const TriggerView = ({
  asChild,
  state,
  onPress: onPressProp,
  ...props
}: TriggerViewProps) => {
  const { setValue } = useRootStore();
  const { value, nativeID, isSelected, isDisabled } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;
    setValue(value);
    onPressProp?.(event);
  }

  const Component = asChild ? Slot.Pressable : Pressable;

  return (
    <TabsTriggerContext.Provider value={state}>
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
    </TabsTriggerContext.Provider>
  );
};

TriggerView.displayName = 'HeroUINative.Primitive.Tabs.TriggerView';

const Trigger = ({ value, disabled, ...props }: TriggerProps) => {
  const state = useTriggerState(value, disabled ?? undefined);
  return <TriggerView state={state} {...props} />;
};

Trigger.displayName = 'HeroUINative.Primitive.Tabs.Trigger';

// --------------------------------------------------

const Label = ({ asChild, ...props }: LabelProps) => {
  const { nativeID } = useTriggerContext();
  const Component = asChild ? Slot.Text : Text;
  return (
    <Component
      nativeID={`${nativeID}-label`}
      aria-labelledby={nativeID}
      {...props}
    />
  );
};

Label.displayName = 'HeroUINative.Primitive.Tabs.Label';

// --------------------------------------------------

const Content = ({
  asChild,
  value: tabValue,
  disableActivity = false,
  ...props
}: ContentProps) => {
  const store = useRootStore();

  const mode = useContentMode(store, tabValue, disableActivity);

  if (!mode) return null;

  const Component = asChild ? Slot.View : View;
  const panel = (
    <Component
      aria-labelledby={getTabNativeID(store.nativeID, tabValue)}
      role="tabpanel"
      {...props}
    />
  );

  if (disableActivity) {
    return panel;
  }

  return <Activity mode={mode}>{panel}</Activity>;
};

Content.displayName = 'HeroUINative.Primitive.Tabs.Content';

export {
  useRootContext,
  useRootStore,
  useTriggerContext,
  useTriggerState,
} from './tabs.hooks';
export type { TabsStore } from './tabs.hooks';
export { Content, Indicator, Label, List, Root, Trigger, TriggerView };
