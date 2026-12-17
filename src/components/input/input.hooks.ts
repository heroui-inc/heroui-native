import { useBindingEffect } from '@heroui-native/react-store';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { useFieldBinding, useFormField } from '../../helpers/internal/contexts';
import type { TextInputRef } from '../../helpers/internal/types';
import { assertBindingProps } from '../../helpers/internal/utils';
import { readView, type InputView } from './input.binding';
import { createInputState, type Inputs } from './input.ownership';
import type { InputRef, InputSubscribeOptions } from './input.types';
import { createInputMethods } from './input.utils';

function resolveInputs(props: Inputs, bind: Inputs['bind']): Inputs {
  if (!bind || props.bind) return props;

  const { ref, value, defaultValue, onChangeText, onFocus, onBlur } = props;
  return { bind, ref, value, defaultValue, onChangeText, onFocus, onBlur };
}

function useRoot(
  props: Inputs & { editable?: boolean },
  localBind = props.bind,
  localInvalid?: boolean,
  localDisabled?: boolean,
  readOnly?: boolean
) {
  const parent = useFieldBinding();
  const bind = localBind ?? parent;
  const inheritedInvalid = useFormField('isInvalid', localInvalid);
  const inheritedDisabled = useFormField('isDisabled', localDisabled);

  const inputs = resolveInputs(props, bind);
  assertBindingProps('Input', inputs);

  const { ref } = props;

  const [isFocused, setFocused] = useState(false);
  const [snapshot, setView] = useState<InputView>();

  const state = useRef<ReturnType<typeof createInputState> | null>(null);
  if (!state.current) {
    state.current = createInputState(inputs, setView, setFocused);
  }

  const store = state.current;

  // TextField already observes inherited flags. Explicit overrides skip the source.
  const direct = localBind !== parent ? localBind : undefined;
  const invalid =
    localInvalid === undefined && !inheritedInvalid
      ? direct?.invalid
      : undefined;
  const disabled =
    localDisabled === undefined && !inheritedDisabled
      ? direct?.disabled
      : undefined;
  const boundReadOnly =
    props.editable === undefined && readOnly === undefined
      ? bind?.readOnly
      : undefined;

  const flags = useMemo(
    () =>
      invalid || disabled || boundReadOnly
        ? { invalid, disabled, readOnly: boundReadOnly }
        : undefined,
    [invalid, disabled, boundReadOnly]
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
    (node: TextInputRef | null) => attachInputRef(node, ref, store),
    [ref, store]
  );

  const metadata = typeof view === 'object' ? view : undefined;
  const isDisabled = inheritedDisabled || !!metadata?.disabled;
  const isInvalid = inheritedInvalid || !!metadata?.invalid;
  const isReadOnly =
    !isDisabled &&
    (readOnly === true ||
      props.editable === false ||
      !!metadata?.boundReadOnly);

  return {
    isFocused,
    text: typeof view === 'string' ? view : (view?.text ?? inputs.value),
    isInvalid,
    isDisabled,
    isReadOnly,
    handlers: store.handlers,
    inputRef: ref ? attach : store.nativeRef,
    initialValue: store.defaultValue,
  };
}

function attachInputRef(
  node: TextInputRef | null,
  ref: Inputs['ref'],
  store: ReturnType<typeof createInputState>
) {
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
