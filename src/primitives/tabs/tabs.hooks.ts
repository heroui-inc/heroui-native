import {
  batch,
  computed,
  keyedMembership,
  signal,
  type Source,
} from '@heroui-native/store-core';
import { usePropStore, useTracked } from '@heroui-native/store-react';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TabsConfig,
  TabsValue,
  TriggerContextValue,
} from './tabs.types';
import { getTabNativeID } from './tabs.utils';

type TabsStore = {
  value: Source<TabsValue>;
  selected: ReturnType<typeof keyedMembership<TabsValue>>['members'];
  config: Source<TabsConfig>;
  /** Requests a value; the updater sees the latest request */
  setValue: (next: string | ((latest: TabsValue) => string)) => void;
  /** Id prefix linking triggers and panels for accessibility */
  nativeID: string;
};

const StoreContext = createContext<TabsStore | null>(null);

function useRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  extra,
  ref,
  ...viewProps
}: RootProps): {
  store: TabsStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const nativeID = useId();

  const store = usePropStore(
    { value: valueProp, extra, onValueChange },
    (initial) => {
      const props = {
        value: signal(initial.value),
        extra: signal(initial.extra),
        onValueChange: signal(initial.onValueChange),
      };

      const selection = keyedMembership<TabsValue>(
        initial.value ?? defaultValue
      );

      // Compose synchronous requests, then discard any unaccepted value.
      let latest = initial.value;

      const reset = () => {
        latest = props.value.peek();
      };

      props.value.subscribe((value) => {
        latest = value;
        selection.set(value);
      });

      const root: TabsStore = {
        value: selection.source,
        selected: selection.members,
        config: computed(() => ({ extra: props.extra.get() })),
        nativeID,

        setValue(next) {
          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : selection.peek();
          const value = typeof next === 'function' ? next(current) : next;

          if (Object.is(value, current)) return;

          if (controlled) {
            latest = value;
            queueMicrotask(reset);
          } else {
            selection.set(value);
          }

          props.onValueChange.peek()?.(value);
        },
      };

      return { props, store: root };
    },
    batch
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: RootMethods = {
      getValue: () => store.value.peek(),

      subscribe({ callback, signal: abortSignal }) {
        if (abortSignal?.aborted) return () => {};

        let previous = store.value.peek();

        const subscription = store.value.subscribe((next) => {
          const before = previous;
          previous = next;

          callback(next, before);
        });

        const stop = () => {
          abortSignal?.removeEventListener('abort', stop);
          subscription.dispose();
        };

        abortSignal?.addEventListener('abort', stop);

        return stop;
      },
    };

    // Methods go onto the native view itself (not a copy of it), so its
    // prototype methods (`measure`, `focus`) and Reanimated keep working.
    const node = viewRef.current;
    return (node ? Object.assign(node, methods) : methods) as RootRef;
  }, [store]);

  return { store, viewRef, viewProps };
}

function useStore(): TabsStore {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error(
      'Tabs compound components cannot be rendered outside the Tabs component'
    );
  }

  return context;
}

function useRootState(): RootContext {
  const store = useStore();

  const readRoot = useCallback(
    () => ({
      value: store.value.get(),
      onValueChange: store.setValue as RootContext['onValueChange'],
      nativeID: store.nativeID,
    }),
    [store]
  );

  return useTracked(readRoot);
}

const TriggerContext = createContext<TriggerContextValue | null>(null);

function useTriggerState(
  value: string,
  isDisabled?: boolean
): TriggerContextValue {
  const store = useStore();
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

function useTriggerContext(): TriggerContextValue {
  const context = useContext(TriggerContext);

  if (!context) {
    throw new Error(
      'Tabs.Trigger compound components cannot be rendered outside the Tabs.Trigger component'
    );
  }

  return context;
}

function useContentMode(
  store: TabsStore,
  tabValue: string,
  disableActivity: boolean
) {
  const [mountedValue] = useState(() => signal<string | undefined>(undefined));

  const mode = useTracked(() => {
    if (store.selected.get(tabValue)) return 'visible';
    if (disableActivity || mountedValue.get() !== tabValue) return null;
    return 'hidden';
  });

  useLayoutEffect(() => {
    mountedValue.set(mode && !disableActivity ? tabValue : undefined);
  }, [mountedValue, mode, disableActivity, tabValue]);

  return mode;
}

export {
  StoreContext,
  TriggerContext,
  useContentMode,
  useRoot,
  useRootState,
  useStore,
  useTriggerContext,
  useTriggerState,
};
export type { TabsStore };
