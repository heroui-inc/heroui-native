import { usePropStore, useTracked } from '@heroui-native/react-store';
import {
  batch,
  computed,
  keyedMembership,
  signal,
  type Source,
} from '@heroui-native/signals';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
} from 'react';
import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  AccordionConfig,
  AccordionValue,
  ItemContextValue,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
} from './accordion.types';
import { getNextValue, normalizeValue } from './accordion.utils';

type AccordionMembership = ReturnType<typeof keyedMembership<AccordionValue>>;

type AccordionStore = {
  value: Source<AccordionValue>;
  expanded: AccordionMembership['members'];
  config: Source<AccordionConfig>;
  /** Requests a value; the updater sees the latest request */
  setValue: (
    next: AccordionValue | ((latest: AccordionValue) => AccordionValue)
  ) => void;
  toggle: (itemValue: string) => void;
};

const StoreContext = createContext<AccordionStore | null>(null);

function useRoot({
  selectionMode = 'single',
  isDisabled,
  isCollapsible = true,
  value: valueProp,
  onValueChange: onValueChangeProps,
  defaultValue,
  extra,
  ref,
  ...viewProps
}: RootProps): {
  store: AccordionStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const store = usePropStore(
    {
      value: valueProp,
      selectionMode,
      isDisabled,
      isCollapsible,
      extra,
      onValueChange: onValueChangeProps,
    },
    (initial) => {
      const props = {
        value: signal(initial.value),
        selectionMode: signal(initial.selectionMode),
        isDisabled: signal(initial.isDisabled),
        isCollapsible: signal(initial.isCollapsible),
        extra: signal(initial.extra),
        onValueChange: signal(initial.onValueChange),
      };

      const selection = keyedMembership<AccordionValue>(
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

      const root: AccordionStore = {
        value: selection.source,
        expanded: selection.members,
        config: computed(() => ({
          selectionMode: props.selectionMode.get(),
          isDisabled: props.isDisabled.get(),
          isCollapsible: props.isCollapsible.get(),
          extra: props.extra.get(),
        })),

        setValue(next) {
          if (props.isDisabled.peek()) return;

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

          const notify = props.onValueChange.peek() as
            | ((v: AccordionValue) => void)
            | undefined;
          notify?.(value);
        },

        toggle(itemValue) {
          const config = root.config.peek();

          root.setValue((current) => {
            const next = getNextValue(
              current,
              itemValue,
              config.selectionMode,
              config.isCollapsible
            );

            if (
              current !== next &&
              Array.isArray(current) &&
              Array.isArray(next)
            ) {
              selection.members.hintToggle(current, next, itemValue);
            }

            return next;
          });
        },
      };

      return { props, store: root };
    },
    batch
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: RootMethods = {
      getValue: () =>
        normalizeValue(store.value.peek(), store.config.peek().selectionMode),

      subscribe({ callback, signal: abortSignal }) {
        if (abortSignal?.aborted) return () => {};

        let previous = store.value.peek();

        const subscription = store.value.subscribe((next) => {
          const before = previous;
          previous = next;

          const mode = store.config.peek().selectionMode;
          callback(normalizeValue(next, mode), normalizeValue(before, mode));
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

function useStore(): AccordionStore {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error(
      'Accordion compound components cannot be rendered outside the Accordion component'
    );
  }

  return context;
}

function useRootState(): RootContext {
  const store = useStore();

  const readRoot = useCallback(() => {
    const { selectionMode, isDisabled, isCollapsible } = store.config.get();

    return {
      selectionMode,
      isDisabled,
      isCollapsible,
      value: normalizeValue(store.value.get(), selectionMode),
      onValueChange: store.setValue as RootContext['onValueChange'],
    };
  }, [store]);

  return useTracked(readRoot);
}

// --------------------------------------------------

const ItemContext = createContext<ItemContextValue | null>(null);

function useItemState(value: string, isDisabled?: boolean): ItemContextValue {
  const store = useStore();
  const nativeID = useId();

  const readItem = useCallback(
    () => ({
      value,
      isDisabled,
      nativeID,
      isExpanded: store.expanded.get(value),
      config: store.config.get(),
    }),
    [store, value, isDisabled, nativeID]
  );

  return useTracked(readItem);
}

function useItemContext(): ItemContextValue {
  const context = useContext(ItemContext);

  if (!context) {
    throw new Error(
      'AccordionItem compound components cannot be rendered outside the AccordionItem component'
    );
  }

  return context;
}

export {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
  useRootState,
  useStore,
};
