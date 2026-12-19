import { useState } from 'react';
import { TextInput, View } from 'nitro-ui-renderer';
import { useResolveClassNames, useUniwind } from 'uniwind';
import { getRegisteredFont } from '../../helpers/external/utils';
import { useFormField } from '../../helpers/internal/contexts';
import { useIsOnSurface } from '../surface';
import { DEFAULT_FONT_SIZE, DISPLAY_NAME, FIELD_SHADOW } from './input.constants';
import { inputClassNames } from './input.styles';
import type { InputProps } from './input.types';

const MULTILINE_LAYOUT = { flex: 1, height: undefined } as const;

/**
 * heroui-native's Input on NitroUI's TextInput, with NitroUI's TextInput props. The field
 * (background, border, radius, padding) is a container around the native input so it can also
 * carry the field shadow, which only container views draw; the input's text color and font come
 * from the same Input classes.
 */
function Input({
  ref,
  isInvalid: localIsInvalid,
  isDisabled: localIsDisabled,
  variant,
  className,
  style,
  layout,
  selectionColorClassName,
  placeholderColorClassName,
  readOnly,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const formField = useFormField();
  const isInvalid = localIsInvalid ?? formField?.isInvalid ?? false;
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;
  const isOnSurface = useIsOnSurface();
  const finalVariant = variant ?? (isOnSurface ? 'secondary' : 'primary');
  const [isFocused, setFocused] = useState(false);

  const fieldClassName = inputClassNames.input({ variant: finalVariant, isFocused, isInvalid, isDisabled, className });
  const text = useResolveClassNames(fieldClassName) as { color?: string; fontSize?: number; fontFamily?: unknown };
  const placeholderColor = useResolveClassNames(
    inputClassNames.placeholderTextColor({ className: placeholderColorClassName })
  ) as { accentColor?: string };
  const selectionColor = useResolveClassNames(
    inputClassNames.inputSelectionColor({ isInvalid, className: selectionColorClassName })
  ) as { accentColor?: string };
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');

  return (
    <View
      className={fieldClassName}
      style={{
        cornerCurve: 'continuous',
        boxShadow: finalVariant === 'primary' && !isDark ? FIELD_SHADOW : undefined,
        ...style,
      }}
      layout={layout}
    >
      <TextInput
        ref={ref}
        multiline={multiline}
        // A multiline input fills the field, so the field's classes (TextArea's height and
        // padding) size it, not NitroUI's default 120pt height.
        layout={multiline ? MULTILINE_LAYOUT : undefined}
        color={text.color}
        fontSize={text.fontSize ?? DEFAULT_FONT_SIZE}
        font={getRegisteredFont(text.fontFamily)}
        placeholderColor={placeholderColor.accentColor}
        selectionColor={selectionColor.accentColor}
        // Disabled: no keyboard, no edits and no focus. `readOnly` alone still lets it focus and select.
        readOnly={readOnly || isDisabled}
        isUserInteractionEnabled={!isDisabled}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        {...rest}
      />
    </View>
  );
}

Input.displayName = DISPLAY_NAME.INPUT;

export default Input;
