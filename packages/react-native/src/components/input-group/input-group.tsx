import { memo, useMemo, type ReactElement } from 'react';
import { View } from 'react-native';
import { AnimationSettingsProvider } from '../../helpers/internal/contexts';
import { useMotionRootDisabled } from '../../helpers/internal/motion';
import { toDataAttributes } from '../../helpers/internal/utils';
import { Input } from '../input';
import type { InputPropsWithNativeRef } from '../input/input.types';
import { DISPLAY_NAME } from './input-group.constants';
import {
  StoreProvider,
  useDecorator,
  useInput,
  useRoot,
} from './input-group.hooks';
import { inputGroupClassNames } from './input-group.styles';
import type {
  InputGroupInputProps,
  InputGroupPrefixProps,
  InputGroupProps,
  InputGroupSuffixProps,
} from './input-group.types';

function InputGroupRoot({
  ref,
  children,
  animation,
  isDisabled,
  ...restProps
}: InputGroupProps) {
  const store = useRoot(isDisabled);
  const isAllAnimationsDisabled = useMotionRootDisabled(animation);
  const animationSettings = useMemo(
    () => ({ isAllAnimationsDisabled }),
    [isAllAnimationsDisabled]
  );

  return (
    <StoreProvider value={store}>
      <AnimationSettingsProvider value={animationSettings}>
        <View ref={ref} {...restProps}>
          {children}
        </View>
      </AnimationSettingsProvider>
    </StoreProvider>
  );
}

type DecoratorProps = {
  prefix: InputGroupPrefixProps;
  suffix: InputGroupSuffixProps;
};

function createDecorator<Side extends keyof DecoratorProps>(side: Side) {
  return memo(function InputGroupDecorator({
    ref,
    className,
    isDecorative = false,
    onLayout: onLayoutProp,
    ...restProps
  }: DecoratorProps[Side]) {
    const { isDisabled, onLayout } = useDecorator(side, onLayoutProp);

    return (
      <View
        ref={ref}
        className={inputGroupClassNames[side]({ className })}
        onLayout={onLayout}
        pointerEvents={isDecorative || isDisabled ? 'none' : undefined}
        accessibilityElementsHidden={isDecorative || undefined}
        importantForAccessibility={
          isDecorative ? 'no-hide-descendants' : undefined
        }
        {...restProps}
        {...toDataAttributes({ disabled: isDisabled })}
      />
    );
  });
}

const InputGroupPrefix = createDecorator('prefix');
const InputGroupSuffix = createDecorator('suffix');

function InputGroupInput(props: InputPropsWithNativeRef): ReactElement;
function InputGroupInput(props: InputGroupInputProps): ReactElement;
function InputGroupInput({
  style,
  isDisabled: localIsDisabled,
  ...restProps
}: InputPropsWithNativeRef) {
  const { isDisabled, padding } = useInput(localIsDisabled);
  const inputStyle = useMemo(() => {
    if (!padding) return style;
    return style ? [padding, style] : padding;
  }, [padding, style]);

  return <Input style={inputStyle} isDisabled={isDisabled} {...restProps} />;
}

const MemoizedInput = memo(InputGroupInput) as typeof InputGroupInput;

InputGroupRoot.displayName = DISPLAY_NAME.INPUT_GROUP;
InputGroupPrefix.displayName = DISPLAY_NAME.INPUT_GROUP_PREFIX;
InputGroupSuffix.displayName = DISPLAY_NAME.INPUT_GROUP_SUFFIX;
InputGroupInput.displayName = DISPLAY_NAME.INPUT_GROUP_INPUT;

/**
 * Compound InputGroup component with sub-components.
 *
 * @component InputGroup - Layout container (plain View) that wraps
 * Prefix, Input, and Suffix. Provides animation settings and a
 * measurement context so Prefix/Suffix widths are automatically applied
 * as padding on the Input.
 *
 * @component InputGroup.Prefix - Absolutely positioned View anchored to
 * the leading (inline-start) side of the Input. Its measured width is applied
 * as `paddingStart` on InputGroup.Input automatically. Set `isDecorative`
 * to make touches pass through to the Input and hide from accessibility.
 *
 * @component InputGroup.Suffix - Absolutely positioned View anchored to
 * the trailing (inline-end) side of the Input. Its measured width is applied
 * as `paddingEnd` on InputGroup.Input automatically. Set `isDecorative`
 * to make touches pass through to the Input and hide from accessibility.
 *
 * @component InputGroup.Input - Pass-through to the Input component.
 * Accepts all Input props directly (value, onChangeText, isDisabled, etc.).
 * Automatically receives paddingStart/paddingEnd from measured Prefix/Suffix.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/input-group
 */
const CompoundInputGroup = Object.assign(InputGroupRoot, {
  /** Absolutely positioned View for leading prefix content */
  Prefix: InputGroupPrefix,
  /** Absolutely positioned View for trailing suffix content */
  Suffix: InputGroupSuffix,
  /** Pass-through to Input — accepts all Input props directly */
  Input: MemoizedInput,
});

export default CompoundInputGroup;
