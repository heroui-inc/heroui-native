import {
  createContext as createReactContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { HeroText } from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useFormField,
} from '../../helpers/internal/contexts';
import { useMotionRootDisabled } from '../../helpers/internal/motion';
import type { PressableRef, TextRef } from '../../helpers/internal/types';
import {
  childrenToString,
  createContext,
  toDataAttributes,
} from '../../helpers/internal/utils';
import * as LabelPrimitives from '../../primitives/label';
import { useCheckboxGroupItem } from '../checkbox-group/checkbox-group.context';
import { useControlField } from '../control-field/control-field.context';
import { useRadioGroupItem } from '../radio-group/radio-group.context';
import { DISPLAY_NAME } from './label.constants';
import { labelClassNames } from './label.styles';
import type {
  LabelContextValue,
  LabelProps,
  LabelTextProps,
} from './label.types';

const [LabelProvider, useLabel] = createContext<LabelContextValue>({
  name: 'LabelContext',
});

/** The label's state as data attributes, shared with the text and asterisk */
const LabelDataContext = createReactContext(
  toDataAttributes({ disabled: false, invalid: false, required: false })
);

// --------------------------------------------------

const Label = forwardRef<PressableRef, LabelProps>((props, ref) => {
  const {
    children,
    isDisabled: localIsDisabled,
    isRequired: localIsRequired,
    isInvalid: localIsInvalid,
    className,
    animation,
    ...restProps
  } = props;

  const formField = useFormField();
  const controlFieldContext = useControlField();
  const radioGroupItemContext = useRadioGroupItem();
  const checkboxGroupItemContext = useCheckboxGroupItem();

  const isInsideField = formField?.hasFieldPadding ?? false;
  const isInsideControlField =
    Boolean(controlFieldContext) ||
    Boolean(radioGroupItemContext) ||
    Boolean(checkboxGroupItemContext);

  // Merge form field state with local props (local takes precedence)
  const isDisabled =
    localIsDisabled !== undefined
      ? localIsDisabled
      : (formField?.isDisabled ?? false);
  const isRequired =
    localIsRequired !== undefined
      ? localIsRequired
      : (formField?.isRequired ?? false);
  const isInvalid =
    localIsInvalid !== undefined
      ? localIsInvalid
      : (formField?.isInvalid ?? false);

  const stringifiedChildren = childrenToString(children);

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  const contextValue = useMemo(
    () => ({
      isDisabled,
      isRequired,
      isInvalid,
    }),
    [isDisabled, isRequired, isInvalid]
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

  const rootClassName = labelClassNames.root({
    isInsideField,
    isInsideControlField,
    className,
  });

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <LabelProvider value={contextValue}>
        <LabelDataContext.Provider value={dataAttributes}>
          <LabelPrimitives.Root
            ref={ref}
            isDisabled={isDisabled}
            className={rootClassName}
            {...restProps}
            {...dataAttributes}
          >
            {stringifiedChildren ? (
              <LabelText>{stringifiedChildren}</LabelText>
            ) : (
              children
            )}
          </LabelPrimitives.Root>
        </LabelDataContext.Provider>
      </LabelProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const LabelText = forwardRef<TextRef, LabelTextProps>((props, ref) => {
  const { children, className, classNames, styles, style, ...restProps } =
    props;

  const { isRequired } = useLabel();
  const dataAttributes = useContext(LabelDataContext);

  const { text, asterisk } = labelClassNames.label();

  const textClassName = text({
    className: [className, classNames?.text],
  });

  const asteriskClassName = asterisk({
    className: classNames?.asterisk,
  });

  return (
    <HeroText
      ref={ref}
      className={textClassName}
      style={[style, styles?.text]}
      {...restProps}
      {...dataAttributes}
    >
      {children}
      {isRequired && (
        <HeroText
          className={asteriskClassName}
          style={styles?.asterisk}
          {...dataAttributes}
        >
          {' '}
          *
        </HeroText>
      )}
    </HeroText>
  );
});

// --------------------------------------------------

Label.displayName = DISPLAY_NAME.LABEL_ROOT;
LabelText.displayName = DISPLAY_NAME.LABEL_TEXT;

/**
 * Compound Label component with sub-components
 *
 * @component Label - Main container that displays a label. Renders with
 * string children as Label.Text or accepts compound components for custom layouts.
 *
 * @component Label.Text - Text content of the label. When string is provided,
 * it renders as Text. Otherwise renders children as-is. Shows asterisk when required.
 *
 * Props flow from Label to sub-components via context (isDisabled, isRequired, isInvalid).
 * The root, the text and the asterisk carry `data-disabled`, `data-invalid`
 * and `data-required`, so each state's look is a class.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/label
 */
const CompoundLabel = Object.assign(Label, {
  /** Label text - renders text or custom content with optional asterisk */
  Text: LabelText,
});

export { useLabel };
export default CompoundLabel;
