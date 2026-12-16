import { batch, computed, signal } from '@heroui-native/store-core';
import {
  externalStore,
  usePropStore,
  useTracked,
} from '@heroui-native/store-react';
import {
  createContext as createReactContext,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext } from '../../helpers/internal/utils';
import { useTextSubscription } from '../input/input.hooks';
import type { InputRef } from '../input/input.types';
import { createInputMethods } from '../input/input.utils';
import type {
  SearchFieldContextType,
  SearchFieldInputPropsWithNativeRef,
  SearchFieldPropsWithNativeRef,
  SearchFieldRef,
  SearchFieldSubscribeOptions,
} from './search-field.types';

// Native text needs the current render's prop before the store publishes at commit.
const InputValueContext = createReactContext<string | undefined>(undefined);
const ClearVisibleContext = createReactContext<boolean | undefined>(undefined);

const emptySlots = { hasSearchIcon: false, hasClearButton: false };
const getEmptySlots = () => emptySlots;
const subscribeToNothing = () => () => {};
const getHidden = () => false;

function useRoot(
  {
    ref,
    value,
    defaultValue,
    onChange,
    isDisabled = false,
    isInvalid = false,
    isRequired = false,
  }: SearchFieldPropsWithNativeRef,
  getInitialSlots: () => typeof emptySlots
) {
  const store = usePropStore(
    { value, onChange, isDisabled, isInvalid, isRequired },
    (initial) => {
      const props = {
        value: signal(initial.value),
        onChange: signal(initial.onChange),
        isDisabled: signal(initial.isDisabled),
        isInvalid: signal(initial.isInvalid),
        isRequired: signal(initial.isRequired),
      };

      const accepted = signal(initial.value ?? defaultValue ?? '');
      const methods = createInputMethods(accepted);
      const slots = signal(getInitialSlots());
      let input: InputRef | null = null;
      let seeded = initial.value !== undefined || defaultValue !== undefined;

      props.value.subscribe((next) => {
        seeded = true;
        accepted.set(next ?? '');
      });

      const snapshot = computed(() => ({
        value: accepted.get(),
        onChange: props.onChange.get(),
        isDisabled: props.isDisabled.get(),
        isInvalid: props.isInvalid.get(),
        isRequired: props.isRequired.get(),
      }));

      function connect(node: InputRef) {
        input = node;

        // Older callers can supply defaultValue on the input itself.
        if (!seeded) {
          seeded = true;
          accepted.set(node.getValue());
        }

        const stop = node.subscribe({
          callback(next) {
            if (props.value.peek() === undefined) accepted.set(next);
          },
        });

        return () => {
          stop();
          if (input === node) input = null;
        };
      }

      function change(next: string) {
        props.onChange.peek()?.(next);
      }

      function clear() {
        if (props.isDisabled.peek()) return;

        if (props.value.peek() === undefined) {
          if (input) input.clear();
          else accepted.set('');
        }

        change('');
      }

      return {
        props,
        store: {
          methods,
          snapshot,
          connect,
          change,
          clear,
          slots: externalStore(slots),
          setSlot(key: keyof typeof emptySlots, present: boolean) {
            const previous = slots.peek();
            if (previous[key] === present) return;
            slots.set({ ...previous, [key]: present });
          },
          subscribeToText: externalStore(accepted).subscribe,
          isClearVisible: () => accepted.peek() !== '',
          initialText(fallback?: string) {
            if (props.value.peek() !== undefined) return '';
            return seeded ? accepted.peek() : fallback;
          },
        },
      };
    },
    batch
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const node = viewRef.current;
    return (
      node ? Object.assign(node, store.methods) : store.methods
    ) as SearchFieldRef;
  }, [store]);

  return { viewRef, store };
}

const [SearchFieldProvider, useStore] = createContext<
  ReturnType<typeof useRoot>['store']
>({ name: 'SearchFieldContext', strict: false });

function useSearchField(): SearchFieldContextType {
  const store = useStore();
  return useTracked(() => store?.snapshot.get());
}

function useInput({ ref, defaultValue }: SearchFieldInputPropsWithNativeRef): {
  value: string | undefined;
  slots: typeof emptySlots;
  inputRef: SearchFieldInputPropsWithNativeRef['ref'];
  onChangeText: SearchFieldPropsWithNativeRef['onChange'];
  initialValue: string | undefined;
} {
  const store = useStore();
  const value = useContext(InputValueContext);
  const source = store?.slots;
  const slots = useSyncExternalStore(
    source?.subscribe ?? subscribeToNothing,
    source?.get ?? getEmptySlots,
    source?.get ?? getEmptySlots
  );

  const [initialValue] = useState(() =>
    value === undefined && store
      ? store.initialText(defaultValue)
      : defaultValue
  );

  const attach = useCallback(
    (node: InputRef | null) => {
      if (!node) return;

      const disconnect = store?.connect(node);
      const cleanup = typeof ref === 'function' ? ref(node) : undefined;
      if (ref && typeof ref !== 'function') ref.current = node;

      return () => {
        disconnect?.();
        if (typeof cleanup === 'function') cleanup();
        else if (typeof ref === 'function') ref(null);
        else if (ref) ref.current = null;
      };
    },
    [ref, store]
  );

  return {
    value,
    slots,
    inputRef: value === undefined && store ? attach : ref,
    onChangeText: store?.change,
    initialValue,
  };
}

function useSlot(key: keyof typeof emptySlots) {
  const store = useStore();

  useLayoutEffect(() => {
    if (!store) return;
    store.setSlot(key, true);
    return () => store.setSlot(key, false);
  }, [store, key]);
}

function useClearButton() {
  const store = useStore();
  const controlled = useContext(ClearVisibleContext);
  const source = controlled === undefined ? store : undefined;
  const visible = useSyncExternalStore(
    source?.subscribeToText ?? subscribeToNothing,
    source?.isClearVisible ?? getHidden,
    source?.isClearVisible ?? getHidden
  );

  return {
    visible: controlled ?? (store ? visible : true),
    clear: store?.clear,
  };
}

function useSearchFieldSubscription(
  ref: RefObject<SearchFieldRef | null>,
  options: SearchFieldSubscribeOptions
): void {
  useTextSubscription(ref, options);
}

export {
  ClearVisibleContext,
  InputValueContext,
  SearchFieldProvider,
  useClearButton,
  useInput,
  useRoot,
  useSearchField,
  useSearchFieldSubscription,
  useSlot,
};
