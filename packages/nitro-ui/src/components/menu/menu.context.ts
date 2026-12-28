import { createContext, useContext } from 'react';
import { usePopover } from '../popover/popover';
import type { MenuContextValue, MenuGroupContextValue, MenuItemContextValue } from './menu.types';

export const MenuContext = createContext<MenuContextValue | undefined>(undefined);

/** The enclosing Menu's open state and sub-menu bookkeeping. Throws outside one. */
export function useMenu() {
  const context = useContext(MenuContext);
  if (!context) throw new Error('Menu compound components must be rendered inside Menu');
  return { ...usePopover(), ...context };
}

export const MenuGroupContext = createContext<MenuGroupContextValue | undefined>(undefined);

export const MenuItemContext = createContext<MenuItemContextValue | undefined>(undefined);

/** The enclosing Menu.Item's state. Throws outside one. */
export function useMenuItem() {
  const context = useContext(MenuItemContext);
  if (!context) throw new Error('Menu.Item parts must be rendered inside Menu.Item');
  return context;
}
