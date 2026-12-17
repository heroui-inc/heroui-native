import { useBindingSnapshot } from '@heroui-native/react-store';
import { useMemo } from 'react';
import type { InputBinding } from '../input/input.types';
import type { TextFieldContextValue } from './text-field.types';

type FieldFlags = Pick<InputBinding, 'disabled' | 'invalid' | 'required'>;

// Only eight combinations exist, shared across fields and renders.
const fieldStates: TextFieldContextValue[] = [];

function fieldState(
  isDisabled: boolean,
  isInvalid: boolean,
  isRequired: boolean
) {
  const key = (isDisabled ? 1 : 0) + (isInvalid ? 2 : 0) + (isRequired ? 4 : 0);
  return (fieldStates[key] ??= Object.freeze({
    isDisabled,
    isInvalid,
    isRequired,
  }));
}

function readFlags(flags: FieldFlags) {
  return fieldState(
    flags.disabled?.peek() ?? false,
    flags.invalid?.peek() ?? false,
    flags.required?.peek() ?? false
  );
}

export function useTextFieldState(
  bind: InputBinding | undefined,
  disabled: boolean | undefined,
  invalid: boolean | undefined,
  required: boolean | undefined
) {
  const boundDisabled = disabled === undefined ? bind?.disabled : undefined;
  const boundInvalid = invalid === undefined ? bind?.invalid : undefined;
  const boundRequired = required === undefined ? bind?.required : undefined;

  const flags = useMemo(
    () =>
      boundDisabled || boundInvalid || boundRequired
        ? {
            disabled: boundDisabled,
            invalid: boundInvalid,
            required: boundRequired,
          }
        : undefined,
    [boundDisabled, boundInvalid, boundRequired]
  );

  const state = useBindingSnapshot(flags, readFlags);
  const isDisabled = disabled ?? state?.isDisabled ?? false;
  const isRequired = required ?? state?.isRequired ?? false;
  const isInvalid = invalid ?? state?.isInvalid ?? false;

  return fieldState(isDisabled, isInvalid, isRequired);
}
