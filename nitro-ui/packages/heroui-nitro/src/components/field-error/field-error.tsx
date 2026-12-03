import { View } from 'nitro-ui-renderer';
import { HeroText } from '../../helpers/internal/components';
import { useFormField } from '../../helpers/internal/contexts';
import { DISPLAY_NAME } from './field-error.constants';
import { fieldErrorClassNames } from './field-error.styles';
import type { FieldErrorRootProps } from './field-error.types';

/**
 * FieldError - the validation message, shown while its field is invalid. heroui-native fades it
 * in and out; here it appears and disappears without an animation, like Description's
 * `hideOnInvalid`.
 */
function FieldErrorRoot({
  children,
  className,
  classNames,
  textProps,
  isInvalid: localIsInvalid,
  ...rest
}: FieldErrorRootProps) {
  const formField = useFormField();
  const isInvalid = localIsInvalid ?? formField?.isInvalid ?? false;
  if (!isInvalid) return null;

  const { container, text } = fieldErrorClassNames.root({ isInsideField: formField?.hasFieldPadding ?? false });
  const isText = typeof children === 'string' || typeof children === 'number';
  return (
    <View className={container({ className: [className, classNames?.container] })} {...rest}>
      {isText ? (
        <HeroText {...textProps} className={text({ className: [classNames?.text, textProps?.className] })}>
          {String(children)}
        </HeroText>
      ) : (
        children
      )}
    </View>
  );
}

FieldErrorRoot.displayName = DISPLAY_NAME.ROOT;

const FieldError = FieldErrorRoot;

export default FieldError;
