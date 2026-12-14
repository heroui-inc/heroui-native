import { forwardRef, useCallback, useMemo } from 'react';

import {
  AnimationSettingsProvider,
  FormFieldProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import {
  childrenToString,
  toDataAttributes,
} from '../../helpers/internal/utils';
import * as RadioGroupPrimitives from '../../primitives/radio-group';
import Label from '../label/label';
import Radio from '../radio/radio';
import { DISPLAY_NAME, ITEM_MOTION } from './radio-group.constants';
import { RadioGroupItemProvider } from './radio-group.context';
import { radioGroupClassNames } from './radio-group.styles';
import type {
  RadioGroupItemProps,
  RadioGroupItemRenderProps,
  RadioGroupProps,
} from './radio-group.types';

const useRadioGroup = RadioGroupPrimitives.useRadioGroupContext;

/**
 * The item resolves `className` before Reanimated sees the style, so a state
 * class (`data-[selected=true]:bg-*`) runs as a CSS transition.
 */
const MotionItem = createMotionComponent(RadioGroupPrimitives.Item);

// --------------------------------------------------

const RadioGroupRoot = forwardRef<
  RadioGroupPrimitives.RootRef,
  RadioGroupProps
>((props, ref) => {
  const {
    className,
    isDisabled = false,
    isInvalid = false,
    animation,
    ...restProps
  } = props;

  const rootClassName = radioGroupClassNames.root({
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  const formFieldContextValue = useMemo(
    () => ({
      isDisabled,
      isInvalid,
      isRequired: false,
      hasFieldPadding: false,
    }),
    [isDisabled, isInvalid]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <FormFieldProvider value={formFieldContextValue}>
        <RadioGroupPrimitives.Root
          ref={ref}
          className={rootClassName}
          isDisabled={isDisabled}
          isInvalid={isInvalid}
          {...restProps}
        />
      </FormFieldProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const RadioGroupItem = forwardRef<
  RadioGroupPrimitives.ItemRef,
  RadioGroupItemProps
>((props, ref) => {
  const {
    children,
    value,
    isDisabled,
    isInvalid,
    variant,
    className,
    style,
    animation,
    onPressIn,
    onPressOut,
    ...restProps
  } = props;

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({
    onPressIn,
    onPressOut,
  });

  const stringifiedChildren =
    typeof children === 'function'
      ? null
      : childrenToString(children as React.ReactNode);

  const {
    value: groupValue,
    onValueChange: groupOnValueChange,
    isInvalid: groupIsInvalid,
    isDisabled: groupIsDisabled,
    variant: groupVariant,
  } = useRadioGroup();

  const isSelected = groupValue === value;
  const isDisabledValue = isDisabled ?? groupIsDisabled ?? false;
  const isInvalidValue = isInvalid ?? groupIsInvalid ?? false;

  /** Selects this item in the group (radio behavior: always selects, never deselects) */
  const handleSelectedChange = useCallback(() => {
    groupOnValueChange(value);
  }, [groupOnValueChange, value]);

  const finalVariant = variant ?? groupVariant ?? 'primary';

  const itemClassName = radioGroupClassNames.item({
    className,
  });

  const transition = useMotionTransition({
    animation,
    defaults: ITEM_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  const renderProps: RadioGroupItemRenderProps = {
    isSelected,
    isDisabled: isDisabledValue,
    isInvalid: isInvalidValue,
    isPressed,
  };

  const content = stringifiedChildren ? (
    <>
      <Label>{stringifiedChildren}</Label>
      <Radio />
    </>
  ) : typeof children === 'function' ? (
    children(renderProps)
  ) : (
    children
  );

  const contextValue = useMemo(
    () => ({
      isSelected,
      isDisabled: isDisabledValue,
      isInvalid: isInvalidValue,
      variant: finalVariant,
      onSelectedChange: handleSelectedChange,
      isPressed,
    }),
    [
      isSelected,
      isDisabledValue,
      isInvalidValue,
      finalVariant,
      handleSelectedChange,
      isPressed,
    ]
  );

  const formFieldContextValue = useMemo(
    () => ({
      isDisabled: isDisabledValue,
      isInvalid: isInvalidValue,
      isRequired: false,
      hasFieldPadding: false,
    }),
    [isDisabledValue, isInvalidValue]
  );

  return (
    <FormFieldProvider value={formFieldContextValue}>
      <RadioGroupItemProvider value={contextValue}>
        <MotionItem
          ref={ref}
          value={value}
          className={itemClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
          isDisabled={isDisabledValue}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...restProps}
          {...toDataAttributes({
            selected: isSelected,
            pressed: isPressed,
            disabled: isDisabledValue,
            invalid: isInvalidValue,
          })}
        >
          {content}
        </MotionItem>
      </RadioGroupItemProvider>
    </FormFieldProvider>
  );
});

RadioGroupRoot.displayName = DISPLAY_NAME.RADIO_GROUP_ROOT;
RadioGroupItem.displayName = DISPLAY_NAME.RADIO_GROUP_ITEM;

/**
 * Compound RadioGroup component with sub-components.
 *
 * @component RadioGroup - Container that manages the selection state of RadioGroupItem components.
 * Supports both horizontal and vertical orientations.
 *
 * @component RadioGroup.Item - Individual radio option within a RadioGroup. Must be used inside
 * RadioGroup. Handles selection state and renders a default `<Radio />` indicator if text children
 * are provided. Supports render function children to access state.
 *
 * Use the `Radio` component (and its sub-components `Radio.Indicator`, `Radio.IndicatorThumb`)
 * inside RadioGroup.Item for custom indicator rendering. The Radio component automatically detects
 * the RadioGroupItem context and derives selection state from it.
 *
 * Props flow from RadioGroup to RadioGroupItem to Radio via context (variant, value, isSelected).
 * RadioGroup manages the overall selection state and orientation.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/radio-group
 */
const CompoundRadioGroup = Object.assign(RadioGroupRoot, {
  /** Individual radio option within a RadioGroup */
  Item: RadioGroupItem,
});

export default CompoundRadioGroup;
export { useRadioGroup };
