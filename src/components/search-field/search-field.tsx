import {
  createContext as createReactContext,
  Fragment,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from 'react';
import { type GestureResponderEvent, View } from 'react-native';
import { withUniwind } from 'uniwind';
import { CloseIcon } from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  FormFieldProvider,
  useFormField,
} from '../../helpers/internal/contexts';
import { useMotionRootDisabled } from '../../helpers/internal/motion';
import { toDataAttributes } from '../../helpers/internal/utils';
import { Button } from '../button';
import { Input } from '../input';
import { usePressableFeedback } from '../pressable-feedback';
import { DISPLAY_NAME } from './search-field.constants';
import {
  ClearVisibleContext,
  InputValueContext,
  SearchFieldProvider,
  useClearButton,
  useInput,
  useRoot,
  useSlot,
} from './search-field.hooks';
import { searchFieldClassNames } from './search-field.styles';
import type {
  SearchFieldClearButtonProps,
  SearchFieldGroupProps,
  SearchFieldInputProps,
  SearchFieldInputPropsWithNativeRef,
  SearchFieldProps,
  SearchFieldPropsWithNativeRef,
  SearchFieldSearchIconProps,
} from './search-field.types';
import { SearchIcon } from './search-icon';

/** The icons take their color from a class (`colorClassName="accent-*"`) */
const StyledSearchIcon = withUniwind(SearchIcon);
const StyledCloseIcon = withUniwind(CloseIcon);

/** The field's state as data attributes, shared with the search icon */
const SearchFieldDataContext = createReactContext(
  toDataAttributes({ disabled: false, invalid: false, required: false })
);

// --------------------------------------------------

// Seed known slots before the first layout. Wrapped and dynamic parts register on mount.
function getInitialSlots(children: ReactNode) {
  const slots = { hasSearchIcon: false, hasClearButton: false };

  function visit(child: ReactNode) {
    if (Array.isArray(child)) {
      child.forEach(visit);
      return;
    }

    if (!isValidElement<{ children?: ReactNode }>(child)) return;

    if (child.type === MemoizedSearchIcon) slots.hasSearchIcon = true;
    else if (child.type === SearchFieldClearButton) slots.hasClearButton = true;
    else if (child.type === SearchFieldGroup || child.type === Fragment) {
      visit(child.props.children);
    }
  }

  visit(children);
  return slots;
}

function SearchFieldRoot(props: SearchFieldPropsWithNativeRef): ReactElement;
function SearchFieldRoot(props: SearchFieldProps): ReactElement;
function SearchFieldRoot(props: SearchFieldPropsWithNativeRef) {
  const {
    children,
    className,
    value,
    defaultValue,
    onChange,
    ref,
    isDisabled = false,
    isInvalid = false,
    isRequired = false,
    animation,
    ...restProps
  } = props;

  const rootClassName = searchFieldClassNames.root({ className });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const { viewRef, store } = useRoot(
    {
      ref,
      value,
      defaultValue,
      onChange,
      isDisabled,
      isInvalid,
      isRequired,
    },
    () => getInitialSlots(children)
  );

  const formFieldContextValue = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );

  const dataAttributes = useMemo(
    () =>
      toDataAttributes({
        disabled: isDisabled,
        invalid: isInvalid,
        required: isRequired,
      }),
    [isDisabled, isInvalid, isRequired]
  );

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  return (
    <SearchFieldProvider value={store}>
      <InputValueContext.Provider value={value}>
        <ClearVisibleContext.Provider
          value={value === undefined ? undefined : value !== ''}
        >
          <AnimationSettingsProvider value={animationSettingsContextValue}>
            <FormFieldProvider value={formFieldContextValue}>
              <SearchFieldDataContext.Provider value={dataAttributes}>
                <View
                  ref={viewRef}
                  className={rootClassName}
                  {...restProps}
                  {...dataAttributes}
                >
                  {children}
                </View>
              </SearchFieldDataContext.Provider>
            </FormFieldProvider>
          </AnimationSettingsProvider>
        </ClearVisibleContext.Provider>
      </InputValueContext.Provider>
    </SearchFieldProvider>
  );
}

// --------------------------------------------------

function SearchFieldGroup(props: SearchFieldGroupProps) {
  const { ref, children, className, ...restProps } = props;

  const groupClassName = searchFieldClassNames.group({ className });

  return (
    <View ref={ref} className={groupClassName} {...restProps}>
      {children}
    </View>
  );
}

// --------------------------------------------------

function SearchFieldSearchIcon(props: SearchFieldSearchIconProps) {
  const { ref, children, className, iconProps, ...restProps } = props;

  useSlot('hasSearchIcon');
  const dataAttributes = useContext(SearchFieldDataContext);

  const searchIconClassName = searchFieldClassNames.searchIcon({ className });

  return (
    <View
      ref={ref}
      className={searchIconClassName}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      {...restProps}
      {...dataAttributes}
    >
      {children ?? (
        <StyledSearchIcon
          size={iconProps?.size}
          className={iconProps?.className}
          color={iconProps?.color}
          colorClassName={searchFieldClassNames.searchIconColor({
            className: iconProps?.colorClassName,
          })}
          {...dataAttributes}
        />
      )}
    </View>
  );
}

// --------------------------------------------------

function SearchFieldInput(
  props: SearchFieldInputPropsWithNativeRef
): ReactElement;
function SearchFieldInput(props: SearchFieldInputProps): ReactElement;
function SearchFieldInput(props: SearchFieldInputPropsWithNativeRef) {
  const {
    className,
    containerClassName: containerClassNameProp,
    ref,
    defaultValue,
    placeholder = 'Search...',
    returnKeyType = 'search',
    accessibilityRole = 'search',
    accessibilityLabel = 'Search',
    ...restProps
  } = props;

  const { value, inputRef, onChangeText, initialValue, slots } = useInput({
    ref,
    defaultValue,
  });

  const inputClassName = searchFieldClassNames.input({
    hasSearchIcon: slots.hasSearchIcon,
    hasClearButton: slots.hasClearButton,
    className,
  });

  const inputContainerClassName = searchFieldClassNames.inputContainer({
    className: containerClassNameProp,
  });

  return (
    <Input
      ref={inputRef}
      className={inputClassName}
      containerClassName={inputContainerClassName}
      value={value}
      defaultValue={initialValue}
      onChangeText={onChangeText}
      placeholder={placeholder}
      returnKeyType={returnKeyType}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      {...restProps}
    />
  );
}

// --------------------------------------------------

/**
 * The clear button's default icon. It carries the button's states, so its
 * `colorClassName` can change on press: `data-[pressed=true]:accent-foreground`.
 */
function SearchFieldClearButtonIcon({
  iconProps,
}: {
  iconProps: SearchFieldClearButtonProps['iconProps'];
}) {
  const { isPressed, isDisabled } = usePressableFeedback();

  return (
    <StyledCloseIcon
      size={iconProps?.size}
      defaultSize={14}
      className={iconProps?.className}
      color={iconProps?.color}
      colorClassName={searchFieldClassNames.clearButtonIconColor({
        className: iconProps?.colorClassName,
      })}
      {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
    />
  );
}

// --------------------------------------------------

const SearchFieldClearButton = memo(function SearchFieldClearButton(
  props: SearchFieldClearButtonProps
) {
  const {
    ref,
    iconProps,
    className,
    children,
    onPress,
    isDisabled,
    ...restProps
  } = props;

  useSlot('hasClearButton');
  const { visible, clear } = useClearButton();
  const disabled = useFormField('isDisabled');

  if (!visible) {
    return null;
  }

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled || isDisabled) return;
    clear?.();

    if (typeof onPress === 'function') {
      onPress(event);
    }
  };

  const clearButtonClassName = searchFieldClassNames.clearButton({
    className,
  });

  return (
    <Button
      ref={ref}
      variant="tertiary"
      size="sm"
      isIconOnly
      isDisabled={disabled || isDisabled}
      className={clearButtonClassName}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Clear search"
      onPress={handlePress}
      {...restProps}
    >
      {children ?? <SearchFieldClearButtonIcon iconProps={iconProps} />}
    </Button>
  );
});

// --------------------------------------------------

const MemoizedSearchIcon = memo(SearchFieldSearchIcon);

SearchFieldRoot.displayName = DISPLAY_NAME.SEARCH_FIELD;
SearchFieldGroup.displayName = DISPLAY_NAME.SEARCH_FIELD_GROUP;
SearchFieldSearchIcon.displayName = DISPLAY_NAME.SEARCH_FIELD_SEARCH_ICON;
SearchFieldInput.displayName = DISPLAY_NAME.SEARCH_FIELD_INPUT;
SearchFieldClearButton.displayName = DISPLAY_NAME.SEARCH_FIELD_CLEAR_BUTTON;

/**
 * Compound SearchField component with sub-components.
 *
 * @component SearchField - Root container that accepts `value`, `defaultValue`, `onChange`,
 * `isDisabled`, `isInvalid`, and `isRequired`, providing them to children via
 * SearchFieldContext. Also provides FormFieldProvider and animation settings.
 * Carries `data-disabled`, `data-invalid` and `data-required`; the search
 * icon carries them too.
 *
 * @component SearchField.Group - Flex-row container for the search icon, input,
 * and clear button.
 *
 * @component SearchField.SearchIcon - Magnifying glass icon positioned
 * absolutely on the leading edge (left in LTR, right in RTL). Registers
 * itself so Input reserves leading space only while this part is composed.
 *
 * @component SearchField.Input - Wraps the Input component with search-specific
 * defaults: "Search..." placeholder and search a11y role. Reserves leading
 * space when SearchIcon is composed and trailing space when ClearButton is
 * composed. Reads `value` / `onChangeText` from SearchFieldContext.
 *
 * @component SearchField.ClearButton - Small button that clears the search
 * input. Automatically hidden when value is empty. Calls `onChange("")` from
 * context on press. Registers itself so Input keeps trailing space while
 * this part is composed, including when it is visually hidden.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/search-field
 */
const CompoundSearchField = Object.assign(SearchFieldRoot, {
  /** Flex-row container for search icon, input, and clear button */
  Group: SearchFieldGroup,
  /** Magnifying glass search icon */
  SearchIcon: MemoizedSearchIcon,
  /** Text input with search-specific defaults */
  Input: memo(SearchFieldInput) as typeof SearchFieldInput,
  /** Small clear button to dismiss search text */
  ClearButton: SearchFieldClearButton,
});

export default CompoundSearchField;
