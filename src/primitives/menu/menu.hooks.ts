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
  GroupContextValue,
  GroupMethods,
  GroupProps,
  GroupRef,
  IItemContext,
  ItemProps,
  MenuGroupConfig,
  MenuGroupValue,
} from './menu.types';
import {
  getNextValue,
  isSameList,
  isSameValue,
  NO_DISABLED_VALUES,
  normalizeValue,
} from './menu.utils';

type MenuGroupStore = {
  value: Source<MenuGroupValue>;
  selected: ReturnType<typeof keyedMembership<MenuGroupValue>>['members'];
  disabledValues: Source<readonly string[]>;
  disabled: ReturnType<typeof keyedMembership<readonly string[]>>['members'];
  config: Source<MenuGroupConfig>;
  setValue: (
    next: MenuGroupValue | ((latest: MenuGroupValue) => MenuGroupValue)
  ) => boolean;
  toggle: (value: string) => boolean;
  disallowEmptySelection: Source<boolean>;
};

const StoreContext = createContext<MenuGroupStore | null>(null);
const ItemContext = createContext<IItemContext | null>(null);

function useRoot({
  selectionMode = 'none',
  value,
  defaultValue,
  onValueChange,
  disabledValues = NO_DISABLED_VALUES,
  isDisabled = false,
  disallowEmptySelection = false,
  shouldCloseOnSelect,
  ref,
  ...viewProps
}: GroupProps): {
  store: MenuGroupStore;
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
      disallowEmptySelection,
      shouldCloseOnSelect,
    },
    (initial) => {
      const props = {
        selectionMode: signal(initial.selectionMode),
        value: signal(initial.value),
        onValueChange: signal(initial.onValueChange),
        disabledValues: keyedMembership(initial.disabledValues),
        isDisabled: signal(initial.isDisabled),
        disallowEmptySelection: signal(initial.disallowEmptySelection),
        shouldCloseOnSelect: signal(initial.shouldCloseOnSelect),
      };

      const selection = keyedMembership(
        normalizeValue(initial.value ?? defaultValue, initial.selectionMode)
      );

      // Synchronous controlled presses compose until the parent commits or the turn ends.
      let latest = selection.peek();
      const reset = () => {
        latest = selection.peek();
      };

      function accept(accepted: MenuGroupValue) {
        const next = normalizeValue(accepted, props.selectionMode.peek());

        if (!isSameValue(next, selection.peek())) selection.set(next);

        reset();
      }

      props.value.subscribe(accept);
      props.selectionMode.subscribe(() =>
        accept(props.value.peek() ?? selection.peek())
      );

      const root: MenuGroupStore = {
        value: selection.source,
        selected: selection.members,
        disabledValues: props.disabledValues.source,
        disabled: props.disabledValues.members,
        config: computed(() => ({
          selectionMode: props.selectionMode.get(),
          isDisabled: props.isDisabled.get(),
          shouldCloseOnSelect:
            props.shouldCloseOnSelect.get() ??
            props.selectionMode.get() !== 'multiple',
        })),
        disallowEmptySelection: props.disallowEmptySelection,

        setValue(next) {
          const mode = props.selectionMode.peek();
          if (mode === 'none' || props.isDisabled.peek()) return false;

          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : selection.peek();
          const requested = typeof next === 'function' ? next(current) : next;
          const result = normalizeValue(requested, mode);

          if (isSameValue(current, result)) return false;

          if (controlled) {
            latest = result;
            queueMicrotask(reset);
          } else {
            selection.set(result);
          }

          const notify = props.onValueChange.peek() as
            | GroupContextValue['onValueChange']
            | undefined;
          notify?.(result);

          return true;
        },

        toggle(itemValue) {
          if (
            props.isDisabled.peek() ||
            props.disabledValues.members.at(itemValue).peek()
          ) {
            return false;
          }

          if (props.selectionMode.peek() === 'none') return true;

          return root.setValue((current) => {
            const next = getNextValue(
              current,
              itemValue,
              props.selectionMode.peek(),
              props.disallowEmptySelection.peek()
            );

            if (Array.isArray(current) && Array.isArray(next)) {
              selection.members.hintToggle(current, next, itemValue);
            }

            return next;
          });
        },
      };

      return { props, store: root };
    },
    batch,
    { value: isSameValue, disabledValues: isSameList }
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: GroupMethods = {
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
    return (node ? Object.assign(node, methods) : methods) as GroupRef;
  }, [store]);

  return { store, viewRef, viewProps };
}

function useStore(): MenuGroupStore {
  const store = useContext(StoreContext);

  if (!store) {
    throw new Error('useMenuGroup must be used inside Menu.Group');
  }

  return store;
}

function useRootState(): GroupContextValue {
  const store = useStore();

  const readRoot = useCallback(() => {
    return {
      ...store.config.get(),
      disallowEmptySelection: store.disallowEmptySelection.get(),
      value: store.value.get(),
      disabledValues: store.disabledValues.get(),
      onValueChange: store.setValue,
    };
  }, [store]);

  return useTracked(readRoot);
}

function useItemState({
  value,
  isDisabled = false,
  isSelected,
  variant = 'default',
}: Pick<ItemProps, 'value' | 'isDisabled' | 'isSelected' | 'variant'>) {
  const store = useContext(StoreContext);

  const readItem = useCallback(() => {
    if (!store) {
      return {
        item: { value, variant, isDisabled, isSelected: isSelected ?? false },
        isCheckable: isSelected !== undefined,
        shouldCloseOnSelect: true,
        toggle: undefined,
      };
    }

    if (value === undefined) {
      throw new Error(
        'Menu.Item requires a `value` prop when used inside Menu.Group'
      );
    }

    const config = store.config.get();

    return {
      item: {
        value,
        variant,
        isSelected: store.selected.get(value),
        isDisabled:
          config.isDisabled || isDisabled || store.disabled.get(value),
      },
      isCheckable: config.selectionMode !== 'none',
      shouldCloseOnSelect: config.shouldCloseOnSelect,
      toggle: store.toggle,
    };
  }, [store, value, variant, isDisabled, isSelected]);

  return useTracked(readItem);
}

function useItemContext(): IItemContext {
  const state = useContext(ItemContext);

  if (!state) {
    throw new Error(
      'Menu.Item compound components cannot be rendered outside Menu.Item'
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
