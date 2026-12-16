import { createContext, use, type ReactNode } from 'react';

export interface FormFieldContextValue {
  isRequired: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
  hasFieldPadding: boolean;
}

const RequiredContext = createContext(false);
const DisabledContext = createContext(false);
const InvalidContext = createContext(false);
const FieldPaddingContext = createContext(false);

const contexts = {
  isRequired: RequiredContext,
  isDisabled: DisabledContext,
  isInvalid: InvalidContext,
  hasFieldPadding: FieldPaddingContext,
};

export function FormFieldProvider({
  value,
  children,
}: {
  value: FormFieldContextValue;
  children: ReactNode;
}) {
  return (
    <RequiredContext value={value.isRequired}>
      <DisabledContext value={value.isDisabled}>
        <InvalidContext value={value.isInvalid}>
          <FieldPaddingContext value={value.hasFieldPadding}>
            {children}
          </FieldPaddingContext>
        </InvalidContext>
      </DisabledContext>
    </RequiredContext>
  );
}

export function useFormField(
  key: keyof FormFieldContextValue,
  override?: boolean
) {
  return override ?? use(contexts[key]);
}
