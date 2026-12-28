// Component exports
export { default as SearchField } from './search-field';
export {
  useSearchField,
  useSearchFieldSubscription,
} from './search-field.hooks';

// ClassNames export for external reuse
export { searchFieldClassNames } from './search-field.styles';

// Type exports (named exports for better tree-shaking)
export type {
  SearchFieldClearButtonIconProps,
  SearchFieldClearButtonProps,
  SearchFieldContextType,
  SearchFieldGroupProps,
  SearchFieldInputProps,
  SearchFieldProps,
  SearchFieldRef,
  SearchFieldSearchIconIconProps,
  SearchFieldSearchIconProps,
  SearchFieldSubscribeOptions,
} from './search-field.types';
