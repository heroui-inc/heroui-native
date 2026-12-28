import React, {
  cloneElement,
  createContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import { hasProp, toDataAttributes } from '../../helpers/internal/utils';

import {
  AnimationSettingsProvider,
  FormFieldProvider,
} from '../../helpers/internal/contexts';
import {
  useMotionRootDisabled,
  usePressState,
} from '../../helpers/internal/motion';
import type { PressableRef, ViewRef } from '../../helpers/internal/types';
import { Checkbox } from '../checkbox';
import { Radio } from '../radio';
import { Switch } from '../switch';
import { DISPLAY_NAME } from './control-field.constants';
import { ControlFieldProvider, useControlField } from './control-field.context';
import { controlFieldClassNames } from './control-field.styles';
import type {
  ControlFieldContextValue,
  ControlFieldIndicatorProps,
  ControlFieldProps,
  ControlFieldRenderProps,
} from './control-field.types';

/** The field's state as data attributes, shared with the indicator */
const ControlFieldDataContext = createContext(
  toDataAttributes({
    selected: false,
    pressed: false,
    disabled: false,
    invalid: false,
  })
);

// --------------------------------------------------

const ControlField = forwardRef<PressableRef, ControlFieldProps>(
  (props, ref) => {
    const {
      children,
      className,
      isSelected,
      onSelectedChange,
      isDisabled = false,
      isInvalid = false,
      isRequired = false,
      onPressIn,
      onPressOut,
      animation,
      ...restProps
    } = props;

    const renderProps: ControlFieldRenderProps = useMemo(
      () => ({
        isSelected,
        isDisabled: isDisabled ?? false,
        isInvalid: isInvalid ?? false,
      }),
      [isSelected, isDisabled, isInvalid]
    );

    const content =
      typeof children === 'function' ? children(renderProps) : children;

    const rootClassName = controlFieldClassNames.root({
      className,
    });

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const animationSettingsContextValue = useMemo(
      () => ({
        isAllAnimationsDisabled,
      }),
      [isAllAnimationsDisabled]
    );

    // React state, so the indicator (Switch, Checkbox) styles and animates it
    // through `data-pressed`
    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const handlePress = (e: GestureResponderEvent) => {
      if (!isDisabled && onSelectedChange && isSelected !== undefined) {
        onSelectedChange(!isSelected);

        if (props.onPress && typeof props.onPress === 'function') {
          props.onPress(e);
        }
      }
    };

    const contextValue: ControlFieldContextValue = useMemo(
      () => ({
        isSelected,
        onSelectedChange,
        isDisabled,
        isInvalid,
        isPressed,
      }),
      [isSelected, onSelectedChange, isDisabled, isInvalid, isPressed]
    );

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          selected: isSelected,
          pressed: isPressed,
          disabled: isDisabled,
          invalid: isInvalid,
        }),
      [isSelected, isPressed, isDisabled, isInvalid]
    );

    const formFieldContextValue = useMemo(
      () => ({
        isDisabled: isDisabled ?? false,
        isInvalid: isInvalid ?? false,
        isRequired: isRequired ?? false,
        hasFieldPadding: false,
      }),
      [isDisabled, isInvalid, isRequired]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <FormFieldProvider value={formFieldContextValue}>
          <ControlFieldProvider value={contextValue}>
            <ControlFieldDataContext.Provider value={dataAttributes}>
              <Pressable
                ref={ref}
                className={rootClassName}
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={isDisabled}
                {...restProps}
                {...dataAttributes}
              >
                {content}
              </Pressable>
            </ControlFieldDataContext.Provider>
          </ControlFieldProvider>
        </FormFieldProvider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const ControlFieldIndicator = forwardRef<ViewRef, ControlFieldIndicatorProps>(
  (props, ref) => {
    const { children, className, variant = 'switch', ...restProps } = props;
    const { isSelected, onSelectedChange, isDisabled, isInvalid } =
      useControlField();
    const dataAttributes = useContext(ControlFieldDataContext);

    const indicatorClassName = controlFieldClassNames.indicator({
      className,
    });

    const enhancedChildren = useMemo(() => {
      if (children) {
        if (typeof children !== 'object') return children;

        const child = children as React.ReactElement;

        return cloneElement(child, {
          // Only pass props from context if child doesn't already have them
          ...(isSelected !== undefined &&
            !hasProp(child, 'isSelected') && { isSelected }),
          ...(onSelectedChange &&
            !hasProp(child, 'onSelectedChange') && { onSelectedChange }),
          ...(isDisabled !== undefined &&
            !hasProp(child, 'isDisabled') && { isDisabled }),
          ...(isInvalid !== undefined &&
            !hasProp(child, 'isInvalid') && { isInvalid }),
        });
      }

      // Render default component based on variant when no children provided
      if (variant === 'checkbox') {
        return (
          <Checkbox
            isSelected={isSelected}
            onSelectedChange={onSelectedChange}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
          />
        );
      }

      if (variant === 'radio') {
        return (
          <Radio
            isSelected={isSelected}
            onSelectedChange={onSelectedChange}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
          />
        );
      }

      return (
        <Switch
          isSelected={isSelected}
          onSelectedChange={onSelectedChange}
          isDisabled={isDisabled}
        />
      );
    }, [
      children,
      variant,
      isSelected,
      onSelectedChange,
      isDisabled,
      isInvalid,
    ]);

    return (
      <View
        ref={ref}
        className={indicatorClassName}
        {...restProps}
        {...dataAttributes}
      >
        {enhancedChildren}
      </View>
    );
  }
);

// --------------------------------------------------

ControlField.displayName = DISPLAY_NAME.CONTROL_FIELD;
ControlFieldIndicator.displayName = DISPLAY_NAME.CONTROL_FIELD_INDICATOR;

/**
 * Compound ControlField component with sub-components
 *
 * @component ControlField - Wrapper that provides consistent layout and interaction for form controls.
 * Handles press events to toggle selection state and manages disabled states.
 *
 * @component ControlField.Indicator - Container for the control component (Switch, Checkbox, Radio).
 * Automatically passes down isSelected, onSelectedChange, isDisabled, and isInvalid props.
 *
 * Props flow from ControlField to sub-components via context. The root and
 * the indicator carry `data-selected`, `data-pressed`, `data-disabled` and
 * `data-invalid`, so each state's look is a class.
 */
const CompoundControlField = Object.assign(ControlField, {
  /** @optional Container for control component */
  Indicator: ControlFieldIndicator,
});

export { useControlField } from './control-field.context';
export default CompoundControlField;
