import { createContext, useContext } from 'react';
import type { AccordionContextValue, AccordionItemContextValue } from './accordion.types';

export const AccordionContext = createContext<AccordionContextValue | undefined>(undefined);

/** The enclosing Accordion's state. Throws outside one. */
export function useAccordion() {
  const context = useContext(AccordionContext);
  if (context === undefined) throw new Error('Accordion compound components must be rendered inside Accordion');
  return context;
}

export const AccordionItemContext = createContext<AccordionItemContextValue | undefined>(undefined);

/** The enclosing Accordion.Item's state. Throws outside one. */
export function useAccordionItem() {
  const context = useContext(AccordionItemContext);
  if (context === undefined) throw new Error('Accordion.Trigger, Indicator and Content must be rendered inside Accordion.Item');
  return context;
}
