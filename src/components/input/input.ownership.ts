import { signal, type Signal } from '@heroui-native/signals';
import type { RefObject } from 'react';
import type { BlurEvent, FocusEvent } from 'react-native';
import type { TextInputRef } from '../../helpers/internal/types';
import { BoundInput, type Flags, type InputView } from './input.binding';
import { ReactInput } from './input.react';
import type { InputPropsWithNativeRef } from './input.types';

export type Inputs = Pick<
  InputPropsWithNativeRef,
  | 'bind'
  | 'value'
  | 'defaultValue'
  | 'ref'
  | 'onChangeText'
  | 'onFocus'
  | 'onBlur'
>;

// Event handlers and imperative listeners follow the committed owner.
export function createInputState(
  initial: Inputs,
  setView: (next: InputView) => void,
  setFocused: (focused: boolean) => void
) {
  const nativeRef: RefObject<TextInputRef | null> = { current: null };
  let events: Signal<string> | undefined;
  let props = initial;
  let owner = initial.bind
    ? new BoundInput(initial.bind, setView)
    : new ReactInput(initial.value, initial.defaultValue);

  function publish(next: string) {
    events?.set(next);
  }

  function acceptNativeText(next: string) {
    owner.change(next, publish);
  }

  return {
    defaultValue: initial.defaultValue,
    nativeRef,
    acceptNativeText,
    publish,
    peek: () => owner.peek(),
    get events() {
      return events;
    },
    subscribe(listener: (value: string) => void) {
      events ??= signal(owner.peek());
      return events.subscribe(listener);
    },
    sync() {
      return owner instanceof BoundInput && owner.sync();
    },
    commit(
      next: Inputs,
      flags: Flags,
      rendered: InputView,
      snapshot: InputView
    ) {
      if (!next.bind && next === props) return;

      props = next;

      if (next.bind) {
        if (!(owner instanceof BoundInput)) {
          owner = new BoundInput(next.bind, setView);
        }
        owner.commit(next.bind, flags, rendered, snapshot);
      } else if (owner instanceof ReactInput) {
        if (owner.commit(next.value)) nativeRef.current?.clear();
      } else {
        owner = new ReactInput(next.value);
        if (next.value === undefined) nativeRef.current?.clear();
      }

      events?.set(owner.peek());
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
