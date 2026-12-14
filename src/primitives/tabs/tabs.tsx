import {
  Activity,
  createContext,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import {
  batch,
  keyedMembership,
  signal,
  type Source,
} from '../../helpers/internal/store-core';
import { usePropStore, useTracked } from '../../helpers/internal/store-react';
import {
  subscribeValue,
  useControllableStore,
} from '../../helpers/internal/store-v2';
import type { ViewRef } from '../../helpers/internal/types';
import * as Slot from '../slot';
import type {
  ContentProps,
  IndicatorProps,
  LabelProps,
  ListProps,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TabsConfig,
  TabsValue,
  TriggerContextValue,
  TriggerProps,
} from './tabs.types';
import { getTabNativeID } from './tabs.utils';

/**
 * The one store of a Tabs, created once per Root and shared through a
 * context whose value never changes (no part re-renders because of the
 * context itself).
 *
 * - `value`: the accepted value (the store's own in uncontrolled mode, the
 *   prop in controlled mode).
 * - `selected`: "is this tab selected", one graph node per tab value; a
 *   change wakes only the previous and the next tab's trigger and panel.
 * - `config`: root settings (the styled layer's `extra`), replaced only
 *   when one of them changes.
 *
 * Each Trigger subscribes once to its `selected` entry and `config` and
 * hands the result to its parts through the trigger context.
 */
type TabsStore = {
  value: Source<TabsValue>;
  selected: ReturnType<typeof keyedMembership<TabsValue>>['members'];
  config: Source<TabsConfig>;
  /** Requests a value; the updater sees the latest request */
  setValue: (next: string | ((latest: TabsValue) => string)) => void;
  /** Id prefix linking triggers and panels for accessibility */
  nativeID: string;
};

const TabsContext = createContext<TabsStore | null>(null);

const Root = ({
  asChild,
  value: valueProp,
  defaultValue,
  onValueChange,
  extra,
  ref,
  ...viewProps
}: RootProps) => {
  const nativeID = useId();

  const { store: selection, setValue } = useControllableStore(
    {
      prop: valueProp,
      defaultProp: defaultValue,
      onChange: onValueChange,
    },
    keyedMembership<TabsValue>
  );

  const value = selection.source;
  const config = useMemo<TabsConfig>(() => ({ extra }), [extra]);
  const store = usePropStore(
    { config },
    (initial) => {
      const props = { config: signal(initial.config) };
      const root: TabsStore = {
        value,
        selected: selection.members,
        config: props.config,
        setValue,
        nativeID,
      };
      return { props, store: root };
    },
    batch
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: RootMethods = {
      getValue: () => value.peek(),
      subscribe: (options) => subscribeValue(value, options),
    };
    // Methods go onto the native view itself (not a copy of it), so its
    // prototype methods (`measure`, `focus`) and Reanimated keep working.
    const node = viewRef.current;
    return (node ? Object.assign(node, methods) : methods) as RootRef;
  }, [value]);

  const Component = asChild ? Slot.View : View;

  return (
    <TabsContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </TabsContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Tabs.Root';

/**
 * The Tabs store (internal: parts and tests). Reading it does not
 * subscribe: the context value never changes.
 */
function useRootStore(): TabsStore {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error(
      'Tabs compound components cannot be rendered outside the Tabs component'
    );
  }

  return context;
}

/**
 * The root state for app code (`useTabs`): re-renders on every tab change.
 * Parts never call it; triggers read the trigger context.
 */
function useRootContext(): RootContext {
  const store = useRootStore();
  const value = useTracked(() => store.value.get());

  return useMemo(
    () => ({
      value,
      onValueChange: store.setValue as RootContext['onValueChange'],
      nativeID: store.nativeID,
    }),
    [value, store]
  );
}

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

const TabsTriggerContext = createContext<TriggerContextValue | null>(null);

/**
 * The state of one trigger: its selected flag and the root settings, read
 * with ONE subscription. Re-renders when this tab is selected or
 * deselected, or when a root setting changes; never because another tab
 * changed.
 */
function useTriggerState(
  value: string,
  isDisabled?: boolean
): TriggerContextValue {
  const store = useRootStore();
  const disabled = !!isDisabled;

  const readTrigger = useCallback(
    () => ({
      value,
      nativeID: getTabNativeID(store.nativeID, value),
      isSelected: store.selected.get(value),
      isDisabled: disabled,
      config: store.config.get(),
    }),
    [value, store, disabled]
  );
  return useTracked(readTrigger);
}

type TriggerViewProps = Omit<TriggerProps, 'value' | 'disabled'> & {
  /** From `useTriggerState`, called by the component that renders this view */
  state: TriggerContextValue;
};

/**
 * Provider + pressable of a trigger whose state was read by the caller.
 * Lets the styled Trigger read the state once (it needs `isSelected` for
 * render props) and share that one subscription with its parts.
 */
const TriggerView = ({
  asChild,
  state,
  onPress: onPressProp,
  ...props
}: TriggerViewProps) => {
  // The store's context never changes: reading `setValue` from it costs no
  // subscription.
  const { setValue } = useRootStore();
  const { value, nativeID, isSelected, isDisabled } = state;

  function onPress(ev: GestureResponderEvent) {
    if (isDisabled) return;
    // Selecting the selected tab is a no-op: nothing is reported.
    setValue(value);
    onPressProp?.(ev);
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

function useTriggerContext(): TriggerContextValue {
  const context = useContext(TabsTriggerContext);

  if (!context) {
    throw new Error(
      'Tabs.Trigger compound components cannot be rendered outside the Tabs.Trigger component'
    );
  }

  return context;
}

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
  // Wakes only when this panel is selected or deselected.
  const isSelected = useTracked(() => store.selected.get(tabValue));

  // Panels mount lazily, on their first selection. Set during render (the
  // documented pattern for state derived from a previous render), so the
  // first selection mounts the panel in the same commit.
  const [hasBeenSelected, setHasBeenSelected] = useState(isSelected);
  if (isSelected && !hasBeenSelected) {
    setHasBeenSelected(true);
  }

  if (!isSelected && (disableActivity || !hasBeenSelected)) {
    return null;
  }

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

  // A deselected panel stays mounted but hidden (`display: none` on
  // native): its state survives, its effects are cleaned up while hidden
  // and its updates run at low priority.
  return <Activity mode={isSelected ? 'visible' : 'hidden'}>{panel}</Activity>;
};

Content.displayName = 'HeroUINative.Primitive.Tabs.Content';

export {
  Content,
  Indicator,
  Label,
  List,
  Root,
  Trigger,
  TriggerView,
  useRootContext,
  useRootStore,
  useTriggerContext,
  useTriggerState,
};
export type { TabsStore };
