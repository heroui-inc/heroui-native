import {
  createContext,
  memo,
  useContext,
  useMemo,
  type ReactElement,
} from 'react';
import { View } from 'react-native';
import { cn } from '../../helpers/external/utils/cn';
import {
  HeroTextInput,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { useFormField } from '../../helpers/internal/contexts';
import { toDataAttributes } from '../../helpers/internal/utils';
import { DISPLAY_NAME } from './input.constants';
import { useRoot } from './input.hooks';
import { inputClassNames, inputStyleSheet } from './input.styles';
import type {
  InputBackgroundProps,
  InputProps,
  InputPropsWithNativeRef,
} from './input.types';

/**
 * The input's state as data attributes, shared with `Input.Background` so
 * a custom background can style on the same state
 */
const InputDataContext = createContext(
  toDataAttributes({
    focused: false,
    invalid: false,
    disabled: false,
    readonly: false,
  })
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
    editable,
    ref,
    value,
    defaultValue,
    onChangeText,
    onFocus,
    onBlur,
    ...restProps
  } = props;
  const formField = useFormField();
  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const isInvalid =
    localIsInvalid !== undefined
      ? localIsInvalid
      : (formField?.isInvalid ?? false);

  const isDisabled =
    localIsDisabled !== undefined
      ? localIsDisabled
      : (formField?.isDisabled ?? false);

  const finalVariant = variant ?? 'primary';

  const { isFocused, handlers, inputRef, initialValue } = useRoot({
    ref,
    value,
    defaultValue,
    onChangeText,
    onFocus,
    onBlur,
  });

  /** Not editable while enabled: the app passed `editable={false}` */
  const isReadOnly = !isDisabled && editable === false;

  const dataAttributes = useMemo(
    () =>
      toDataAttributes({
        focused: isFocused,
        invalid: isInvalid,
        disabled: isDisabled,
        readonly: isReadOnly,
      }),
    [isFocused, isInvalid, isDisabled, isReadOnly]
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

  const containerClassName = inputClassNames.container({
    className: containerClassNameProp,
  });

  const inputClassName = inputClassNames.input({
    variant: finalVariant,
    /**
     * Without a background layer the text input is the root element, so
     * container-level classes have to land on it — otherwise layout classes
     * (e.g. SearchField's `flex-1`) would be dropped on themes that render
     * no background.
     */
    className: hasBackgroundLayer
      ? className
      : cn(containerClassName, className),
  });

  const placeholderColorClassName = inputClassNames.placeholderTextColor({
    className: placeholderColorClassNameProp,
  });

  const selectionColorClassName = inputClassNames.inputSelectionColor({
    className: selectionColorClassNameProp,
  });

  const textInput = (
    <HeroTextInput
      ref={inputRef}
      value={value}
      defaultValue={initialValue}
      className={inputClassName}
      style={[inputStyleSheet.borderCurve, style]}
      placeholderTextColorClassName={placeholderColorClassName}
      selectionColorClassName={selectionColorClassName}
      editable={editable ?? !isDisabled}
      {...handlers}
      {...restProps}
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
      <View className={containerClassName} {...dataAttributes}>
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
