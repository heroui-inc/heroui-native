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
  useImperativeHandle,
  useRef,
} from 'react';
import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  CheckboxGroupConfig,
  CheckboxGroupValue,
  ItemState,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
} from './checkbox-group.types';
import { EMPTY_VALUE, isSameValue, toggleValue } from './checkbox-group.utils';

type CheckboxGroupStore = {
  value: Source<CheckboxGroupValue>;
  selected: ReturnType<typeof keyedMembership<CheckboxGroupValue>>['members'];
  config: Source<CheckboxGroupConfig>;
  setValue: (
    next:
      | CheckboxGroupValue
      | ((latest: CheckboxGroupValue) => CheckboxGroupValue)
  ) => void;
  /** Toggles the option, or sets it to `isSelected` when given */
  toggle: (value: string, isSelected?: boolean) => void;
};

const StoreContext = createContext<CheckboxGroupStore | null>(null);

function useRoot({
  value,
  defaultValue,
  onValueChange,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  variant,
  ref,
  ...viewProps
}: RootProps): {
  store: CheckboxGroupStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const store = usePropStore(
    { value, onValueChange, isDisabled, isInvalid, isRequired, variant },
    (initial) => {
      const props = {
        value: signal(initial.value),
        onValueChange: signal(initial.onValueChange),
        isDisabled: signal(initial.isDisabled),
        isInvalid: signal(initial.isInvalid),
        isRequired: signal(initial.isRequired),
        variant: signal(initial.variant),
      };

      const selection = keyedMembership<CheckboxGroupValue>(
        initial.value ?? defaultValue ?? EMPTY_VALUE
      );

      // Compose requests in one turn without publishing a rejected selection.
      let latest = selection.peek();

      const reset = () => {
        latest = selection.peek();
      };

      props.value.subscribe((accepted = EMPTY_VALUE) => {
        if (!isSameValue(accepted, selection.peek())) selection.set(accepted);
        reset();
      });

      const root: CheckboxGroupStore = {
        value: selection.source,
        selected: selection.members,
        config: computed(() => ({
          isDisabled: props.isDisabled.get(),
          isInvalid: props.isInvalid.get(),
          isRequired: props.isRequired.get(),
          variant: props.variant.get(),
        })),

        setValue(next) {
          if (props.isDisabled.peek()) return;

          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : selection.peek();
          const requested = typeof next === 'function' ? next(current) : next;

          if (isSameValue(current, requested)) return;

          if (controlled) {
            latest = requested;
            queueMicrotask(reset);
          } else {
            selection.set(requested);
          }

          props.onValueChange.peek()?.(requested);
        },

        toggle(itemValue, isSelected) {
          root.setValue((current) => {
            if (isSelected === current.includes(itemValue)) return current;

            const next = toggleValue(current, itemValue);
            selection.members.hintToggle(current, next, itemValue);
            return next;
          });
        },
      };

      return { props, store: root };
    },
    batch,
    { value: isSameValue }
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

function useStore(): CheckboxGroupStore {
  const store = useContext(StoreContext);

  if (!store) {
    throw new Error(
      'CheckboxGroup compound components cannot be rendered outside the CheckboxGroup component'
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
