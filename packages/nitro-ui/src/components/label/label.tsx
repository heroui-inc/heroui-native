import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { HeroText } from '../../helpers/internal/components';
import { Render } from '../../primitives';
import { useFormField } from '../../helpers/internal/contexts';
import { useControlField } from '../control-field/control-field.context';
import { DISPLAY_NAME } from './label.constants';
import { labelClassNames } from './label.styles';
import type { LabelContextValue, LabelProps, LabelTextProps } from './label.types';

const LabelContext = createContext<LabelContextValue>({ isDisabled: false, isRequired: false, isInvalid: false });

export const useLabel = () => useContext(LabelContext);

// --------------------------------------------------

function LabelRoot({
  children,
  isDisabled: localIsDisabled,
  isRequired: localIsRequired,
  isInvalid: localIsInvalid,
  render,
  className,
  ...rest
}: LabelProps) {
  const formField = useFormField();
  const isInsideControlField = useControlField() !== undefined;
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;
  const isRequired = localIsRequired ?? formField?.isRequired ?? false;
  const isInvalid = localIsInvalid ?? formField?.isInvalid ?? false;

  const content =
    typeof children === 'string' || typeof children === 'number' ? <LabelText>{children}</LabelText> : children;

  return (
    <LabelContext.Provider value={{ isDisabled, isRequired, isInvalid }}>
      <Render.View
        render={render}
        renderState={{ isDisabled, isInvalid }}
        className={labelClassNames.root({
          isDisabled,
          isInsideField: formField?.hasFieldPadding ?? false,
          isInsideControlField,
          className,
        })}
        {...rest}
      >
        {content}
      </Render.View>
    </LabelContext.Provider>
  );
}

// --------------------------------------------------

/**
 * heroui-native nests the asterisk inside the label text. NitroUI Text takes strings only,
 * so the asterisk is a second text beside it, top-aligned like the nested span.
 */
function LabelText({ children, className, classNames, ...rest }: LabelTextProps) {
  const { isDisabled, isRequired, isInvalid } = useLabel();
  const { text, asterisk } = labelClassNames.label({ isDisabled, isInvalid });
  const label = <HeroText className={text({ className: [className, classNames?.text] })} {...rest}>{children}</HeroText>;
  if (!isRequired) return label;
  return (
    <View className="flex-row">
      {label}
      <HeroText className={asterisk({ className: ['ml-0.5', classNames?.asterisk] })}>*</HeroText>
    </View>
  );
}

// --------------------------------------------------

LabelRoot.displayName = DISPLAY_NAME.LABEL_ROOT;
LabelText.displayName = DISPLAY_NAME.LABEL_TEXT;

/**
 * Compound Label component
 *
 * @component Label - Field label. Takes its disabled, required and invalid state from the
 * surrounding field unless set. A string child becomes a `Label.Text`.
 *
 * @component Label.Text - The label text, with an asterisk when the field is required.
 */
const CompoundLabel = Object.assign(LabelRoot, {
  /** The label text */
  Text: LabelText,
});

export default CompoundLabel;
