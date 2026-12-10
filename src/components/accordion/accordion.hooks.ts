import { useMemo } from 'react';
import * as AccordionPrimitive from '../../primitives/accordion';
import type {
  AccordionItemContextValue,
  AccordionStyleConfig,
} from './accordion.types';

/**
 * Item hooks of the styled Accordion. Depends on React only, so Jest loads
 * it without the styled components.
 */

/**
 * The styled settings (variant, layout transition, separator) of the item's
 * Accordion, read from the item context: no extra subscription or context
 * per part. Internal: the public `useAccordionItem` returns plain values.
 */
export function useAccordionStyleConfig(): AccordionStyleConfig {
  return AccordionPrimitive.useItemContext().config
    .extra as AccordionStyleConfig;
}

/**
 * State of the enclosing `Accordion.Item`. Returns plain values only: the
 * store settings the parts read (`config`) stay internal.
 */
export function useAccordionItem(): AccordionItemContextValue {
  const { value, nativeID, isExpanded, isDisabled, config } =
    AccordionPrimitive.useItemContext();
  const { variant } = config.extra as AccordionStyleConfig;

  return useMemo(
    () => ({ value, nativeID, isExpanded, isDisabled, variant }),
    [value, nativeID, isExpanded, isDisabled, variant]
  );
}
