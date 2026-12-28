import { useMemo } from 'react';
import { FormFieldContext } from '../../helpers/internal/contexts';
import { Render } from '../../primitives';
import Label from '../label/label';
import Radio from '../radio/radio';
import { useIsOnSurface } from '../surface/surface';
import { DISPLAY_NAME } from './radio-group.constants';
import { RadioGroupContext, RadioGroupItemContext, useRadioGroup } from './radio-group.context';
import { radioGroupClassNames } from './radio-group.styles';
import type {
  RadioGroupContextValue,
  RadioGroupItemContextValue,
  RadioGroupItemProps,
  RadioGroupItemRenderProps,
  RadioGroupProps,
} from './radio-group.types';

// --------------------------------------------------

function RadioGroupRoot({
  className,
  value,
  onValueChange,
  isDisabled = false,
  isInvalid = false,
  variant,
  animation,
  render,
  children,
  ...rest
}: RadioGroupProps) {
  const isAllAnimationsDisabled = animation === 'disable-all';
  const contextValue = useMemo<RadioGroupContextValue>(
    () => ({ value, onValueChange, isDisabled, isInvalid, variant, isAllAnimationsDisabled }),
    [value, onValueChange, isDisabled, isInvalid, variant, isAllAnimationsDisabled]
  );
  const formField = useMemo(
    () => ({ isDisabled, isInvalid, isRequired: false, hasFieldPadding: false }),
    [isDisabled, isInvalid]
  );

  return (
    <RadioGroupContext.Provider value={contextValue}>
      <FormFieldContext.Provider value={formField}>
        <Render.View
          render={render}
          renderState={{ isDisabled, isInvalid }}
          className={radioGroupClassNames.root({ className })}
          {...rest}
        >
          {children}
        </Render.View>
      </FormFieldContext.Provider>
    </RadioGroupContext.Provider>
  );
}

// --------------------------------------------------

/** One option: pressing anywhere on it selects it. A string child renders a Label and a Radio. */
function RadioGroupItem({
  children,
  value,
  isDisabled,
  isInvalid,
  variant,
  render,
  className,
  ...rest
}: RadioGroupItemProps) {
  const group = useRadioGroup();
  const isOnSurface = useIsOnSurface();

  const isSelected = group.value === value;
  const isItemDisabled = isDisabled ?? group.isDisabled;
  const isItemInvalid = isInvalid ?? group.isInvalid;
  const finalVariant = variant ?? group.variant ?? (isOnSurface ? 'secondary' : 'primary');
  const onValueChange = group.onValueChange;

  const itemValue = useMemo<RadioGroupItemContextValue>(
    () => ({
      isSelected,
      isDisabled: isItemDisabled,
      isInvalid: isItemInvalid,
      variant: finalVariant,
      onSelectedChange: () => onValueChange(value),
    }),
    [isSelected, isItemDisabled, isItemInvalid, finalVariant, onValueChange, value]
  );
  const formField = useMemo(
    () => ({ isDisabled: isItemDisabled, isInvalid: isItemInvalid, isRequired: false, hasFieldPadding: false }),
    [isItemDisabled, isItemInvalid]
  );

  const renderProps: RadioGroupItemRenderProps = { isSelected, isDisabled: isItemDisabled, isInvalid: isItemInvalid };
  const content =
    typeof children === 'string' || typeof children === 'number' ? (
      <>
        <Label>{String(children)}</Label>
        <Radio />
      </>
    ) : typeof children === 'function' ? (
      children(renderProps)
    ) : (
      children
    );

  return (
    <FormFieldContext.Provider value={formField}>
      <RadioGroupItemContext.Provider value={itemValue}>
        <Render.Pressable
          render={render}
          renderState={renderProps}
          className={radioGroupClassNames.item({ className })}
          pressScale={false}
          isDisabled={isItemDisabled}
          onPress={() => onValueChange(value)}
          {...rest}
        >
          {content}
        </Render.Pressable>
      </RadioGroupItemContext.Provider>
    </FormFieldContext.Provider>
  );
}

// --------------------------------------------------

RadioGroupRoot.displayName = DISPLAY_NAME.RADIO_GROUP_ROOT;
RadioGroupItem.displayName = DISPLAY_NAME.RADIO_GROUP_ITEM;

/**
 * Compound RadioGroup component, like heroui-native's.
 *
 * @component RadioGroup - Holds the selected `value`, and shares `isDisabled`, `isInvalid` and
 * `variant` with its items.
 * @component RadioGroup.Item - One option; its Radio takes its state from it.
 */
const CompoundRadioGroup = Object.assign(RadioGroupRoot, {
  /** One option */
  Item: RadioGroupItem,
});

export default CompoundRadioGroup;
export { useRadioGroup };
