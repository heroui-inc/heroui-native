import {
  createContext,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import {
  keyedMembership,
  signal,
  type Cell,
  type Source,
} from '../../helpers/internal/store-core';
import { useTracked } from '../../helpers/internal/store-react';
import {
  subscribeValue,
  useControllableStore,
} from '../../helpers/internal/store-v2';
import type { ViewRef } from '../../helpers/internal/types';
import * as Slot from '../slot';
import type {
  AccordionConfig,
  AccordionSubscribeOptions,
  AccordionValue,
  ContentProps,
  HeaderProps,
  IndicatorProps,
  ItemContextValue,
  ItemProps,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TriggerProps,
} from './accordion.types';
import { getNextValue, normalizeValue } from './accordion.utils';

type AccordionMembership = ReturnType<typeof keyedMembership<AccordionValue>>;

/**
 * The one store of an Accordion, created once per Root and shared through a
 * context whose value never changes (no part re-renders because of the
 * context itself).
 *
 * - `value`: the accepted value (the store's own in uncontrolled mode, the
 *   prop in controlled mode).
 * - `expanded`: "is this item expanded", one graph node per item value; a
 *   toggle wakes only the items that opened or closed.
 * - `config`: root settings (selection mode, disabled, collapsible, and the
 *   styled layer's `extra`), replaced only when one of them changes.
 *
 * Each Item subscribes once to its `expanded` entry and `config` and hands
 * the result to its parts through the item context.
 */
type AccordionStore = {
  value: Source<AccordionValue>;
  expanded: AccordionMembership['members'];
  config: Cell<AccordionConfig>;
  /** Requests a value; the updater sees the latest request */
  setValue: (
    next: AccordionValue | ((latest: AccordionValue) => AccordionValue)
  ) => void;
  /** Selection mode for reads outside render (ref methods) */
  getSelectionMode: () => 'single' | 'multiple';
};

const AccordionContext = createContext<AccordionStore | null>(null);

const Root = ({
  asChild,
  selectionMode = 'single',
  isDisabled,
  isCollapsible = true,
  value: valueProp,
  onValueChange: onValueChangeProps,
  defaultValue,
  extra,
  ref,
  ...viewProps
}: RootProps) => {
  const {
    store: { source: value, members: expanded },
    setValue,
  } = useControllableStore<AccordionValue, AccordionMembership>(
    {
      prop: valueProp,
      defaultProp: defaultValue,
      onChange: onValueChangeProps as (value: AccordionValue) => void,
    },
    keyedMembership<AccordionValue>
  );

  const config = useMemo<AccordionConfig>(
    () => ({ selectionMode, isDisabled, isCollapsible, extra }),
    [selectionMode, isDisabled, isCollapsible, extra]
  );

  // `value` and `setValue` keep their identity for the Root's lifetime, so
  // the store is assembled once.
  const store = useState<AccordionStore>(() => {
    const configSignal = signal(config);
    return {
      value,
      expanded,
      config: configSignal,
      setValue,
      getSelectionMode: () => configSignal.peek().selectionMode,
    };
  })[0];

  // A changed setting reaches the items before paint, in one round.
  useLayoutEffect(() => {
    store.config.set(config);
  }, [store, config]);

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: RootMethods = {
      getValue: () => normalizeValue(value.peek(), store.getSelectionMode()),
      subscribe: ({
        callback,
        signal: abortSignal,
      }: AccordionSubscribeOptions) =>
        subscribeValue(value, {
          signal: abortSignal,
          callback(next, previous) {
            const mode = store.getSelectionMode();
            callback(
              normalizeValue(next, mode),
              normalizeValue(previous, mode)
            );
          },
        }),
    };
    // Methods go onto the native view itself (not a copy of it), so its
    // prototype methods (`measure`, `focus`) and Reanimated keep working.
    const node = viewRef.current;
    return (node ? Object.assign(node, methods) : methods) as RootRef;
  }, [store, value]);

  const Component = asChild ? Slot.View : View;

  return (
    <AccordionContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </AccordionContext.Provider>
  );
};

Root.displayName = 'HeroUINative.Primitive.Accordion.Root';

/**
 * The Accordion's store (internal: parts and tests). Reading it does not
 * subscribe: the context value never changes.
 */
function useRootStore(): AccordionStore {
  const context = useContext(AccordionContext);

  if (!context) {
    throw new Error(
      'Accordion compound components cannot be rendered outside the Accordion component'
    );
  }

  return context;
}

/**
 * The root state for app code (`useAccordion`): re-renders on every value or
 * setting change. Parts never call it; they read the item context.
 */
function useRootContext(): RootContext {
  const store = useRootStore();
  const { value, config } = useTracked(() => ({
    value: store.value.get(),
    config: store.config.get(),
  }));

  return {
    selectionMode: config.selectionMode,
    isDisabled: config.isDisabled,
    isCollapsible: config.isCollapsible,
    value: normalizeValue(value, config.selectionMode),
    onValueChange: store.setValue as RootContext['onValueChange'],
  };
}

// --------------------------------------------------

const AccordionItemContext = createContext<ItemContextValue | null>(null);

/**
 * The state of one item: its expanded flag and the root settings, read with
 * ONE subscription. Re-renders when this item opens or closes, or when a
 * root setting changes; never because another item changed.
 */
function useItemState(value: string, isDisabled?: boolean): ItemContextValue {
  const store = useRootStore();
  const nativeID = useId();
  const { isExpanded, config } = useTracked(() => ({
    isExpanded: store.expanded.get(value),
    config: store.config.get(),
  }));

  return useMemo(
    () => ({ value, isDisabled, nativeID, isExpanded, config }),
    [value, isDisabled, nativeID, isExpanded, config]
  );
}

type ItemViewProps = Omit<ItemProps, 'value' | 'isDisabled'> & {
  /** From `useItemState`, called by the component that renders this view */
  state: ItemContextValue;
};

/**
 * Provider + view of an item whose state was read by the caller. Lets the
 * styled Item read the state once (it needs `isExpanded` for render props)
 * and share that one subscription with the parts.
 */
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

function useItemContext(): ItemContextValue {
  const context = useContext(AccordionItemContext);

  if (!context) {
    throw new Error(
      'AccordionItem compound components cannot be rendered outside the AccordionItem component'
    );
  }

  return context;
}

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
  // The store's context never changes: reading `setValue` from it costs no
  // subscription.
  const { setValue, expanded } = useRootStore();
  const {
    nativeID,
    isDisabled: itemDisabled,
    value,
    isExpanded,
    config,
  } = useItemContext();
  const { isDisabled: rootDisabled, selectionMode, isCollapsible } = config;

  function onPress(ev: GestureResponderEvent) {
    if (rootDisabled || itemDisabled) return;

    // An updater reads the latest value at press time, so the trigger
    // does not subscribe to the root value (and two presses in one tick
    // compose).
    setValue((latest) => {
      const next = getNextValue(latest, value, selectionMode, isCollapsible);
      if (latest !== next && Array.isArray(latest) && Array.isArray(next)) {
        expanded.hintToggle(latest, next, value);
      }
      return next;
    });

    onPressProp?.(ev);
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

  // Collapsed content is unmounted, never hidden.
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
  Content,
  Header,
  Indicator,
  Item,
  ItemView,
  Root,
  Trigger,
  useItemContext,
  useItemState,
  useRootContext,
  useRootStore,
};
