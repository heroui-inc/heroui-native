import {
  createContext,
  memo,
  useContext,
  useMemo,
  type ReactElement,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { cn } from '../../helpers/external/utils/cn';
import {
  HeroTextInput,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { useFieldBinding, useFormField } from '../../helpers/internal/contexts';
import { DISPLAY_NAME } from './input.constants';
import { useRoot } from './input.hooks';
import { inputClassNames, inputStyleSheet } from './input.styles';
import type {
  InputBackgroundProps,
  InputProps,
  InputPropsWithNativeRef,
} from './input.types';

// Four flags give at most 16 stable context values shared by all inputs.
const attributesByState: {
  'data-focused': boolean;
  'data-invalid': boolean;
  'data-disabled': boolean;
  'data-readonly': boolean;
}[] = [];

function inputAttributes(
  focused: boolean,
  invalid: boolean,
  disabled: boolean,
  readOnly: boolean
) {
  const key =
    (focused ? 1 : 0) +
    (invalid ? 2 : 0) +
    (disabled ? 4 : 0) +
    (readOnly ? 8 : 0);
  return (attributesByState[key] ??= {
    'data-focused': focused,
    'data-invalid': invalid,
    'data-disabled': disabled,
    'data-readonly': readOnly,
  });
}

const InputDataContext = createContext(
  inputAttributes(false, false, false, false)
);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the text
 * input. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
function InputBackground({
  className,
  fallbackColor = 'field',
  ...props
}: InputBackgroundProps) {
  const dataAttributes = useContext(InputDataContext);
  const backgroundClassName = inputClassNames.background({ className });

  return (
    <ThemeBackground
      className={backgroundClassName}
      fallbackColor={fallbackColor}
      {...props}
      {...dataAttributes}
    />
  );
}

// --------------------------------------------------

const defaultPlaceholderColor = inputClassNames.placeholderTextColor();
const defaultSelectionColor = inputClassNames.inputSelectionColor();

// Keep ComponentRef<typeof Input> precise while accepting older native refs.
function InputRoot(props: InputPropsWithNativeRef): ReactElement;
function InputRoot(props: InputProps): ReactElement;
function InputRoot(props: InputPropsWithNativeRef) {
  const {
    isInvalid: localIsInvalid,
    isDisabled: localIsDisabled,
    variant,
    className,
    containerClassName: containerClassNameProp,
    background,
    style,
    selectionColorClassName: selectionColorClassNameProp,
    placeholderColorClassName: placeholderColorClassNameProp,
    bind: localBind,
    readOnly,
    ...restProps
  } = props;
  const parent = useFieldBinding();
  const inputs = useMemo(
    () => (!localBind && parent ? { ...props, bind: parent } : props),
    [props, localBind, parent]
  );
  const inheritedInvalid = useFormField('isInvalid', localIsInvalid);
  const inheritedDisabled = useFormField('isDisabled', localIsDisabled);
  const hasDefaultThemeBackground = useHasDefaultThemeBackground();
  const finalVariant = variant ?? 'primary';

  // TextField already owns the subscriptions for inherited flags.
  const direct = localBind !== parent ? localBind : undefined;
  const {
    isFocused,
    handlers,
    inputRef,
    initialValue,
    text,
    invalid,
    disabled,
    boundReadOnly,
  } = useRoot(
    inputs,
    localIsInvalid === undefined && !inheritedInvalid
      ? direct?.invalid
      : undefined,
    localIsDisabled === undefined && !inheritedDisabled
      ? direct?.disabled
      : undefined,
    props.editable === undefined && readOnly === undefined
      ? inputs.bind?.readOnly
      : undefined
  );
  const isInvalid = inheritedInvalid || invalid;
  const isDisabled = inheritedDisabled || disabled;
  const isReadOnly =
    !isDisabled &&
    (readOnly === true || props.editable === false || boundReadOnly);

  const dataAttributes = inputAttributes(
    isFocused,
    isInvalid,
    isDisabled,
    isReadOnly
  );

  /**
   * Background layer rendered behind the text input.
   * - `undefined`: theme-aware default when the active theme registers
   *   default background content; the fallback color follows the variant
   *   (primary → field token, secondary → default token)
   * - custom node: replaces the default layer
   * - `null`: removes the layer (bare text input)
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground ? (
      <InputBackground
        fallbackColor={finalVariant === 'secondary' ? 'default' : 'field'}
      />
    ) : null;

  const hasBackgroundLayer = backgroundElement != null;

  const {
    containerClassName: wrapperClassName,
    inputClassName,
    placeholderColorClassName,
    selectionColorClassName,
  } = useMemo(() => {
    const containerClassName = containerClassNameProp
      ? inputClassNames.container({ className: containerClassNameProp })
      : '';
    // With no background wrapper, layout classes belong to the native input.
    const inputClasses =
      !hasBackgroundLayer && containerClassName
        ? cn(containerClassName, className)
        : className;
    return {
      containerClassName,
      inputClassName: inputClassNames.input({
        variant: finalVariant,
        className: inputClasses,
      }),
      placeholderColorClassName: placeholderColorClassNameProp
        ? inputClassNames.placeholderTextColor({
            className: placeholderColorClassNameProp,
          })
        : defaultPlaceholderColor,
      selectionColorClassName: selectionColorClassNameProp
        ? inputClassNames.inputSelectionColor({
            className: selectionColorClassNameProp,
          })
        : defaultSelectionColor,
    };
  }, [
    className,
    containerClassNameProp,
    finalVariant,
    hasBackgroundLayer,
    placeholderColorClassNameProp,
    selectionColorClassNameProp,
  ]);

  const textInput = (
    <HeroTextInput
      {...restProps}
      ref={inputRef}
      value={text}
      defaultValue={initialValue}
      className={inputClassName}
      style={StyleSheet.compose(inputStyleSheet.borderCurve, style)}
      placeholderTextColorClassName={placeholderColorClassName}
      selectionColorClassName={selectionColorClassName}
      editable={!isDisabled && !isReadOnly}
      onChangeText={handlers.onChangeText}
      onFocus={handlers.onFocus}
      onBlur={handlers.onBlur}
      {...dataAttributes}
    />
  );

  /**
   * Only wrap when a background layer is present. Default-theme consumers
   * keep a bare `HeroTextInput` root (pre-background API shape).
   */
  if (!hasBackgroundLayer) {
    return textInput;
  }

  return (
    <InputDataContext.Provider value={dataAttributes}>
      <View className={wrapperClassName} {...dataAttributes}>
        {backgroundElement}
        {textInput}
      </View>
    </InputDataContext.Provider>
  );
}

// --------------------------------------------------

// Skip unchanged fields in controlled forms. Preserve both ref overloads.
const MemoizedInput = memo(InputRoot) as typeof InputRoot;
InputBackground.displayName = DISPLAY_NAME.BACKGROUND;

/**
 * Input component - A text input component with styled border and background for collecting user input.
 * Supports primary and secondary variants, and integrates with form item state context.
 *
 * Every state is a data attribute on the text input, the container and the
 * background (`data-focused`, `data-invalid`, `data-disabled`,
 * `data-readonly`), so each state's look is a class:
 * `data-[focused=true]:border-success`.
 *
 * On themes without a default background layer (and with no custom
 * `background`), the root remains a bare text input. When a background
 * layer is needed (e.g. frosted glass on the `glass` theme, or a custom
 * `background` node), the text input is wrapped in a container that hosts
 * that layer. Style the wrapper via `containerClassName`; replace or remove
 * the layer via the `background` prop.
 *
 * @component Input.Background - Absolute-fill background container behind the
 * text input. With no children, the active library theme decides the content
 * (glass theme renders a blur layer). Accepts children to host custom content
 * such as gradients with the container's positioning and clipping applied.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/input
 */
const Input = Object.assign(MemoizedInput, {
  displayName: DISPLAY_NAME.INPUT,
  /** @optional Theme-aware background container behind the text input */
  Background: InputBackground,
});

export default Input;
