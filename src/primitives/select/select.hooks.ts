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
  IRootContext,
  ItemProps,
  ItemState,
  RootProps,
  RootRef,
  SelectionMode,
  SelectMethods,
  SelectOption,
  SelectValue,
} from './select.types';
import {
  formatSelectedLabels,
  getKeys,
  getNextValue,
  isSameValue,
  normalizeValue,
} from './select.utils';

type PopupState = Omit<IRootContext, 'value' | 'onValueChange'>;

type SelectStore = {
  popup: Source<PopupState>;
  value: Source<SelectValue>;
  selected: ReturnType<typeof keyedMembership>['members'];
  isDisabled: Source<boolean | undefined>;
  setValue: (
    next: SelectValue | ((current: SelectValue) => SelectValue)
  ) => void;
  select: (option: NonNullable<SelectOption>, closeOnPress?: boolean) => void;
};

const StoreContext = createContext<SelectStore | null>(null);
const ItemContext = createContext<ItemState | null>(null);

function useRoot<M extends SelectionMode>({
  ref,
  value,
  defaultValue,
  onValueChange,
  selectionMode = 'single' as M,
  isOpen,
  isDefaultOpen,
  onOpenChange,
  isDisabled,
  presentation = 'popover',
  ...viewProps
}: RootProps<M>): {
  store: SelectStore;
  viewRef: React.RefObject<ViewRef | null>;
  viewProps: RenderableViewProps;
} {
  const nativeID = useId();

  const store = usePropStore(
    {
      value: value as SelectValue,
      selectionMode,
      onValueChange: onValueChange as IRootContext['onValueChange'] | undefined,
      isDisabled,
      isOpen,
      isDefaultOpen,
      onOpenChange,
      presentation,
    },
    (initial) => {
      const props = {
        value: signal(initial.value),
        selectionMode: signal(initial.selectionMode),
        onValueChange: signal(initial.onValueChange),
        isDisabled: signal(initial.isDisabled),
        isOpen: signal(initial.isOpen),
        isDefaultOpen: signal(initial.isDefaultOpen),
        onOpenChange: signal(initial.onOpenChange),
        presentation: signal(initial.presentation),
      };

      // Keep the full options for labels and listeners. Rows only need their keys.
      const accepted = signal(
        normalizeValue(initial.value ?? defaultValue, initial.selectionMode)
      );
      const selection = keyedMembership(getKeys(accepted.peek()));
      let latest = accepted.peek();
      const reset = () => {
        latest = accepted.peek();
      };

      function accept(option: SelectValue) {
        const next = normalizeValue(option, props.selectionMode.peek());

        if (!isSameValue(next, accepted.peek())) {
          batch(() => {
            accepted.set(next);
            selection.set(getKeys(next));
          });
        }

        reset();
      }

      props.value.subscribe(accept);
      props.selectionMode.subscribe(() =>
        accept(props.value.peek() ?? accepted.peek())
      );

      const open = signal(initial.isOpen ?? initial.isDefaultOpen ?? false);
      const triggerPosition = signal<PopupState['triggerPosition']>(null);
      const contentLayout = signal<PopupState['contentLayout']>(null);

      props.isOpen.subscribe((next) => open.set(next ?? false));

      function changeOpen(next: boolean) {
        if (next === open.peek()) return;
        if (props.isOpen.peek() === undefined) open.set(next);
        props.onOpenChange.peek()?.(next);
      }

      const setTriggerPosition: PopupState['setTriggerPosition'] = (next) =>
        triggerPosition.set(next);
      const setContentLayout: PopupState['setContentLayout'] = (next) =>
        contentLayout.set(next);

      const root: SelectStore = {
        value: accepted,
        selected: selection.members,
        isDisabled: props.isDisabled,
        popup: computed(() => ({
          nativeID,
          isOpen: open.get(),
          onOpenChange: changeOpen,
          isDefaultOpen: props.isDefaultOpen.get(),
          isDisabled: props.isDisabled.get(),
          presentation: props.presentation.get(),
          selectionMode: props.selectionMode.get(),
          contentLayout: contentLayout.get(),
          triggerPosition: triggerPosition.get(),
          setContentLayout,
          setTriggerPosition,
        })),

        setValue(next) {
          if (props.isDisabled.peek()) return;

          const controlled = props.value.peek() !== undefined;
          const current = controlled ? latest : accepted.peek();
          const requested = typeof next === 'function' ? next(current) : next;
          const result = normalizeValue(requested, props.selectionMode.peek());
          if (isSameValue(current, result)) return;

          if (controlled) {
            // Compose synchronous requests, then discard any rejected proposal.
            latest = result;
            queueMicrotask(reset);
          } else {
            accept(result);
          }

          props.onValueChange.peek()?.(result);
        },

        select(option, closeOnPress) {
          if (props.isDisabled.peek()) return;
          const mode = props.selectionMode.peek();

          root.setValue((current) => getNextValue(current, option, mode));

          if (closeOnPress ?? mode === 'single') {
            batch(() => {
              changeOpen(false);
              setTriggerPosition(null);
              setContentLayout(null);
            });
          }
        },
      };

      return { props, store: root };
    },
    batch,
    { value: isSameValue }
  );

  const viewRef = useRef<ViewRef>(null);

  useImperativeHandle(ref, () => {
    const methods: SelectMethods = {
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

function useStore() {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error(
      'Select compound components cannot be rendered outside the Select component'
    );
  }
  return store;
}

function usePopupState() {
  const store = useStore();
  return useTracked(() => store.popup.get());
}

function useValueLabel() {
  const store = useStore();
  return useTracked(() => {
    const value = store.value.get();
    if (!Array.isArray(value)) return value?.label;

    return formatSelectedLabels(
      value.flatMap((option) => (option === undefined ? [] : [option.label]))
    );
  });
}

function useRootState(): IRootContext {
  const store = useStore();
  const read = useCallback(
    () => ({
      ...store.popup.get(),
      value: store.value.get(),
      onValueChange: store.setValue,
    }),
    [store]
  );
  return useTracked(read);
}

function useItemState(
  { value, label, disabled }: Pick<ItemProps, 'value' | 'label' | 'disabled'>,
  isPressed = false
): ItemState {
  const store = useStore();
  const read = useCallback(
    () => ({
      itemValue: value,
      label,
      isSelected: store.selected.get(value),
      isDisabled: Boolean(store.isDisabled.get() || disabled),
      isPressed,
    }),
    [store, value, label, disabled, isPressed]
  );
  return useTracked(read);
}

function useItemContext() {
  const state = useContext(ItemContext);
  if (!state) {
    throw new Error(
      'Item compound components cannot be rendered outside of an Item component'
    );
  }
  return state;
}

export {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  usePopupState,
  useRoot,
  useRootState,
  useStore,
  useValueLabel,
};
