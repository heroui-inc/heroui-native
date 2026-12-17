import { useBindingEffect } from '@heroui-native/react-store';
import { signal, type Signal } from '@heroui-native/signals';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import type { BlurEvent, FocusEvent } from 'react-native';
import type { TextInputRef } from '../../helpers/internal/types';
import { assertBindingProps } from '../../helpers/internal/utils';
import type {
  InputBinding,
  InputPropsWithNativeRef,
  InputRef,
  InputSubscribeOptions,
} from './input.types';
import { createInputMethods } from './input.utils';

type Inputs = Pick<
  InputPropsWithNativeRef,
  | 'bind'
  | 'value'
  | 'defaultValue'
  | 'ref'
  | 'onChangeText'
  | 'onFocus'
  | 'onBlur'
>;

type Flags =
  | Pick<InputBinding, 'invalid' | 'disabled' | 'readOnly'>
  | undefined;

// The text itself is the snapshot for an editable bound input.
type InputView =
  | string
  | undefined
  | {
      text: string;
      invalid: boolean;
      disabled: boolean;
      boundReadOnly: boolean;
    };

function readView(
  bind: InputBinding,
  flags: Flags,
  previous: InputView
): InputView {
  const text = bind.peek();
  const invalid = flags?.invalid?.peek() ?? false;
  const disabled = flags?.disabled?.peek() ?? false;
  const boundReadOnly = flags?.readOnly?.peek() ?? false;
  if (!invalid && !disabled && !boundReadOnly) return text;
  if (
    typeof previous === 'object' &&
    previous.text === text &&
    previous.invalid === invalid &&
    previous.disabled === disabled &&
    previous.boundReadOnly === boundReadOnly
  )
    return previous;
  return { text, invalid, disabled, boundReadOnly };
}

function createInputState(
  initial: Inputs,
  setView: (next: InputView) => void,
  setFocused: (focused: boolean) => void
) {
  let props = initial;
  const nativeRef: RefObject<TextInputRef | null> = { current: null };
  let text = initial.value ?? initial.defaultValue ?? '';
  const getValue = () => props.bind?.peek() ?? text;

  let events: Signal<string> | undefined;
  let flags: Flags;
  let view: InputView;
  let stale: InputView;

  function update() {
    if (!props.bind) return false;

    const next = readView(props.bind, flags, view);
    if (next === view) return false;
    view = next;
    // The previous binding may have dispatched this same text.
    setView(stale === next ? undefined : next);
    return true;
  }

  function acceptNativeText(next: string) {
    if (props.bind) {
      if (props.bind.change) props.bind.change(next);
      else props.bind.set(next);
    } else if (props.value === undefined) {
      text = next;
      events?.set(next);
    }
  }

  return {
    defaultValue: initial.defaultValue,
    nativeRef,
    peek: getValue,
    get events() {
      return events;
    },
    subscribe(listener: (value: string) => void) {
      events ??= signal(getValue());
      return events.subscribe(listener);
    },
    sync: update,
    publish(next: string) {
      events?.set(next);
    },
    acceptNativeText,
    commit(
      next: Inputs,
      nextFlags: Flags,
      rendered: InputView,
      snapshot: InputView
    ) {
      if (!next.bind && next === props) return;

      const released =
        (props.bind !== undefined || props.value !== undefined) &&
        next.bind === undefined &&
        next.value === undefined;

      props = next;
      flags = nextFlags;
      stale = snapshot === rendered ? undefined : snapshot;
      view = rendered;
      if (next.bind) update();

      if (next.value !== undefined) text = next.value;
      if (released) {
        text = '';
        nativeRef.current?.clear();
      }
      events?.set(getValue());
    },
    handlers: {
      onChangeText(next: string) {
        acceptNativeText(next);
        props.onChangeText?.(next);
      },
      onFocus(event: FocusEvent) {
        props.bind?.focused?.set(true);
        setFocused(true);
        props.onFocus?.(event);
      },
      onBlur(event: BlurEvent) {
        props.bind?.focused?.set(false);
        setFocused(false);
        props.bind?.blur?.();
        props.onBlur?.(event);
      },
    },
  };
}

function useRoot(
  inputs: Inputs,
  invalid?: InputBinding['invalid'],
  disabled?: InputBinding['disabled'],
  readOnly?: InputBinding['readOnly'],
  binding = inputs.bind
) {
  if (binding && !inputs.bind) {
    const { ref, value, defaultValue, onChangeText, onFocus, onBlur } = inputs;
    inputs = {
      bind: binding,
      ref,
      value,
      defaultValue,
      onChangeText,
      onFocus,
      onBlur,
    };
  }

  assertBindingProps('Input', inputs);

  const { ref, bind } = inputs;

  const [isFocused, setFocused] = useState(false);
  const [snapshot, setView] = useState<InputView>();

  const state = useRef<ReturnType<typeof createInputState> | null>(null);
  if (!state.current) {
    state.current = createInputState(inputs, setView, setFocused);
  }

  const store = state.current;

  const flags = useMemo(
    () =>
      invalid || disabled || readOnly
        ? { invalid, disabled, readOnly }
        : undefined,
    [invalid, disabled, readOnly]
  );

  const view = bind ? readView(bind, flags, snapshot) : undefined;

  useBindingEffect(store, inputs, flags, view, snapshot);

  const focusedBinding = isFocused ? bind : undefined;

  useLayoutEffect(() => {
    const focus = focusedBinding?.focused;
    if (!focus) return;

    focus.set(true);

    return () => focus.set(false);
  }, [focusedBinding]);

  const attach = useCallback(
    (node: TextInputRef | null) => {
      if (!node) return;
      store.nativeRef.current = node;

      const nativeClear = node.clear;
      function clear() {
        nativeClear.call(node);
        store.acceptNativeText('');
      }

      const input = Object.assign(node, createInputMethods(store), { clear });
      const cleanup = typeof ref === 'function' ? ref(input) : undefined;
      if (ref && typeof ref !== 'function') ref.current = input;

      return () => {
        store.nativeRef.current = null;
        if (input.clear === clear) input.clear = nativeClear;
        if (typeof cleanup === 'function') cleanup();
        else if (typeof ref === 'function') ref(null);
        else if (ref) ref.current = null;
      };
    },
    [ref, store]
  );

  return {
    isFocused,
    text: typeof view === 'string' ? view : (view?.text ?? inputs.value),
    invalid: typeof view === 'object' && view.invalid,
    disabled: typeof view === 'object' && view.disabled,
    boundReadOnly: typeof view === 'object' && view.boundReadOnly,
    handlers: store.handlers,
    // Keep the native clear command for mode switches even without a public ref.
    inputRef: ref ? attach : store.nativeRef,
    initialValue: store.defaultValue,
  };
}

/** Observe accepted changes without subscribing the caller to renders. */
function useTextSubscription(
  ref: RefObject<Pick<InputRef, 'subscribe'> | null>,
  { callback, signal: abortSignal }: InputSubscribeOptions
): void {
  const latest = useRef(callback);

  useLayoutEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(
    () =>
      ref.current?.subscribe({
        signal: abortSignal,
        callback: (next, previous) => latest.current(next, previous),
      }),
    [ref, abortSignal]
  );
}

function useInputSubscription(
  ref: RefObject<InputRef | null>,
  options: InputSubscribeOptions
): void {
  useTextSubscription(ref, options);
}

export { useInputSubscription, useRoot, useTextSubscription };
