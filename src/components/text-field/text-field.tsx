import { useBindingValue } from '@heroui-native/react-store';
import { forwardRef, useMemo } from 'react';
import { View } from 'react-native';
import {
  AnimationSettingsProvider,
  FormFieldProvider,
} from '../../helpers/internal/contexts';
import { useMotionRootDisabled } from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext, toDataAttributes } from '../../helpers/internal/utils';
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

  const boundDisabled = useBindingValue(
    disabled === undefined ? bind?.disabled : undefined
  );
  const boundInvalid = useBindingValue(
    invalid === undefined ? bind?.invalid : undefined
  );
  const boundRequired = useBindingValue(
    required === undefined ? bind?.required : undefined
  );
  const isDisabled = disabled ?? boundDisabled ?? false;
  const isRequired = required ?? boundRequired ?? false;
  const isInvalid = invalid ?? boundInvalid ?? false;

  const rootClassName = textFieldClassNames.root({ className });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const contextValue = useMemo(
    () => ({ isDisabled, isInvalid, isRequired }),
    [isDisabled, isInvalid, isRequired]
  );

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
