import { forwardRef } from 'react';
import { View } from 'react-native';
import {
  AnimationSettingsProvider,
  FormFieldProvider,
  useFieldState,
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

  const contextValue = useFieldState(
    disabled ?? bind?.disabled,
    invalid ?? bind?.invalid,
    required ?? bind?.required
  );

  const { isDisabled, isInvalid, isRequired } = contextValue;

  const rootClassName = textFieldClassNames.root({ className });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  return (
    <AnimationSettingsProvider value={{ isAllAnimationsDisabled }}>
      <FormFieldProvider bind={bind} value={contextValue}>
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
