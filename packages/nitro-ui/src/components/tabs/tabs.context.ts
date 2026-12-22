import { createContext, useContext } from 'react';
import type { TabsContextValue, TabsTriggerRenderProps } from './tabs.types';

export const TabsContext = createContext<TabsContextValue | undefined>(undefined);

/** The enclosing Tabs' state. Throws outside one. */
export function useTabs() {
  const context = useContext(TabsContext);
  if (context === undefined) {
    throw new Error('Tabs compound components cannot be rendered outside the Tabs component');
  }
  return context;
}

export const TabsTriggerContext = createContext<TabsTriggerRenderProps | undefined>(undefined);

/** The enclosing Tabs.Trigger's state. Throws outside one. */
export function useTabsTrigger() {
  const context = useContext(TabsTriggerContext);
  if (context === undefined) {
    throw new Error('Tabs.Label must be rendered inside Tabs.Trigger');
  }
  return context;
}
