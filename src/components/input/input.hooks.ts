import { batch, signal } from '@heroui-native/store-core';
import { usePropStore } from '@heroui-native/store-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import type { BlurEvent, FocusEvent } from 'react-native';
import type { TextInputRef } from '../../helpers/internal/types';
import type {
  InputPropsWithNativeRef,
  InputRef,
  InputSubscribeOptions,
} from './input.types';

function useRoot({
  ref,
  value,
  defaultValue,
  onChangeText,
  onFocus,
  onBlur,
}: InputPropsWithNativeRef) {
  const nativeRef = useRef<TextInputRef | null>(null);
  // Only this field renders its focus state. Text subscriptions stay independent.
  const [isFocused, setFocused] = useState(false);

  const store = usePropStore(
    { value, onChangeText, onFocus, onBlur },
    (initial) => {
      const props = {
        value: signal(initial.value),
        onChangeText: signal(initial.onChangeText),
        onFocus: signal(initial.onFocus),
        onBlur: signal(initial.onBlur),
      };

      const accepted = signal(initial.value ?? defaultValue ?? '');

      props.value.subscribe((next) => {
        // Removing a controlled value leaves the old native text on screen.
        if (next === undefined) nativeRef.current?.clear();
        accepted.set(next ?? '');
      });

      function acceptNativeText(text: string) {
        if (props.value.peek() === undefined) accepted.set(text);
      }

      const handlers = {
        onChangeText(text: string) {
          acceptNativeText(text);
          props.onChangeText.peek()?.(text);
        },
        onFocus(event: FocusEvent) {
          setFocused(true);
          props.onFocus.peek()?.(event);
        },
        onBlur(event: BlurEvent) {
          setFocused(false);
          props.onBlur.peek()?.(event);
        },
      };

      const methods = {
        getValue: () => accepted.peek(),
        subscribe({ callback, signal: abortSignal }: InputSubscribeOptions) {
          if (abortSignal?.aborted) return () => {};

          let previous = accepted.peek();
          const subscription = accepted.subscribe((next) => {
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

      return {
        props,
        store: { handlers, methods, acceptNativeText, defaultValue },
      };
    },
    batch
  );

  const attach = useCallback(
    (node: TextInputRef | null) => {
      if (!node) return;
      nativeRef.current = node;

      // React Native reinstalls clear() when its event count changes. Wrap
      // the current command on attachment, keeping its receiver and identity.
      const nativeClear = node.clear;
      function clear() {
        nativeClear.call(node);
        store.acceptNativeText('');
      }

      const input = Object.assign(node, store.methods, { clear });
      const cleanup = typeof ref === 'function' ? ref(input) : undefined;
      if (ref && typeof ref !== 'function') ref.current = input;

      return () => {
        nativeRef.current = null;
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
    handlers: store.handlers,
    // Keep the native clear command for mode switches even without a public ref.
    inputRef: ref ? attach : nativeRef,
    initialValue: store.defaultValue,
  };
}

/** Observe accepted changes without subscribing the caller to renders. */
function useInputSubscription(
  ref: RefObject<InputRef | null>,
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

export { useInputSubscription, useRoot };
