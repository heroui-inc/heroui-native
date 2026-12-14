import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import * as AccordionPrimitive from '../../primitives/accordion';
import type {
  AccordionItemContextValue,
  AccordionRootRef,
  AccordionStyleConfig,
  AccordionSubscribeOptions,
} from './accordion.types';

export const useAccordion = AccordionPrimitive.useRootContext;

export function useAccordionStyleConfig(): AccordionStyleConfig {
  return AccordionPrimitive.useItemContext().config
    .extra as AccordionStyleConfig;
}

/**
 * State of the enclosing `Accordion.Item`. Returns plain values only: the
 * store settings the parts read (`config`) stay internal.
 */
export function useAccordionItem(): AccordionItemContextValue {
  const { value, nativeID, isExpanded, isDisabled, config } =
    AccordionPrimitive.useItemContext();
  const { variant } = config.extra as AccordionStyleConfig;

  return useMemo(
    () => ({ value, nativeID, isExpanded, isDisabled, variant }),
    [value, nativeID, isExpanded, isDisabled, variant]
  );
}

/**
 * Listens to the expanded item(s) of an Accordion through its ref, without
 * re-rendering the calling component. Subscribes after mount and
 * unsubscribes on unmount; an inline `callback` does not resubscribe.
 *
 * @example
 * const ref = useRef<AccordionRootRef>(null);
 * useAccordionSubscription(ref, {
 *   callback: (value, previousValue) => analytics.track(value),
 * });
 * return <Accordion ref={ref}>…</Accordion>;
 */
export function useAccordionSubscription(
  ref: RefObject<AccordionRootRef | null>,
  options: AccordionSubscribeOptions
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
