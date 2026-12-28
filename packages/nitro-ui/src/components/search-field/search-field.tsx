import { Children, createContext, isValidElement, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, View, type TextInputRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import search from '../../assets/search.svg';
import { CloseIcon } from '../../helpers/internal/components';
import { FormFieldContext } from '../../helpers/internal/contexts';
import { useMergedRef } from '../../helpers/internal/hooks';
import Button from '../button/button';
import Input from '../input/input';
import { DISPLAY_NAME } from './search-field.constants';
import { searchFieldClassNames } from './search-field.styles';
import type {
  SearchFieldClearButtonProps,
  SearchFieldContextValue,
  SearchFieldGroupProps,
  SearchFieldInputProps,
  SearchFieldProps,
  SearchFieldSearchIconProps,
  SearchFieldSlotsContextValue,
} from './search-field.types';

const SearchFieldContext = createContext<SearchFieldContextValue | undefined>(undefined);
const SearchFieldSlotsContext = createContext<SearchFieldSlotsContextValue | undefined>(undefined);

/** The enclosing SearchField's state, or undefined outside one. */
export const useSearchField = () => useContext(SearchFieldContext);

/**
 * Registers an optional part (SearchIcon, ClearButton) while it's mounted, so the Input keeps its
 * padding for it, also while ClearButton hides itself with an empty value.
 */
function useRegisterSlot(setPresent: ((isPresent: boolean) => void) | undefined) {
  useLayoutEffect(() => {
    if (setPresent === undefined) return undefined;
    setPresent(true);
    return () => setPresent(false);
  }, [setPresent]);
}

// --------------------------------------------------

function SearchFieldRoot({
  children,
  className,
  value,
  onChange,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  animation: _animation,
  ...rest
}: SearchFieldProps) {
  const [hasSearchIcon, setHasSearchIcon] = useState(false);
  const [hasClearButton, setHasClearButton] = useState(false);
  const input = useRef<TextInputRef | null>(null);

  const contextValue = useMemo<SearchFieldContextValue>(
    () => ({ value, onChange, isDisabled, isInvalid, isRequired }),
    [value, onChange, isDisabled, isInvalid, isRequired]
  );
  const slotsValue = useMemo<SearchFieldSlotsContextValue>(
    () => ({ hasSearchIcon, hasClearButton, setHasSearchIcon, setHasClearButton, input }),
    [hasSearchIcon, hasClearButton]
  );
  const formField = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );

  return (
    <SearchFieldContext.Provider value={contextValue}>
      <SearchFieldSlotsContext.Provider value={slotsValue}>
        <FormFieldContext.Provider value={formField}>
          <View className={searchFieldClassNames.root({ className })} {...rest}>
            {children}
          </View>
        </FormFieldContext.Provider>
      </SearchFieldSlotsContext.Provider>
    </SearchFieldContext.Provider>
  );
}

// --------------------------------------------------

function SearchFieldGroup({ children, className, ...rest }: SearchFieldGroupProps) {
  // The icon and the clear button draw over the Input; NitroUI has no z-index, so they render after it.
  const items = Children.toArray(children);
  const isInput = (child: (typeof items)[number]) => isValidElement(child) && child.type === SearchFieldInput;
  return (
    <View className={searchFieldClassNames.group({ className })} {...rest}>
      {[...items.filter(isInput), ...items.filter((child) => !isInput(child))]}
    </View>
  );
}

// --------------------------------------------------

function SearchFieldSearchIcon({ children, className, iconProps, ...rest }: SearchFieldSearchIconProps) {
  const slots = useContext(SearchFieldSlotsContext);
  useRegisterSlot(slots?.setHasSearchIcon);
  const muted = useCSSVariable('--color-muted');
  const size = iconProps?.size ?? 16;
  const tintColor = iconProps?.color ?? (typeof muted === 'string' ? muted : undefined);

  return (
    <View className={searchFieldClassNames.searchIcon({ className })} isUserInteractionEnabled={false} {...rest}>
      {children ?? <Image image={search} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />}
    </View>
  );
}

// --------------------------------------------------

function SearchFieldInput({
  ref,
  className,
  placeholder = 'Search...',
  enterKeyHint = 'search',
  defaultValue,
  onTextChanged,
  ...rest
}: SearchFieldInputProps) {
  const searchField = useSearchField();
  const slots = useContext(SearchFieldSlotsContext);
  const input = useRef<TextInputRef>(null);
  const mergedRef = useMergedRef(input, ref, slots?.input);

  // NitroUI's input owns its text: a controlled `value` is written into it when they differ.
  const value = searchField?.value;
  useLayoutEffect(() => {
    const current = input.current;
    if (value === undefined || current === null || current.text === value) return;
    current.setText(value);
  }, [value]);

  return (
    <Input
      ref={mergedRef}
      className={searchFieldClassNames.input({
        hasSearchIcon: slots?.hasSearchIcon ?? false,
        hasClearButton: slots?.hasClearButton ?? false,
        className,
      })}
      placeholder={placeholder}
      enterKeyHint={enterKeyHint}
      defaultValue={value ?? defaultValue}
      onTextChanged={(change) => {
        searchField?.onChange?.(change.text);
        onTextChanged?.(change);
      }}
      {...rest}
    />
  );
}

// --------------------------------------------------

function SearchFieldClearButton({ iconProps, className, children, onPress, ...rest }: SearchFieldClearButtonProps) {
  const searchField = useSearchField();
  const slots = useContext(SearchFieldSlotsContext);
  useRegisterSlot(slots?.setHasClearButton);
  const muted = useCSSVariable('--color-muted');

  if (searchField?.value !== undefined && searchField.value.length === 0) return null;

  return (
    <Button
      variant="tertiary"
      size="sm"
      isIconOnly
      className={searchFieldClassNames.clearButton({ className })}
      onPress={() => {
        slots?.input.current?.setText('');
        searchField?.onChange?.('');
        onPress?.();
      }}
      {...rest}
    >
      {children ?? (
        <CloseIcon
          size={iconProps?.size ?? 14}
          color={iconProps?.color ?? (typeof muted === 'string' ? muted : undefined)}
        />
      )}
    </Button>
  );
}

// --------------------------------------------------

SearchFieldRoot.displayName = DISPLAY_NAME.SEARCH_FIELD;
SearchFieldGroup.displayName = DISPLAY_NAME.SEARCH_FIELD_GROUP;
SearchFieldSearchIcon.displayName = DISPLAY_NAME.SEARCH_FIELD_SEARCH_ICON;
SearchFieldInput.displayName = DISPLAY_NAME.SEARCH_FIELD_INPUT;
SearchFieldClearButton.displayName = DISPLAY_NAME.SEARCH_FIELD_CLEAR_BUTTON;

/**
 * Compound SearchField component, like heroui-native's.
 *
 * @component SearchField - Root: `value`, `onChange`, `isDisabled`, `isInvalid`, `isRequired`.
 * @component SearchField.Group - Row for the input, the search icon and the clear button.
 * @component SearchField.SearchIcon - Magnifying glass on the leading edge.
 * @component SearchField.Input - Input with search defaults, padded for the composed parts.
 * @component SearchField.ClearButton - Empties the search; hidden while a controlled value is empty.
 */
const CompoundSearchField = Object.assign(SearchFieldRoot, {
  /** Row for the search icon, input and clear button */
  Group: SearchFieldGroup,
  /** Magnifying glass icon */
  SearchIcon: SearchFieldSearchIcon,
  /** Text input with search defaults */
  Input: SearchFieldInput,
  /** Button that clears the search */
  ClearButton: SearchFieldClearButton,
});

export default CompoundSearchField;
