import { createContext, useContext } from 'react';
import type { RadioGroupContextValue, RadioGroupItemContextValue } from './radio-group.types';

export const RadioGroupContext = createContext<RadioGroupContextValue | undefined>(undefined);

/** The enclosing RadioGroup's state. Throws outside one. */
export function useRadioGroup() {
  const context = useContext(RadioGroupContext);
  if (context === undefined) {
    throw new Error('RadioGroup compound components cannot be rendered outside the RadioGroup component');
  }
  return context;
}

export const RadioGroupItemContext = createContext<RadioGroupItemContextValue | undefined>(undefined);

/** The enclosing RadioGroup.Item's state, or undefined outside one (a standalone Radio). */
export const useRadioGroupItem = () => useContext(RadioGroupItemContext);
