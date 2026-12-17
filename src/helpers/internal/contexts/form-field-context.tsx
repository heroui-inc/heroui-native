import { createContext, use, type ReactNode } from 'react';
import type { InputBinding } from '../../../components/input/input.types';

const BindingContext = createContext<InputBinding | undefined>(undefined);

export function useFieldBinding() {
  return use(BindingContext);
}

export interface FormFieldContextValue {
  isRequired: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
  hasFieldPadding?: boolean;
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
  bind,
  children,
}: {
  value: FormFieldContextValue;
  bind?: InputBinding;
  children: ReactNode;
}) {
  return (
    <BindingContext value={bind}>
      <RequiredContext value={value.isRequired}>
        <DisabledContext value={value.isDisabled}>
          <InvalidContext value={value.isInvalid}>
            <FieldPaddingContext value={value.hasFieldPadding ?? false}>
              {children}
            </FieldPaddingContext>
          </InvalidContext>
        </DisabledContext>
      </RequiredContext>
    </BindingContext>
  );
}

export function useFormField(
  key: keyof FormFieldContextValue,
  override?: boolean
) {
  return override ?? use(contexts[key]);
}
