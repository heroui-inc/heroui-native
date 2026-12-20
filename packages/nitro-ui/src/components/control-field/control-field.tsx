import { cloneElement, isValidElement, useCallback, useMemo, useRef, type ReactElement } from 'react';
import { View } from 'nitro-ui-renderer';
import { FormFieldContext } from '../../helpers/internal/contexts';
import { usePress } from '../../primitives';
import { Checkbox } from '../checkbox';
import { Switch } from '../switch';
import { DISPLAY_NAME } from './control-field.constants';
import { ControlFieldContext, useControlField, type ControlFieldContextValue } from './control-field.context';
import { controlFieldClassNames } from './control-field.styles';
import type { ControlFieldIndicatorProps, ControlFieldProps } from './control-field.types';

/**
 * A pressable row that toggles its control, like heroui-native's ControlField. The whole row
 * takes the press; the control inside shows the press feedback but has no gesture of its own.
 */
function ControlFieldRoot({
  children,
  className,
  isSelected,
  onSelectedChange,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: ControlFieldProps) {
  const pressedListeners = useRef(new Set<(pressed: boolean) => void>());
  const subscribePressed = useCallback((listener: (pressed: boolean) => void) => {
    pressedListeners.current.add(listener);
    return () => {
      pressedListeners.current.delete(listener);
    };
  }, []);
  const notifyPressed = (pressed: boolean) => pressedListeners.current.forEach((listener) => listener(pressed));

  const gestureRecognizers = usePress({
    onPress: () => {
      if (onSelectedChange && isSelected !== undefined) {
        onSelectedChange(!isSelected);
        onPress?.();
      }
    },
    onPressIn: () => {
      notifyPressed(true);
      onPressIn?.();
    },
    onPressOut: () => {
      notifyPressed(false);
      onPressOut?.();
    },
    isDisabled,
    scale: false,
  });

  const context = useMemo<ControlFieldContextValue>(
    () => ({ isSelected, onSelectedChange, isDisabled, isInvalid, subscribePressed }),
    [isSelected, onSelectedChange, isDisabled, isInvalid, subscribePressed]
  );
  const formField = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );

  const content = typeof children === 'function' ? children({ isSelected, isDisabled, isInvalid }) : children;

  return (
    <FormFieldContext.Provider value={formField}>
      <ControlFieldContext.Provider value={context}>
        <View
          className={controlFieldClassNames.root({ className })}
          gestureRecognizers={gestureRecognizers}
          {...rest}
        >
          {content}
        </View>
      </ControlFieldContext.Provider>
    </FormFieldContext.Provider>
  );
}

// --------------------------------------------------

function ControlFieldIndicator({ children, className, variant = 'switch', ...rest }: ControlFieldIndicatorProps) {
  const field = useControlField();
  const { isSelected, onSelectedChange, isDisabled, isInvalid } = field ?? {};

  let control = children;
  if (isValidElement(children)) {
    const child = children as ReactElement<Record<string, unknown>>;
    const has = (name: string) => child.props[name] !== undefined;
    control = cloneElement(child, {
      ...(isSelected !== undefined && !has('isSelected') && { isSelected }),
      ...(onSelectedChange && !has('onSelectedChange') && { onSelectedChange }),
      ...(isDisabled !== undefined && !has('isDisabled') && { isDisabled }),
      ...(isInvalid !== undefined && !has('isInvalid') && { isInvalid }),
    });
  } else if (children === undefined && variant === 'checkbox') {
    control = (
      <Checkbox
        isSelected={isSelected}
        onSelectedChange={onSelectedChange}
        isDisabled={isDisabled}
        isInvalid={isInvalid}
      />
    );
  } else if (children === undefined) {
    control = <Switch isSelected={isSelected} onSelectedChange={onSelectedChange} isDisabled={isDisabled} />;
  }

  return (
    <View className={controlFieldClassNames.indicator({ className })} {...rest}>
      {control}
    </View>
  );
}

// --------------------------------------------------

ControlFieldRoot.displayName = DISPLAY_NAME.CONTROL_FIELD;
ControlFieldIndicator.displayName = DISPLAY_NAME.CONTROL_FIELD_INDICATOR;

/**
 * Compound ControlField component
 *
 * @component ControlField - A pressable row that toggles its control and shares its state with
 * Label and Description.
 * @component ControlField.Indicator - The control: a Switch by default, or the child it is given.
 */
const CompoundControlField = Object.assign(ControlFieldRoot, {
  /** The field's control */
  Indicator: ControlFieldIndicator,
});

export { useControlField };
export default CompoundControlField;
