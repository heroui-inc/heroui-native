import { createContext, forwardRef, useContext, useMemo } from 'react';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';
import {
  AnimatedCheckIcon,
  CheckIcon,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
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
import type { ViewRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as CheckboxPrimitives from '../../primitives/checkbox';
import * as CheckboxPrimitivesTypes from '../../primitives/checkbox/checkbox.types';
import { useCheckboxGroupItem } from '../checkbox-group/checkbox-group.context';
import { useControlField } from '../control-field/control-field.context';
import { useCheckMotion } from './checkbox.animation';
import {
  DEFAULT_HIT_SLOP,
  DISPLAY_NAME,
  INDICATOR_MOTION,
  ROOT_MOTION,
} from './checkbox.constants';
import { checkboxClassNames, checkboxStyleSheet } from './checkbox.styles';
import type {
  CheckboxBackgroundProps,
  CheckboxIndicatorProps,
  CheckboxProps,
  CheckboxRenderProps,
} from './checkbox.types';

/**
 * Root and indicator resolve `className` before Reanimated sees the style,
 * so a change of class between states (through the data attributes) runs as
 * a CSS transition. The library's own values go through `motionLayer`,
 * never through the app's `style`.
 */
const MotionCheckboxRoot = createMotionComponent(CheckboxPrimitives.Root);
const MotionCheckboxIndicator = createMotionComponent(
  CheckboxPrimitives.Indicator
);

const useCheckbox = CheckboxPrimitives.useCheckboxContext;

/** The root's state as data attributes, shared with the indicator and icon */
const CheckboxDataContext = createContext(
  toDataAttributes({
    selected: false,
    pressed: false,
    disabled: false,
    invalid: false,
  })
);

/** The check icons take their color from a class (`colorClassName`) */
const StyledAnimatedCheckIcon = withUniwind(AnimatedCheckIcon);
const StyledCheckIcon = withUniwind(CheckIcon);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the checkbox
 * content (clipped by the root's `overflow: hidden`). With no `children`,
 * the active library theme decides the default content: `glass` renders a
 * `GlassView` blur layer; other themes render nothing. Pass `children` to
 * host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const CheckboxBackground = forwardRef<ViewRef, CheckboxBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = checkboxClassNames.background({ className });

    return (
      <ThemeBackground
        ref={ref}
        className={backgroundClassName}
        fallbackColor="default"
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const CheckboxRoot = forwardRef<CheckboxPrimitivesTypes.RootRef, CheckboxProps>(
  (props, ref) => {
    const {
      children,
      isSelected: isSelectedProp,
      onSelectedChange: onSelectedChangeProp,
      isDisabled: isDisabledProp,
      isInvalid: isInvalidProp,
      variant,
      hitSlop = DEFAULT_HIT_SLOP,
      className,
      style,
      onPressIn,
      onPressOut,
      animation,
      background,
      ...restProps
    } = props;

    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    // Inside a CheckboxGroup.Item the checkbox shows and toggles that option
    // (explicit props win)
    const groupItem = useCheckboxGroupItem();
    const isSelected = isSelectedProp ?? groupItem?.isSelected;
    const isDisabled = isDisabledProp ?? groupItem?.isDisabled ?? false;
    const isInvalid = isInvalidProp ?? groupItem?.isInvalid ?? false;
    const onSelectedChange =
      onSelectedChangeProp ?? groupItem?.onSelectedChange;
    const finalVariant = variant ?? groupItem?.variant ?? 'primary';

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const controlField = useControlField();

    const {
      isPressed: isCheckboxPressed,
      handlePressIn,
      handlePressOut,
    } = usePressState({ onPressIn, onPressOut });

    // Pressing anywhere on an enclosing ControlField or CheckboxGroup.Item
    // presses the checkbox too
    const isPressed =
      isCheckboxPressed ||
      (controlField?.isPressed ?? false) ||
      (groupItem?.isPressed ?? false);

    const rootClassName = checkboxClassNames.root({
      variant: finalVariant,
      className,
    });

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

    const transition = useMotionTransition({
      animation,
      defaults: ROOT_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ base: checkboxStyleSheet.borderCurve, transition }),
      [transition]
    );

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    const renderProps: CheckboxRenderProps = {
      isSelected,
      isInvalid,
      isDisabled,
      isPressed,
    };

    const content =
      typeof children === 'function'
        ? children(renderProps)
        : (children ?? <CheckboxIndicator />);

    /**
     * Background layer rendered behind the checkbox content.
     * - `undefined`: theme-aware default for the secondary variant (while
     *   valid — the invalid unselected state paints a transparent
     *   background) when the active theme registers default background
     *   content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     */
    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground &&
        finalVariant === 'secondary' &&
        !isInvalid ? (
        <CheckboxBackground />
      ) : null;

    // The item is the accessible `role="checkbox"` already, so the checkbox
    // inside it is hidden: otherwise every option is announced twice
    const nestedInGroupA11yProps = groupItem
      ? ({
          'role': 'none',
          'aria-hidden': true,
          'accessibilityElementsHidden': true,
          'importantForAccessibility': 'no-hide-descendants',
          'focusable': false,
        } as const)
      : undefined;

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <CheckboxDataContext.Provider value={dataAttributes}>
          <MotionCheckboxRoot
            ref={ref}
            className={rootClassName}
            style={resolvePressableStyle(style, isPressed)}
            motionLayer={motionLayer}
            isSelected={isSelected}
            onSelectedChange={onSelectedChange}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
            hitSlop={hitSlop}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            {...nestedInGroupA11yProps}
            {...restProps}
            {...dataAttributes}
          >
            {backgroundElement}
            {content}
          </MotionCheckboxRoot>
        </CheckboxDataContext.Provider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const CheckboxIndicator = forwardRef<
  CheckboxPrimitivesTypes.IndicatorRef,
  CheckboxIndicatorProps
>((props, ref) => {
  const { children, iconProps, className, style, animation, ...restProps } =
    props;

  const { isSelected, isDisabled, isInvalid } = useCheckbox();
  const dataAttributes = useContext(CheckboxDataContext);
  const isPressed = dataAttributes['data-pressed'];

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const indicatorClassName = checkboxClassNames.indicator({ className });

  const transition = useMotionTransition({
    animation,
    defaults: INDICATOR_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  const checkMotion = useCheckMotion({ animation, isAllAnimationsDisabled });

  const renderProps: CheckboxRenderProps = {
    isSelected,
    isInvalid: isInvalid ?? false,
    isDisabled: isDisabled ?? false,
    isPressed,
  };

  // The icon's color comes from a class, matched against the same state
  const iconColorProps = {
    className: iconProps?.className,
    color: iconProps?.color,
    colorClassName: checkboxClassNames.icon({
      className: iconProps?.colorClassName,
    }),
    ...dataAttributes,
  };

  const content =
    typeof children === 'function'
      ? children(renderProps)
      : (children ??
        (checkMotion ? (
          <StyledAnimatedCheckIcon
            size={iconProps?.size}
            strokeWidth={iconProps?.strokeWidth}
            isSelected={isSelected}
            motion={checkMotion}
            {...iconColorProps}
          />
        ) : (
          <View className="translate-y-px">
            <StyledCheckIcon size={iconProps?.size} {...iconColorProps} />
          </View>
        )));

  return (
    <MotionCheckboxIndicator
      ref={ref}
      className={indicatorClassName}
      style={style}
      motionLayer={motionLayer}
      {...restProps}
      {...dataAttributes}
    >
      {content}
    </MotionCheckboxIndicator>
  );
});

// --------------------------------------------------

CheckboxRoot.displayName = DISPLAY_NAME.CHECKBOX_ROOT;
CheckboxIndicator.displayName = DISPLAY_NAME.CHECKBOX_INDICATOR;
CheckboxBackground.displayName = DISPLAY_NAME.CHECKBOX_BACKGROUND;

/**
 * Compound Checkbox component with sub-components
 *
 * @component Checkbox - Main container that handles selection state and user
 * interaction. Renders the default indicator with a checkmark if no children
 * are provided. Every state (`data-selected`, `data-pressed`,
 * `data-disabled`, `data-invalid`) is a data attribute, so each state's look
 * is a class; changes between states run as Reanimated CSS transitions timed
 * by the `animation` prop. Supports render function children.
 *
 * @component Checkbox.Indicator - Optional checkmark container that fades,
 * slides and scales in when selected. Renders the default check icon, whose
 * stroke draws in, if no children are provided. Same data attributes as the
 * root.
 *
 * @component Checkbox.Background - Absolute-fill background container behind the
 * checkbox content. With no children, the active library theme decides the
 * default content (e.g. a glass blur layer)
 *
 * Props flow from Checkbox to sub-components via context (isSelected, isPressed).
 * The checkbox supports controlled and uncontrolled modes through isSelected/onSelectedChange.
 * Integrates with ControlField: pressing the field presses the checkbox. Inside a
 * CheckboxGroup.Item it takes its state and variant from the item.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/checkbox
 */
const CompoundCheckbox = Object.assign(CheckboxRoot, {
  /** @optional Custom indicator with fade, slide and scale animations */
  Indicator: CheckboxIndicator,
  /** Checkbox background - absolute-fill container behind the checkbox content */
  Background: CheckboxBackground,
});

export { useCheckbox };
export default CompoundCheckbox;
