import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  useRootState as useInputOTP,
  type RootRef as InputOTPRef,
  type InputOTPSubscribeOptions,
} from '../../primitives/input-otp';

import { createContext } from '../../helpers/internal/utils';
import type { InputOTPSlotContextValue } from './input-otp.types';

const [InputOTPSlotProvider, useInputOTPSlot] =
  createContext<InputOTPSlotContextValue>({
    name: 'InputOTPSlotContext',
  });

/** Observe accepted changes without subscribing the caller to renders. */
function useInputOTPSubscription(
  ref: RefObject<InputOTPRef | null>,
  options: InputOTPSubscribeOptions
): void {
  const { callback, signal } = options;
  const latest = useRef(callback);

  useLayoutEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(
    () =>
      ref.current?.subscribe({
        signal,
        callback: (next, previous) => latest.current(next, previous),
      }),
    [ref, signal]
  );
}

export {
  InputOTPSlotProvider,
  useInputOTP,
  useInputOTPSlot,
  useInputOTPSubscription,
};
