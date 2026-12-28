import { createContext, useContext } from 'react';
import type { SubMenuContextValue } from './sub-menu.types';

export const SubMenuContext = createContext<SubMenuContextValue | undefined>(undefined);

/** The enclosing SubMenu's state. Throws outside one. */
export function useSubMenu() {
  const context = useContext(SubMenuContext);
  if (!context) throw new Error('SubMenu parts must be rendered inside SubMenu');
  return context;
}
