import { useCallback, useMemo } from 'react';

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
import * as CheckboxGroupPrimitives from '../../primitives/checkbox-group';
import Checkbox from '../checkbox/checkbox';
import Label from '../label/label';
import { DISPLAY_NAME, ITEM_MOTION } from './checkbox-group.constants';
import { CheckboxGroupItemProvider } from './checkbox-group.context';
import { checkboxGroupClassNames } from './checkbox-group.styles';
import type {
  CheckboxGroupItemProps,
  CheckboxGroupItemRenderProps,
  CheckboxGroupProps,
} from './checkbox-group.types';

/**
 * The item resolves `className` before Reanimated sees the style, so a state
 * class (`data-[selected=true]:bg-*`) runs as a CSS transition.
 */
const MotionItem = createMotionComponent(CheckboxGroupPrimitives.ItemView);

// --------------------------------------------------

const CheckboxGroupRoot = (props: CheckboxGroupProps) => {
  const {
    className,
    isDisabled = false,
    isInvalid = false,
    isRequired = false,
    animation,
    ...restProps
  } = props;

  const rootClassName = checkboxGroupClassNames.root({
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
      isRequired,
      hasFieldPadding: false,
    }),
    [isDisabled, isInvalid, isRequired]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <FormFieldProvider value={formFieldContextValue}>
        <CheckboxGroupPrimitives.Root
          className={rootClassName}
          isDisabled={isDisabled}
          isInvalid={isInvalid}
          isRequired={isRequired}
          {...restProps}
        />
      </FormFieldProvider>
    </AnimationSettingsProvider>
  );
};

// --------------------------------------------------

const CheckboxGroupItem = (props: CheckboxGroupItemProps) => {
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

  const { toggle } = CheckboxGroupPrimitives.useStore();
  const state = CheckboxGroupPrimitives.useItemState(value, isDisabled);
  const { isSelected, isDisabled: isDisabledValue } = state;

  const isInvalidValue = isInvalid ?? state.isInvalid;
  const finalVariant = variant ?? state.variant ?? 'primary';

  const handleSelectedChange = useCallback(
    (next: boolean) => {
      if (!isDisabledValue) toggle(value, next);
    },
    [isDisabledValue, toggle, value]
  );

  const itemClassName = checkboxGroupClassNames.item({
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

  const renderProps: CheckboxGroupItemRenderProps = {
    isSelected,
    isDisabled: isDisabledValue,
    isInvalid: isInvalidValue,
    isPressed,
  };

  const content = stringifiedChildren ? (
    <>
      <Label>{stringifiedChildren}</Label>
      <Checkbox />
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
      // The group is required, not each of its options
      isRequired: false,
      hasFieldPadding: false,
    }),
    [isDisabledValue, isInvalidValue]
  );

  return (
    <FormFieldProvider value={formFieldContextValue}>
      <CheckboxGroupItemProvider value={contextValue}>
        <MotionItem
          state={state}
          className={itemClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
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
      </CheckboxGroupItemProvider>
    </FormFieldProvider>
  );
};

CheckboxGroupRoot.displayName = DISPLAY_NAME.CHECKBOX_GROUP_ROOT;
CheckboxGroupItem.displayName = DISPLAY_NAME.CHECKBOX_GROUP_ITEM;

/**
 * Compound CheckboxGroup component with sub-components.
 *
 * @component CheckboxGroup - Container that manages which of its options are selected, as an
 * array of their values. Controlled (`value`) or uncontrolled (`defaultValue`).
 *
 * @component CheckboxGroup.Item - One option. Must be used inside CheckboxGroup. Pressing
 * anywhere on it toggles the option. Text children render a `<Label />` and a `<Checkbox />`.
 * Supports render function children to access state.
 *
 * Use the `Checkbox` component (and `Checkbox.Indicator`) inside CheckboxGroup.Item for a custom
 * layout or look: it detects the item and takes its state and variant from it.
 *
 * A toggle re-renders only the options that changed.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/checkbox-group
 */
const CompoundCheckboxGroup = Object.assign(CheckboxGroupRoot, {
  /** One option of the group */
  Item: CheckboxGroupItem,
});

export default CompoundCheckboxGroup;
