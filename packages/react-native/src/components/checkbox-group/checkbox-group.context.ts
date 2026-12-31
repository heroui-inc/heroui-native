import { createContext } from '../../helpers/internal/utils';
import type { CheckboxGroupItemContextValue } from './checkbox-group.types';

/**
 * CheckboxGroupItem context provider and hook
 * Extracted to separate file to avoid circular dependencies with Label component
 */
const [CheckboxGroupItemProvider, useCheckboxGroupItem] =
  createContext<CheckboxGroupItemContextValue>({
    name: 'CheckboxGroupItemContext',
    strict: false,
  });

export { CheckboxGroupItemProvider, useCheckboxGroupItem };
