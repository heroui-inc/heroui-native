import { createContext, useContext } from 'react';
import type { ToastGlobalConfig } from './types';

/** `ToastProvider` `defaultProps`, for `Toast` and the default toast */
export const ToastConfigContext = createContext<ToastGlobalConfig | undefined>(undefined);

export const useToastConfig = () => useContext(ToastConfigContext);
