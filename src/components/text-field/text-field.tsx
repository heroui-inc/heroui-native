import { useBindingSnapshot } from '@heroui-native/react-store';
import { forwardRef, useMemo } from 'react';
import { View } from 'react-native';
import {
  AnimationSettingsProvider,
  FormFieldProvider,
} from '../../helpers/internal/contexts';
import { useMotionRootDisabled } from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext, toDataAttributes } from '../../helpers/internal/utils';
import type { InputBinding } from '../input/input.types';
import { DISPLAY_NAME } from './text-field.constants';
import { textFieldClassNames } from './text-field.styles';
import type {
  TextFieldContextValue,
  TextFieldRootProps,
} from './text-field.types';

const [TextFieldProvider, useTextField] = createContext<TextFieldContextValue>({
  name: 'TextFieldContext',
  strict: false,
});

// --------------------------------------------------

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

const TextFieldRoot = forwardRef<ViewRef, TextFieldRootProps>((props, ref) => {
  const {
    children,
    className,
    bind,
    isDisabled: disabled,
    isInvalid: invalid,
    isRequired: required,
    animation,
    ...restProps
  } = props;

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

  const rootClassName = textFieldClassNames.root({ className });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const contextValue = fieldState(isDisabled, isInvalid, isRequired);

  const formFieldContextValue = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <FormFieldProvider bind={bind} value={formFieldContextValue}>
        <TextFieldProvider value={contextValue}>
          <View
            ref={ref}
            className={rootClassName}
            {...restProps}
            {...toDataAttributes({
              disabled: isDisabled,
              invalid: isInvalid,
              required: isRequired,
            })}
          >
            {children}
          </View>
        </TextFieldProvider>
      </FormFieldProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

TextFieldRoot.displayName = DISPLAY_NAME.ROOT;

/**
 * TextField component - Main container that provides gap-1 spacing between children.
 * Handles disabled state and validation state for the entire field. Carries
 * `data-disabled`, `data-invalid` and `data-required`.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/text-field
 */
const TextField = TextFieldRoot;

export default TextField;
export { useTextField };
