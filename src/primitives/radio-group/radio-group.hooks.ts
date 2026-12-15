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
  useImperativeHandle,
  useRef,
} from 'react';
import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  ItemState,
  RadioGroupConfig,
  RadioGroupValue,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
} from './radio-group.types';

type RadioGroupStore = {
  value: Source<RadioGroupValue>;
  selected: ReturnType<typeof keyedMembership<RadioGroupValue>>['members'];
  config: Source<RadioGroupConfig>;
  setValue: (value: string) => void;
};

const StoreContext = createContext<RadioGroupStore | null>(null);

function useRoot({
  value,
  defaultValue,
  onValueChange,
  isDisabled = false,
  isInvalid = false,
  variant,
  ref,
  ...viewProps
}: RootProps): {
  store: RadioGroupStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const store = usePropStore(
    { value, onValueChange, isDisabled, isInvalid, variant },
    (initial) => {
      const props = {
        value: signal(initial.value),
        onValueChange: signal(initial.onValueChange),
        isDisabled: signal(initial.isDisabled),
        isInvalid: signal(initial.isInvalid),
        variant: signal(initial.variant),
      };

      const selection = keyedMembership<RadioGroupValue>(
        initial.value ?? defaultValue
      );

      // Compose requests in one turn without publishing a rejected selection.
      let latest = initial.value;

      const reset = () => {
        latest = props.value.peek();
      };

      props.value.subscribe((accepted) => {
        latest = accepted;
        selection.set(accepted);
      });

      const root: RadioGroupStore = {
        value: selection.source,
        selected: selection.members,
        config: computed(() => ({
          isDisabled: props.isDisabled.get(),
          isInvalid: props.isInvalid.get(),
          variant: props.variant.get(),
        })),

        setValue(next) {
          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : selection.peek();

          if (next === current || props.isDisabled.peek()) return;

          if (controlled) {
            latest = next;
            queueMicrotask(reset);
          } else {
            selection.set(next);
          }

          props.onValueChange.peek()?.(next);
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

    const node = viewRef.current;
    return (node ? Object.assign(node, methods) : methods) as RootRef;
  }, [store]);

  return { store, viewRef, viewProps };
}

function useStore(): RadioGroupStore {
  const store = useContext(StoreContext);

  if (!store) {
    throw new Error(
      'RadioGroup compound components cannot be rendered outside the RadioGroup component'
    );
  }

  return store;
}

function useRootState(): RootContext {
  const store = useStore();

  const readRoot = useCallback(
    () => ({
      ...store.config.get(),
      value: store.value.get(),
      onValueChange: store.setValue,
    }),
    [store]
  );

  return useTracked(readRoot);
}

function useItemState(value: string, isDisabled = false): ItemState {
  const store = useStore();

  const readItem = useCallback(() => {
    const config = store.config.get();

    return {
      ...config,
      value,
      isSelected: store.selected.get(value),
      isDisabled: config.isDisabled || isDisabled,
    };
  }, [store, value, isDisabled]);

  return useTracked(readItem);
}

export { StoreContext, useItemState, useRoot, useRootState, useStore };
