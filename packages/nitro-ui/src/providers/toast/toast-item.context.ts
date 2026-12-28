import { createContext, useContext } from 'react';
import type { ToastItemView } from 'heroui-nitro-toast';

/** The native view a toast's content renders into, for `Toast` to configure. */
export const ToastItemContext = createContext<ToastItemView | undefined>(undefined);

export const useToastItemView = () => useContext(ToastItemContext);
