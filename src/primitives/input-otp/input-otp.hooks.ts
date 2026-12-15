import {
  batch,
  computed,
  signal,
  type Source,
} from '@heroui-native/store-core';
import {
  externalStore,
  usePropStore,
  useTracked,
} from '@heroui-native/store-react';
import {
  createContext,
  useContext,
  useImperativeHandle,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import type { TextInputRef } from '../../helpers/internal/types';
import type {
  InputOTPContext,
  RootProps,
  RootRef,
  SlotData,
} from './input-otp.types';
import { defaultPasteTransformer, getSlotData } from './input-otp.utils';

type Settings = Pick<
  InputOTPContext,
  | 'isDisabled'
  | 'isInvalid'
  | 'variant'
  | 'placeholderTextColor'
  | 'placeholderTextClassName'
>;

type SlotState = { slot: SlotData; settings: Settings };

type Store = {
  value: Source<string>;
  isFocused: Source<boolean>;
  settings: Source<Settings>;
  slotAt: (index: number) => Source<SlotState>;
  snapshot: Source<InputOTPContext>;
  handlers: InputOTPContext['handlers'];
  actions: InputOTPContext['actions'];
};

const StoreContext = createContext<Store | null>(null);
// New slots need the current range during render, before props publish at commit.
const LengthContext = createContext(0);

function useRoot({
  ref,
  value,
  defaultValue,
  maxLength,
  isDisabled = false,
  isInvalid = false,
  variant,
  placeholder,
  placeholderTextColor,
  placeholderTextClassName,
  onChange,
  onComplete,
  onFocus,
  onBlur,
  pattern,
  pasteTransformer,
}: RootProps): {
  store: Store;
  inputRef: React.RefObject<TextInputRef | null>;
  value: string;
  isFocused: boolean;
} {
  const inputRef = useRef<TextInputRef>(null);

  const store = usePropStore(
    {
      value,
      maxLength,
      isDisabled,
      isInvalid,
      variant,
      placeholder,
      placeholderTextColor,
      placeholderTextClassName,
      onChange,
      onComplete,
      onFocus,
      onBlur,
      pattern,
      pasteTransformer,
    },
    (initial) => {
      const props = {
        value: signal(initial.value),
        maxLength: signal(initial.maxLength),
        isDisabled: signal(initial.isDisabled),
        isInvalid: signal(initial.isInvalid),
        variant: signal(initial.variant),
        placeholder: signal(initial.placeholder),
        placeholderTextColor: signal(initial.placeholderTextColor),
        placeholderTextClassName: signal(initial.placeholderTextClassName),
        onChange: signal(initial.onChange),
        onComplete: signal(initial.onComplete),
        onFocus: signal(initial.onFocus),
        onBlur: signal(initial.onBlur),
        pattern: signal(initial.pattern),
        pasteTransformer: signal(initial.pasteTransformer),
      };

      const accepted = signal(initial.value ?? defaultValue ?? '');
      const isFocused = signal(false);
      const settings = computed(() => ({
        isDisabled: props.isDisabled.get(),
        isInvalid: props.isInvalid.get(),
        variant: props.variant.get(),
        placeholderTextColor: props.placeholderTextColor.get(),
        placeholderTextClassName: props.placeholderTextClassName.get(),
      }));

      const slots = new Map<number, Source<SlotState>>();

      function slotAt(index: number) {
        let state = slots.get(index);
        if (!state) {
          state = computed(
            () => ({
              settings: settings.get(),
              slot: getSlotData(
                index,
                accepted.get(),
                isFocused.get(),
                props.placeholder.get()
              ),
            }),
            (previous, next) =>
              previous.settings === next.settings &&
              previous.slot.char === next.slot.char &&
              previous.slot.placeholderChar === next.slot.placeholderChar &&
              previous.slot.isActive === next.slot.isActive
          );
          slots.set(index, state);
        }
        return state;
      }

      const regexp = computed(() => {
        const source = props.pattern.get();
        return source ? new RegExp(source) : null;
      });
      const transform = computed(
        () =>
          props.pasteTransformer.get() ??
          defaultPasteTransformer(props.maxLength.get())
      );

      let latest = accepted.peek();
      const reset = () => {
        latest = accepted.peek();
      };

      props.value.subscribe((next) => {
        accepted.set(next ?? '');
        reset();
      });

      function change(text: string) {
        const controlled = props.value.peek() !== undefined;
        const current = controlled ? latest : accepted.peek();
        const limit = props.maxLength.peek();
        const pasted = text.length > current.length + 1;
        const next = (pasted ? transform.peek()(text) : text).slice(0, limit);

        if (next === current || (next && regexp.peek()?.test(next) === false))
          return;

        if (controlled) {
          // Consecutive keystrokes in one tick must not look like a paste.
          latest = next;
          queueMicrotask(reset);
        } else {
          accepted.set(next);
        }

        props.onChange.peek()?.(next);
        if (next.length === limit) props.onComplete.peek()?.(next);
      }

      const handlers: InputOTPContext['handlers'] = {
        onChangeText(text) {
          if (!props.isDisabled.peek()) change(text);
        },
        onFocus(event) {
          isFocused.set(true);
          props.onFocus.peek()?.(event);
        },
        onBlur(event) {
          isFocused.set(false);
          props.onBlur.peek()?.(event);
        },
      };

      const actions = {
        focus: () => inputRef.current?.focus(),
        clear() {
          if (props.value.peek() === undefined) inputRef.current?.clear();
          change('');
        },
      };

      const snapshot = computed<InputOTPContext>(() => {
        const length = props.maxLength.get();
        return {
          ...settings.get(),
          value: accepted.get(),
          maxLength: length,
          isFocused: isFocused.get(),
          slots: Array.from({ length }, (_, index) => slotAt(index).get().slot),
          handlers,
          actions,
          inputRef,
        };
      });

      return {
        props,
        store: {
          value: accepted,
          isFocused,
          settings,
          slotAt,
          snapshot,
          handlers,
          actions,
          change,
        },
      };
    },
    batch
  );

  useImperativeHandle(
    ref,
    (): RootRef => ({
      ...store.actions,
      blur: () => inputRef.current?.blur(),
      setValue: store.change,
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
    }),
    [store]
  );

  const inputValue = useTracked(() => value ?? store.value.get());
  const focused = useTracked(() => store.isFocused.get());

  return { store, inputRef, value: inputValue, isFocused: focused };
}

function useStore() {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error(
      'InputOTP compound components cannot be rendered outside the InputOTP component'
    );
  }
  return store;
}

function useRootState(): InputOTPContext {
  const store = useStore();
  return useTracked(() => store.snapshot.get());
}

function useSlotState(index: number) {
  const store = useStore();
  const maxLength = useContext(LengthContext);
  // The per-index computed already filters unchanged digits and settings.
  const source = useMemo(
    () => externalStore(store.slotAt(index)),
    [store, index]
  );
  const state = useSyncExternalStore(source.subscribe, source.get, source.get);

  if (index < 0 || index >= maxLength) {
    throw new Error(
      `InputOTP.Slot index ${index} is out of range. Must be between 0 and ${maxLength - 1}.`
    );
  }

  return { ...state, maxLength };
}

export {
  LengthContext,
  StoreContext,
  useRoot,
  useRootState,
  useSlotState,
  useStore,
};
