import { createContext, useContext } from 'react';

/** Field state shared with Label and Description, like heroui-native's FormFieldProvider. */
export interface FormFieldContextValue {
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
  /** Text fields pad their label and description; control fields don't. */
  hasFieldPadding: boolean;
}

export const FormFieldContext = createContext<FormFieldContextValue | undefined>(undefined);

export const useFormField = () => useContext(FormFieldContext);
