import { useBindingSnapshot } from '@heroui-native/react-store';
import { useMemo } from 'react';
import type { FormFieldContextValue } from './form-field-context';

type FlagSource = {
  peek(): boolean;
  subscribe(notify: () => void): { dispose(): void };
};

type FieldFlag = boolean | FlagSource;

type Sources = {
  isDisabled?: FlagSource;
  isInvalid?: FlagSource;
  isRequired?: FlagSource;
  hasFieldPadding?: FlagSource;
};

const states: FormFieldContextValue[] = [];

function fieldState(
  isDisabled: boolean,
  isInvalid: boolean,
  isRequired: boolean,
  hasFieldPadding: boolean
) {
  const key =
    (isDisabled ? 1 : 0) +
    (isInvalid ? 2 : 0) +
    (isRequired ? 4 : 0) +
    (hasFieldPadding ? 8 : 0);

  return (states[key] ??= Object.freeze(
    hasFieldPadding
      ? { isDisabled, isInvalid, isRequired, hasFieldPadding }
      : { isDisabled, isInvalid, isRequired }
  ));
}

function readFlags(sources: Sources) {
  return fieldState(
    sources.isDisabled?.peek() ?? false,
    sources.isInvalid?.peek() ?? false,
    sources.isRequired?.peek() ?? false,
    sources.hasFieldPadding?.peek() ?? false
  );
}

/** Observe each flag once at the field boundary. Parts consume independent booleans. */
export function useFieldState(
  disabled: FieldFlag = false,
  invalid: FieldFlag = false,
  required: FieldFlag = false,
  padding: FieldFlag = false
) {
  const isDisabled = typeof disabled === 'boolean' ? undefined : disabled;
  const isInvalid = typeof invalid === 'boolean' ? undefined : invalid;
  const isRequired = typeof required === 'boolean' ? undefined : required;
  const hasFieldPadding = typeof padding === 'boolean' ? undefined : padding;

  const sources = useMemo(
    () =>
      isDisabled || isInvalid || isRequired || hasFieldPadding
        ? { isDisabled, isInvalid, isRequired, hasFieldPadding }
        : undefined,
    [isDisabled, isInvalid, isRequired, hasFieldPadding]
  );

  const state = useBindingSnapshot(sources, readFlags);

  return fieldState(
    disabled === true || !!state?.isDisabled,
    invalid === true || !!state?.isInvalid,
    required === true || !!state?.isRequired,
    padding === true || !!state?.hasFieldPadding
  );
}
