import { createContext, forwardRef, useContext, useMemo } from 'react';
import { View } from 'react-native';
import {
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
import * as RadioPrimitives from '../../primitives/radio';
import { useControlField } from '../control-field/control-field.context';
import { useRadioGroupItem } from '../radio-group/radio-group.context';
import {
  DEFAULT_HIT_SLOP,
  DISPLAY_NAME,
  INDICATOR_MOTION,
  INDICATOR_THUMB_MOTION,
  ROOT_MOTION,
} from './radio.constants';
import { radioClassNames, radioStyleSheet } from './radio.styles';
import type {
  RadioIndicatorBackgroundProps,
  RadioIndicatorProps,
  RadioIndicatorThumbProps,
  RadioProps,
  RadioRenderProps,
} from './radio.types';

const useRadio = RadioPrimitives.useRadioContext;

/**
 * Every part resolves `className` before Reanimated sees the style, so a
 * change of class between states (through the data attributes) runs as a
 * CSS transition. The library's own values go through `motionLayer`, never
 * through the app's `style`.
 */
const MotionRadioRoot = createMotionComponent(RadioPrimitives.Root);
const MotionRadioIndicator = createMotionComponent(RadioPrimitives.Indicator);
const MotionRadioIndicatorThumb = createMotionComponent(View);

/** The root's state as data attributes, carried by every part */
const RadioDataContext = createContext(
  toDataAttributes({
    selected: false,
    pressed: false,
    disabled: false,
    invalid: false,
  })
);

/** The data attributes every part carries */
function useRadioDataAttributes() {
  return useContext(RadioDataContext);
}

/** The transition of a part inside the radio, from its own `animation` */
function usePartMotionLayer(
  animation: RadioIndicatorProps['animation'],
  defaults: typeof INDICATOR_MOTION | typeof INDICATOR_THUMB_MOTION,
  base?: MotionLayer['base']
): MotionLayer {
  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const transition = useMotionTransition({
    animation,
    defaults,
    isAllAnimationsDisabled,
  });

  return useMemo(() => ({ base, transition }), [base, transition]);
}

// --------------------------------------------------

/**
 * Radio root component.
 *
 * Operates in two modes:
 * - **Standalone**: Renders a Pressable trigger with `isSelected`/`onSelectedChange`.
 * - **Inside RadioGroupItem**: Detects parent context automatically, derives state from
 *   the RadioGroupItem, and pressing selects this item in the group.
 */
const RadioRoot = forwardRef<RadioPrimitives.RootRef, RadioProps>(
  (props, ref) => {
    const {
      children,
      isSelected: isSelectedProp,
      onSelectedChange: onSelectedChangeProp,
      isDisabled: isDisabledProp,
      isInvalid: isInvalidProp,
      variant: variantProp,
      hitSlop = DEFAULT_HIT_SLOP,
      className,
      style,
      onPressIn,
      onPressOut,
      animation,
      ...restProps
    } = props;

    // Detect RadioGroupItem context (non-strict: returns undefined outside a group)
    const radioGroupItemContext = useRadioGroupItem();

    // Merge props with RadioGroupItem context (explicit props take precedence)
    const isSelected = isSelectedProp ?? radioGroupItemContext?.isSelected;
    const isDisabled = isDisabledProp ?? radioGroupItemContext?.isDisabled;
    const isInvalid = isInvalidProp ?? radioGroupItemContext?.isInvalid;
    const onSelectedChange =
      onSelectedChangeProp ?? radioGroupItemContext?.onSelectedChange;

    const finalVariant =
      variantProp ?? radioGroupItemContext?.variant ?? 'primary';

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const controlField = useControlField();

    const {
      isPressed: isRadioPressed,
      handlePressIn,
      handlePressOut,
    } = usePressState({ onPressIn, onPressOut });

    // Pressing anywhere on an enclosing ControlField or RadioGroup.Item
    // presses the radio too
    const isPressed =
      isRadioPressed ||
      (controlField?.isPressed ?? false) ||
      (radioGroupItemContext?.isPressed ?? false);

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

    const rootClassName = radioClassNames.root({ className });

    const transition = useMotionTransition({
      animation,
      defaults: ROOT_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ transition }),
      [transition]
    );

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    const renderProps: RadioRenderProps = {
      isSelected: isSelected ?? false,
      isDisabled: isDisabled ?? false,
      isInvalid: isInvalid ?? false,
      isPressed,
    };

    const content =
      typeof children === 'function'
        ? children(renderProps)
        : (children ?? <RadioIndicator />);

    /**
     * Inside a RadioGroupItem the item primitive already exposes the
     * accessible `role="radio"` node (checked state + press handling), so the
     * nested trigger is hidden from assistive technology — otherwise every
     * option exposes two `role="radio"` nodes / focus stops.
     */
    const nestedInGroupA11yProps = radioGroupItemContext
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
        <RadioDataContext.Provider value={dataAttributes}>
          <MotionRadioRoot
            ref={ref}
            variant={finalVariant}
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
            {content}
          </MotionRadioRoot>
        </RadioDataContext.Provider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the indicator
 * content (clipped by the indicator's `overflow: hidden`). With no
 * `children`, the active library theme decides the default content: `glass`
 * renders a `GlassView` blur layer; other themes render nothing. Pass
 * `children` to host arbitrary content (gradients, images) with the
 * container's positioning and clipping applied.
 */
const RadioIndicatorBackground = forwardRef<
  ViewRef,
  RadioIndicatorBackgroundProps
>(({ className, ...props }, ref) => {
  const indicatorBackgroundClassName = radioClassNames.indicatorBackground({
    className,
  });

  return (
    <ThemeBackground
      ref={ref}
      className={indicatorBackgroundClassName}
      fallbackColor="default"
      {...props}
    />
  );
});

// --------------------------------------------------

const RadioIndicator = forwardRef<ViewRef, RadioIndicatorProps>(
  (props, ref) => {
    const { children, className, style, animation, background, ...restProps } =
      props;

    const { isSelected, isInvalid, variant } = useRadio();
    const hasDefaultThemeBackground = useHasDefaultThemeBackground();
    const dataAttributes = useRadioDataAttributes();

    const indicatorClassName = radioClassNames.indicator({
      variant,
      className,
    });

    const motionLayer = usePartMotionLayer(
      animation,
      INDICATOR_MOTION,
      radioStyleSheet.borderCurve
    );

    /**
     * Background layer rendered behind the indicator content.
     * - `undefined`: theme-aware default for the secondary variant (while
     *   unselected and valid — selection / invalid states paint their own
     *   colors) when the active theme registers default background content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     */
    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground &&
        variant === 'secondary' &&
        !isSelected &&
        !isInvalid ? (
        <RadioIndicatorBackground />
      ) : null;

    return (
      <MotionRadioIndicator
        ref={ref}
        className={indicatorClassName}
        style={style}
        motionLayer={motionLayer}
        {...restProps}
        {...dataAttributes}
      >
        {backgroundElement}
        {children ?? <RadioIndicatorThumb />}
      </MotionRadioIndicator>
    );
  }
);

// --------------------------------------------------

const RadioIndicatorThumb = forwardRef<ViewRef, RadioIndicatorThumbProps>(
  (props, ref) => {
    const { className, style, animation, ...restProps } = props;

    const dataAttributes = useRadioDataAttributes();

    const thumbClassName = radioClassNames.indicatorThumb({ className });

    const motionLayer = usePartMotionLayer(animation, INDICATOR_THUMB_MOTION);

    return (
      <MotionRadioIndicatorThumb
        ref={ref}
        className={thumbClassName}
        style={style}
        motionLayer={motionLayer}
        {...restProps}
        {...dataAttributes}
      />
    );
  }
);

// --------------------------------------------------

RadioRoot.displayName = DISPLAY_NAME.RADIO_ROOT;
RadioIndicator.displayName = DISPLAY_NAME.RADIO_INDICATOR;
RadioIndicatorThumb.displayName = DISPLAY_NAME.RADIO_INDICATOR_THUMB;
RadioIndicatorBackground.displayName = DISPLAY_NAME.RADIO_INDICATOR_BACKGROUND;

/**
 * Compound Radio component with sub-components.
 *
 * @component Radio - Individual radio option that operates in two modes:
 * - **Standalone**: Uses `isSelected`/`onSelectedChange` directly.
 * - **Inside RadioGroupItem**: Automatically detects the parent context, derives
 *   `isSelected`/`isDisabled`/`isInvalid`/`variant` from it. Pressing selects this
 *   item in the group via the group's `onValueChange`.
 *
 * Renders a default indicator if no children are provided. Supports render function
 * children to access state (`isSelected`, `isInvalid`, `isDisabled`, `isPressed`).
 * Every state (`data-selected`, `data-pressed`, `data-disabled`,
 * `data-invalid`) is a data attribute on every part, so each state's look is
 * a class; changes between states run as Reanimated CSS transitions timed by
 * each part's `animation` prop.
 *
 * @component Radio.Indicator - Optional container for the radio circle. Renders default thumb
 * if no children provided. Its selected and invalid colors fade between states.
 *
 * @component Radio.IndicatorThumb - Optional inner circle that fades in and
 * shrinks into place when selected. Can be replaced with custom content.
 *
 * @component Radio.IndicatorBackground - Absolute-fill background container behind the
 * indicator content. With no children, the active library theme decides the
 * default content (e.g. a glass blur layer)
 *
 * @see Full documentation: https://heroui.com/docs/native/components/radio
 */
const CompoundRadio = Object.assign(RadioRoot, {
  /** @optional Custom radio indicator container */
  Indicator: RadioIndicator,
  /** @optional Custom indicator thumb that appears when selected */
  IndicatorThumb: RadioIndicatorThumb,
  /** Indicator background - absolute-fill container behind the indicator content */
  IndicatorBackground: RadioIndicatorBackground,
});

export { useRadio };
export default CompoundRadio;
