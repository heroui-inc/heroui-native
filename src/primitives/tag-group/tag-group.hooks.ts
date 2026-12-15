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
  useRef,
} from 'react';
import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  ItemContextValue,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TagGroupConfig,
  TagGroupValue,
} from './tag-group.types';
import {
  getNextValue,
  isSameList,
  isSameValue,
  NO_DISABLED_VALUES,
  normalizeValue,
} from './tag-group.utils';

type TagGroupStore = {
  value: Source<TagGroupValue>;
  selected: ReturnType<typeof keyedMembership<TagGroupValue>>['members'];
  disabledValues: Source<readonly string[]>;
  disabled: ReturnType<typeof keyedMembership<readonly string[]>>['members'];
  config: Source<TagGroupConfig>;
  setValue: (
    next: TagGroupValue | ((latest: TagGroupValue) => TagGroupValue)
  ) => void;
  toggle: (value: string) => void;
  remove: (value: string) => void;
};

const StoreContext = createContext<TagGroupStore | null>(null);
const ItemContext = createContext<ItemContextValue | null>(null);

function useRoot({
  selectionMode = 'none',
  value,
  defaultValue,
  onValueChange,
  disabledValues = NO_DISABLED_VALUES,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  onRemove,
  extra,
  ref,
  ...viewProps
}: RootProps): {
  store: TagGroupStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const store = usePropStore(
    {
      // Clear a removed controlled value before adapting to a new mode.
      value,
      selectionMode,
      onValueChange,
      disabledValues,
      isDisabled,
      isInvalid,
      isRequired,
      onRemove,
      allowsRemoving: onRemove !== undefined,
      extra,
    },
    (initial) => {
      const props = {
        selectionMode: signal(initial.selectionMode),
        value: signal(initial.value),
        onValueChange: signal(initial.onValueChange),
        disabledValues: keyedMembership(initial.disabledValues),
        isDisabled: signal(initial.isDisabled),
        isInvalid: signal(initial.isInvalid),
        isRequired: signal(initial.isRequired),
        onRemove: signal(initial.onRemove),
        allowsRemoving: signal(initial.allowsRemoving),
        extra: signal(initial.extra),
      };

      const selection = keyedMembership(
        normalizeValue(initial.value ?? defaultValue, initial.selectionMode)
      );

      // Synchronous controlled presses compose until the parent commits or the turn ends.
      let latest = selection.peek();
      const reset = () => {
        latest = selection.peek();
      };

      function accept(accepted: TagGroupValue) {
        const next = normalizeValue(accepted, props.selectionMode.peek());

        if (!isSameValue(next, selection.peek())) selection.set(next);

        reset();
      }

      props.value.subscribe(accept);
      props.selectionMode.subscribe(() =>
        accept(props.value.peek() ?? selection.peek())
      );

      const root: TagGroupStore = {
        value: selection.source,
        selected: selection.members,
        disabledValues: props.disabledValues.source,
        disabled: props.disabledValues.members,
        config: computed(() => ({
          selectionMode: props.selectionMode.get(),
          isDisabled: props.isDisabled.get(),
          isInvalid: props.isInvalid.get(),
          isRequired: props.isRequired.get(),
          allowsRemoving: props.allowsRemoving.get(),
          extra: props.extra.get(),
        })),

        setValue(next) {
          const mode = props.selectionMode.peek();
          if (mode === 'none' || props.isDisabled.peek()) return;

          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : selection.peek();
          const requested = typeof next === 'function' ? next(current) : next;
          const result = normalizeValue(requested, mode);

          if (isSameValue(current, result)) return;

          if (controlled) {
            latest = result;
            queueMicrotask(reset);
          } else {
            selection.set(result);
          }

          const notify = props.onValueChange.peek() as
            | RootContext['onValueChange']
            | undefined;
          notify?.(result);
        },

        toggle(itemValue) {
          if (props.disabledValues.members.at(itemValue).peek()) return;

          root.setValue((current) => {
            const next = getNextValue(
              current,
              itemValue,
              props.selectionMode.peek()
            );

            if (Array.isArray(current) && Array.isArray(next)) {
              selection.members.hintToggle(current, next, itemValue);
            }

            return next;
          });
        },

        remove(itemValue) {
          if (
            props.isDisabled.peek() ||
            props.disabledValues.members.at(itemValue).peek()
          ) {
            return;
          }

          props.onRemove.peek()?.(itemValue);
        },
      };

      return { props, store: root };
    },
    batch,
    { value: isSameValue, disabledValues: isSameList }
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

function useStore(): TagGroupStore {
  const store = useContext(StoreContext);

  if (!store) {
    throw new Error(
      'TagGroup compound components cannot be rendered outside the TagGroup component'
    );
  }

  return store;
}

function useRootState(): RootContext {
  const store = useStore();

  const readRoot = useCallback(() => {
    const { selectionMode, isDisabled, isInvalid, isRequired } =
      store.config.get();

    return {
      selectionMode,
      isDisabled,
      isInvalid,
      isRequired,
      value: store.value.get(),
      disabledValues: store.disabledValues.get(),
      onValueChange: store.setValue,
    };
  }, [store]);

  return useTracked(readRoot);
}

function useItemState(value: string, isDisabled = false): ItemContextValue {
  const store = useStore();
  const nativeID = useId();

  const readItem = useCallback(() => {
    const config = store.config.get();

    return {
      value,
      nativeID,
      config,
      isSelected: store.selected.get(value),
      isDisabled: config.isDisabled || isDisabled || store.disabled.get(value),
    };
  }, [store, value, nativeID, isDisabled]);

  return useTracked(readItem);
}

function useItemContext(): ItemContextValue {
  const state = useContext(ItemContext);

  if (!state) {
    throw new Error(
      'TagGroup.Item compound components cannot be rendered outside TagGroup.Item'
    );
  }

  return state;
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
