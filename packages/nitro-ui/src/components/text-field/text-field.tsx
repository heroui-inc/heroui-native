import { createContext, useContext, useMemo } from 'react';
import { View } from 'nitro-ui-renderer';
import { FormFieldContext } from '../../helpers/internal/contexts';
import { DISPLAY_NAME } from './text-field.constants';
import { textFieldClassNames } from './text-field.styles';
import type { TextFieldContextValue, TextFieldRootProps } from './text-field.types';

const TextFieldContext = createContext<TextFieldContextValue | undefined>(undefined);

/** The enclosing TextField's state, or undefined outside one. */
export const useTextField = () => useContext(TextFieldContext);

/**
 * TextField - the container for a Label, Input, Description and FieldError. It shares its
 * disabled, invalid and required state with them, like heroui-native's TextField.
 */
function TextFieldRoot({
  children,
  className,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  ...rest
}: TextFieldRootProps) {
  const contextValue = useMemo(() => ({ isDisabled, isInvalid, isRequired }), [isDisabled, isInvalid, isRequired]);
  const formField = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );
  return (
    <FormFieldContext.Provider value={formField}>
      <TextFieldContext.Provider value={contextValue}>
        <View className={textFieldClassNames.root({ className })} {...rest}>
          {children}
        </View>
      </TextFieldContext.Provider>
    </FormFieldContext.Provider>
  );
}

TextFieldRoot.displayName = DISPLAY_NAME.ROOT;

const TextField = TextFieldRoot;

export default TextField;
