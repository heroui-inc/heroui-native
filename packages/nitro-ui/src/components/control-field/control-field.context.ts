import { createContext, useContext } from 'react';

export interface ControlFieldContextValue {
  isSelected: boolean | undefined;
  onSelectedChange: ((isSelected: boolean) => void) | undefined;
  isDisabled: boolean;
  isInvalid: boolean;
  /**
   * Press-in/out of the whole field, for the indicator's press feedback (heroui-native shares an
   * `isPressed` shared value). Returns the unsubscribe function.
   */
  subscribePressed: (listener: (pressed: boolean) => void) => () => void;
}

export const ControlFieldContext = createContext<ControlFieldContextValue | undefined>(undefined);

export const useControlField = () => useContext(ControlFieldContext);
