import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import {
  AnimationSettingsProvider,
  useFormField,
} from '../../helpers/internal/contexts';
import type { TextInputComponent, ViewRef } from '../../helpers/internal/types';
import { createContext } from '../../helpers/internal/utils';
import { Input } from '../input';
import { useInputGroupRootAnimation } from './input-group.animation';
import { DISPLAY_NAME } from './input-group.constants';
import { inputGroupClassNames } from './input-group.styles';
import type {
  InputGroupContextType,
  InputGroupInputProps,
  InputGroupPrefixProps,
  InputGroupProps,
  InputGroupSuffixProps,
} from './input-group.types';

const [InputGroupProvider, useInputGroup] =
  createContext<InputGroupContextType>({
    name: 'InputGroupContext',
    strict: false,
  });

// --------------------------------------------------

const InputGroupRoot = forwardRef<ViewRef, InputGroupProps>((props, ref) => {
  const {
    children,
    animation,
    isDisabled: localIsDisabled,
    ...restProps
  } = props;

  const formField = useFormField();
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;

  const [prefixWidth, setPrefixWidth] = useState(0);
  const [suffixWidth, setSuffixWidth] = useState(0);
  const prefixOwnerRef = useRef<unknown>(null);
  const suffixOwnerRef = useRef<unknown>(null);

  const { isAllAnimationsDisabled } = useInputGroupRootAnimation({ animation });

  const animationSettingsContextValue = useMemo(
    () => ({ isAllAnimationsDisabled }),
    [isAllAnimationsDisabled]
  );

  const inputGroupContextValue = useMemo<InputGroupContextType>(
    () => ({
      isDisabled,
      prefixWidth,
      suffixWidth,
      setPrefixWidth,
      setSuffixWidth,
      prefixOwnerRef,
      suffixOwnerRef,
    }),
    [isDisabled, prefixWidth, suffixWidth]
  );

  return (
    <InputGroupProvider value={inputGroupContextValue}>
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <View ref={ref} {...restProps}>
          {children}
        </View>
      </AnimationSettingsProvider>
    </InputGroupProvider>
  );
});

// --------------------------------------------------

const InputGroupPrefix = forwardRef<ViewRef, InputGroupPrefixProps>(
  (props, ref) => {
    const {
      children,
      className,
      isDecorative = false,
      onLayout: onLayoutProp,
      ...restProps
    } = props;

    const context = useInputGroup();
    const formField = useFormField();
    const setPrefixWidth = context?.setPrefixWidth;
    const prefixOwnerRef = context?.prefixOwnerRef;
    const widthRef = useRef(0);
    const isDisabled = context?.isDisabled ?? formField?.isDisabled ?? false;

    const onLayout = useCallback(
      (event: LayoutChangeEvent) => {
        widthRef.current = event.nativeEvent.layout.width;
        setPrefixWidth?.(widthRef.current);
        onLayoutProp?.(event);
      },
      [setPrefixWidth, onLayoutProp]
    );

    // Restores the last width when the effect runs again without a new layout
    // event, e.g. after a hidden screen is shown
    useLayoutEffect(() => {
      if (prefixOwnerRef) prefixOwnerRef.current = widthRef;
      if (widthRef.current > 0) setPrefixWidth?.(widthRef.current);
    }, [setPrefixWidth, prefixOwnerRef]);

    // Runs after the layout effect of a prefix that takes over in the same
    // commit, which keeps the padding until its first layout event
    useEffect(() => {
      return () => {
        if (prefixOwnerRef?.current === widthRef) setPrefixWidth?.(0);
      };
    }, [setPrefixWidth, prefixOwnerRef]);

    const prefixClassName = inputGroupClassNames.prefix({
      className,
      isDisabled,
    });

    return (
      <View
        ref={ref}
        className={prefixClassName}
        onLayout={onLayout}
        pointerEvents={isDecorative || isDisabled ? 'none' : undefined}
        accessibilityElementsHidden={isDecorative || undefined}
        importantForAccessibility={
          isDecorative ? 'no-hide-descendants' : undefined
        }
        {...restProps}
      >
        {children}
      </View>
    );
  }
);

// --------------------------------------------------

const InputGroupSuffix = forwardRef<ViewRef, InputGroupSuffixProps>(
  (props, ref) => {
    const {
      children,
      className,
      isDecorative = false,
      onLayout: onLayoutProp,
      ...restProps
    } = props;

    const context = useInputGroup();
    const formField = useFormField();
    const setSuffixWidth = context?.setSuffixWidth;
    const suffixOwnerRef = context?.suffixOwnerRef;
    const widthRef = useRef(0);
    const isDisabled = context?.isDisabled ?? formField?.isDisabled ?? false;

    const suffixClassName = inputGroupClassNames.suffix({
      className,
      isDisabled,
    });

    const onLayout = useCallback(
      (event: LayoutChangeEvent) => {
        widthRef.current = event.nativeEvent.layout.width;
        setSuffixWidth?.(widthRef.current);
        onLayoutProp?.(event);
      },
      [setSuffixWidth, onLayoutProp]
    );

    // Restores the last width when the effect runs again without a new layout
    // event, e.g. after a hidden screen is shown
    useLayoutEffect(() => {
      if (suffixOwnerRef) suffixOwnerRef.current = widthRef;
      if (widthRef.current > 0) setSuffixWidth?.(widthRef.current);
    }, [setSuffixWidth, suffixOwnerRef]);

    // Runs after the layout effect of a suffix that takes over in the same
    // commit, which keeps the padding until its first layout event
    useEffect(() => {
      return () => {
        if (suffixOwnerRef?.current === widthRef) setSuffixWidth?.(0);
      };
    }, [setSuffixWidth, suffixOwnerRef]);

    return (
      <View
        ref={ref}
        className={suffixClassName}
        onLayout={onLayout}
        pointerEvents={isDecorative || isDisabled ? 'none' : undefined}
        accessibilityElementsHidden={isDecorative || undefined}
        importantForAccessibility={
          isDecorative ? 'no-hide-descendants' : undefined
        }
        {...restProps}
      >
        {children}
      </View>
    );
  }
);

// --------------------------------------------------

const InputGroupInput: TextInputComponent<InputGroupInputProps> = forwardRef(
  (props, ref) => {
    const { style, isDisabled: localIsDisabled, ...restProps } = props;

    const context = useInputGroup();
    const isDisabled = localIsDisabled ?? context?.isDisabled ?? undefined;

    const autoPaddingStyle = useMemo(() => {
      // Use logical padding (start/end) so the measured Prefix width always
      // pads the leading edge and the Suffix width the trailing edge, keeping
      // the input content clear of the affixes in both LTR and RTL layouts.
      const paddingStart =
        context?.prefixWidth && context.prefixWidth > 0
          ? context.prefixWidth
          : undefined;
      const paddingEnd =
        context?.suffixWidth && context.suffixWidth > 0
          ? context.suffixWidth
          : undefined;

      if (paddingStart === undefined && paddingEnd === undefined) {
        return undefined;
      }

      return { paddingStart, paddingEnd };
    }, [context?.prefixWidth, context?.suffixWidth]);

    return (
      <Input
        ref={ref}
        style={[autoPaddingStyle, style]}
        isDisabled={isDisabled}
        {...restProps}
      />
    );
  }
);

// --------------------------------------------------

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
  Input: InputGroupInput,
});

export default CompoundInputGroup;
