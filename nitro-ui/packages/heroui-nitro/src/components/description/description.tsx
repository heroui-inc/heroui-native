import { HeroText } from '../../helpers/internal/components';
import { useFormField } from '../../helpers/internal/contexts';
import { DISPLAY_NAME } from './description.constants';
import { descriptionClassNames } from './description.styles';
import type { DescriptionProps } from './description.types';

/**
 * Helper text for a field. heroui-native fades it in and out with `hideOnInvalid`;
 * here it appears and disappears without a fade.
 */
function Description({
  className,
  isInvalid: localIsInvalid,
  isDisabled: localIsDisabled,
  hideOnInvalid = false,
  ...rest
}: DescriptionProps) {
  const formField = useFormField();
  const isInvalid = localIsInvalid ?? formField?.isInvalid ?? false;
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;
  if (isInvalid && hideOnInvalid) return null;
  return (
    <HeroText
      className={descriptionClassNames.root({
        isInvalid,
        isDisabled,
        isInsideField: formField?.hasFieldPadding ?? false,
        className,
      })}
      {...rest}
    />
  );
}

Description.displayName = DISPLAY_NAME.DESCRIPTION;

export default Description;
