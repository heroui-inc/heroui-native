import { Children, createContext, isValidElement, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { View, type ViewRef } from 'nitro-ui-renderer';
import { useFormField } from '../../helpers/internal/contexts';
import { useMergedRef, useViewWidth } from '../../helpers/internal/hooks';
import Input from '../input/input';
import { DISPLAY_NAME } from './input-group.constants';
import { inputGroupClassNames } from './input-group.styles';
import type {
  InputGroupContextValue,
  InputGroupInputProps,
  InputGroupPrefixProps,
  InputGroupProps,
  InputGroupSuffixProps,
} from './input-group.types';

const InputGroupContext = createContext<InputGroupContextValue | undefined>(undefined);

/** The enclosing InputGroup's state, or undefined outside one. */
export const useInputGroup = () => useContext(InputGroupContext);

/** Prefix and Suffix draw over the Input; NitroUI has no z-index, so they render after it. */
function isAffix(child: ReactNode) {
  return isValidElement(child) && (child.type === InputGroupPrefix || child.type === InputGroupSuffix);
}

// --------------------------------------------------

function InputGroupRoot({ children, animation: _animation, isDisabled: localIsDisabled, ...rest }: InputGroupProps) {
  const formField = useFormField();
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;
  const [prefixWidth, setPrefixWidth] = useState(0);
  const [suffixWidth, setSuffixWidth] = useState(0);

  const contextValue = useMemo<InputGroupContextValue>(
    () => ({ isDisabled, prefixWidth, suffixWidth, setPrefixWidth, setSuffixWidth }),
    [isDisabled, prefixWidth, suffixWidth]
  );

  const items = Children.toArray(children);
  const ordered = [...items.filter((child) => !isAffix(child)), ...items.filter(isAffix)];

  return (
    <InputGroupContext.Provider value={contextValue}>
      <View {...rest}>{ordered}</View>
    </InputGroupContext.Provider>
  );
}

// --------------------------------------------------

function InputGroupDecorator({
  ref,
  children,
  className,
  isDecorative = false,
  side,
  ...rest
}: InputGroupPrefixProps & { side: 'prefix' | 'suffix' }) {
  const context = useInputGroup();
  const formField = useFormField();
  const isDisabled = context?.isDisabled ?? formField?.isDisabled ?? false;
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);
  const setWidth = side === 'prefix' ? context?.setPrefixWidth : context?.setSuffixWidth;
  useViewWidth(view, setWidth);
  // Gone: the Input drops its padding.
  useLayoutEffect(() => () => setWidth?.(0), [setWidth]);

  const classes =
    side === 'prefix'
      ? inputGroupClassNames.prefix({ isDisabled, className })
      : inputGroupClassNames.suffix({ isDisabled, className });

  return (
    <View ref={mergedRef} className={classes} isUserInteractionEnabled={!(isDecorative || isDisabled)} {...rest}>
      {children}
    </View>
  );
}

function InputGroupPrefix(props: InputGroupPrefixProps) {
  return <InputGroupDecorator side="prefix" {...props} />;
}

function InputGroupSuffix(props: InputGroupSuffixProps) {
  return <InputGroupDecorator side="suffix" {...props} />;
}

// --------------------------------------------------

function InputGroupInput({ layout, isDisabled: localIsDisabled, ...rest }: InputGroupInputProps) {
  const context = useInputGroup();
  const isDisabled = localIsDisabled ?? context?.isDisabled ?? undefined;
  const prefixWidth = context?.prefixWidth ?? 0;
  const suffixWidth = context?.suffixWidth ?? 0;

  // The affixes' widths pad the field, keeping the text clear of them.
  const finalLayout = useMemo(
    () => ({
      ...(prefixWidth > 0 ? { paddingLeft: prefixWidth } : undefined),
      ...(suffixWidth > 0 ? { paddingRight: suffixWidth } : undefined),
      ...layout,
    }),
    [prefixWidth, suffixWidth, layout]
  );

  return <Input layout={finalLayout} isDisabled={isDisabled} {...rest} />;
}

// --------------------------------------------------

InputGroupRoot.displayName = DISPLAY_NAME.INPUT_GROUP;
InputGroupPrefix.displayName = DISPLAY_NAME.INPUT_GROUP_PREFIX;
InputGroupSuffix.displayName = DISPLAY_NAME.INPUT_GROUP_SUFFIX;
InputGroupInput.displayName = DISPLAY_NAME.INPUT_GROUP_INPUT;

/**
 * Compound InputGroup component, like heroui-native's.
 *
 * @component InputGroup - Layout container for Prefix, Input and Suffix. It measures the affixes
 * and pads the Input with their widths.
 * @component InputGroup.Prefix - Absolutely positioned on the Input's leading side.
 * `isDecorative` lets touches through to the Input.
 * @component InputGroup.Suffix - Absolutely positioned on the Input's trailing side.
 * @component InputGroup.Input - Input, padded clear of the affixes.
 */
const CompoundInputGroup = Object.assign(InputGroupRoot, {
  /** Leading content, absolutely positioned */
  Prefix: InputGroupPrefix,
  /** Trailing content, absolutely positioned */
  Suffix: InputGroupSuffix,
  /** Input, with all Input props */
  Input: InputGroupInput,
});

export default CompoundInputGroup;
