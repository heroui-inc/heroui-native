// This project uses code from WorkOS/Radix Primitives.
// The code is licensed under the MIT License.
// https://github.com/radix-ui/primitives/tree/main

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

/**
 * Parameters for the useControllableState hook
 */
type UseControllableStateParams<T> = {
  /** The controlled value prop */
  prop?: T | undefined;
  /** The default value for uncontrolled mode */
  defaultProp?: T | undefined;
  /** Callback fired when the value changes */
  onChange?: (state: T) => void;
};

/**
 * Function type for state setter callbacks
 */
type SetStateFn<T> = (prevState?: T) => T;

/**
 * A hook that supports both controlled and uncontrolled state.
 * When a value prop is provided, the component is controlled.
 * When no value prop is provided, the component manages its own state.
 *
 * @param params - Configuration object with prop, defaultProp, and onChange
 * @returns A tuple of [value, setValue] similar to useState
 */
function useControllableState<T>({
  prop,
  defaultProp,
  onChange = () => {},
}: UseControllableStateParams<T>) {
  const [uncontrolledProp, setUncontrolledProp, resetUncontrolledProp] =
    useUncontrolledState({
      defaultProp,
      onChange,
    });
  const isControlled = prop !== undefined;
  const value = isControlled ? prop : uncontrolledProp;
  const handleChange = useCallbackRef(onChange);

  /**
   * When the component transitions from controlled (prop !== undefined)
   * back to uncontrolled (prop === undefined), the internal uncontrolled
   * state may hold a stale value from a previous selection. Reset it so
   * the component correctly reflects the "no value" state. The owner of the
   * prop made this change, so it is not reported through `onChange`.
   */
  const prevPropRef = useRef(prop);
  useLayoutEffect(() => {
    const wasControlled = prevPropRef.current !== undefined;
    if (wasControlled && prop === undefined) {
      resetUncontrolledProp();
    }
    prevPropRef.current = prop;
  }, [prop, resetUncontrolledProp]);

  const setValue: React.Dispatch<React.SetStateAction<T | undefined>> =
    useCallback(
      (nextValue) => {
        if (isControlled) {
          const setter = nextValue as SetStateFn<T>;
          const val =
            typeof nextValue === 'function' ? setter(prop) : nextValue;
          if (val !== prop) handleChange(val as T);
        } else {
          setUncontrolledProp(nextValue);
        }
      },
      [isControlled, prop, setUncontrolledProp, handleChange]
    );

  return [value, setValue] as const;
}

/**
 * Internal hook for managing uncontrolled state with change callbacks
 */
function useUncontrolledState<T>({
  defaultProp,
  onChange,
}: Omit<UseControllableStateParams<T>, 'prop'>) {
  const [value, setValue] = useState<T | undefined>(defaultProp);
  const prevValueRef = useRef(value);
  const handleChange = useCallbackRef(onChange);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      handleChange(value as T);
      prevValueRef.current = value;
    }
  }, [value, prevValueRef, handleChange]);

  /** Clears the value without calling `onChange` */
  const reset = useCallback(() => {
    prevValueRef.current = undefined;
    setValue(undefined);
  }, []);

  return [value, setValue, reset] as const;
}

/**
 * A custom hook that converts a callback to a ref to avoid triggering re-renders when passed as a
 * prop or avoid re-executing effects when passed as a dependency
 */
function useCallbackRef<T extends (...args: any[]) => any>(
  callback: T | undefined
): T {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  });

  // https://github.com/facebook/react/issues/19240
  return useMemo(() => ((...args) => callbackRef.current?.(...args)) as T, []);
}

export { useControllableState };
