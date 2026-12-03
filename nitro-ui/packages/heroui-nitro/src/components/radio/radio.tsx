import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer';
import { useUniwind } from 'uniwind';
import { useMergedRef } from '../../helpers/internal/hooks';
import { usePress } from '../../primitives';
import { RadioGroupContext, useRadioGroupItem } from '../radio-group/radio-group.context';
import { useIsOnSurface } from '../surface/surface';
import { LIGHT_SURFACE_SHADOW } from '../surface/surface.styles';
import { DISPLAY_NAME, THUMB_SCALE, THUMB_SCALE_DURATION } from './radio.constants';
import { radioClassNames } from './radio.styles';
import type {
  RadioContextValue,
  RadioIndicatorBackgroundProps,
  RadioIndicatorProps,
  RadioIndicatorThumbProps,
  RadioProps,
  RadioRenderProps,
} from './radio.types';

const RadioContext = createContext<RadioContextValue | undefined>(undefined);

/** The enclosing Radio's state. Throws outside one. */
export function useRadio() {
  const context = useContext(RadioContext);
  if (context === undefined) throw new Error('Radio compound components cannot be rendered outside the Radio component');
  return context;
}

/** heroui's `shadow-field` (light themes only); Uniwind's NitroUI bridge drops box-shadow. */
function useFieldShadow(isActive: boolean) {
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');
  return isActive && !isDark ? LIGHT_SURFACE_SHADOW : undefined;
}

// --------------------------------------------------

/**
 * Radio, like heroui-native's, in two modes:
 * - **Standalone**: `isSelected` / `onSelectedChange`; pressing toggles it.
 * - **Inside a RadioGroup.Item**: state comes from the item, which takes the press and selects it.
 */
function RadioRoot({
  children,
  isSelected: isSelectedProp,
  onSelectedChange: onSelectedChangeProp,
  isDisabled: isDisabledProp,
  isInvalid: isInvalidProp,
  variant: variantProp,
  className,
  animation,
  ...rest
}: RadioProps) {
  const item = useRadioGroupItem();
  const group = useContext(RadioGroupContext);
  const isOnSurface = useIsOnSurface();

  const isSelected = isSelectedProp ?? item?.isSelected ?? false;
  const isDisabled = isDisabledProp ?? item?.isDisabled ?? false;
  const isInvalid = isInvalidProp ?? item?.isInvalid ?? false;
  const onSelectedChange = onSelectedChangeProp ?? (item ? () => item.onSelectedChange() : undefined);
  const variant = variantProp ?? item?.variant ?? (isOnSurface ? 'secondary' : 'primary');
  const isAllAnimationsDisabled = animation === 'disable-all' || (group?.isAllAnimationsDisabled ?? false);

  const gestureRecognizers = usePress({
    onPress: () => onSelectedChange?.(!isSelected),
    // Inside an item, the item takes the press.
    isDisabled: isDisabled || item !== undefined,
    scale: false,
  });

  const renderProps: RadioRenderProps = { isSelected, isDisabled, isInvalid };
  const content = typeof children === 'function' ? children(renderProps) : (children ?? <RadioIndicator />);

  return (
    <RadioContext.Provider value={{ ...renderProps, variant, isAllAnimationsDisabled }}>
      <View className={radioClassNames.root({ className })} gestureRecognizers={gestureRecognizers} {...rest}>
        {content}
      </View>
    </RadioContext.Provider>
  );
}

// --------------------------------------------------

/**
 * Absolute-fill container behind the indicator content (clipped by the indicator). heroui-native
 * fills it from the theme (a glass blur); here it hosts whatever you pass.
 */
function RadioIndicatorBackground({ className, ...rest }: RadioIndicatorBackgroundProps) {
  return <View className={radioClassNames.indicatorBackground({ className })} {...rest} />;
}

// --------------------------------------------------

function RadioIndicator({ children, className, style, background, ...rest }: RadioIndicatorProps) {
  const { isSelected, isInvalid, variant } = useRadio();
  const boxShadow = useFieldShadow(variant === 'primary');
  return (
    <View
      className={radioClassNames.indicator({ variant, isSelected, isInvalid, className })}
      style={{ cornerCurve: 'continuous', boxShadow, ...style }}
      {...rest}
    >
      {background ?? null}
      {children ?? <RadioIndicatorThumb />}
    </View>
  );
}

// --------------------------------------------------

/** The inner circle: it scales from 1.5 to 1 as it's selected (300 ms), and fades with its class. */
function RadioIndicatorThumb({ ref, className, style, animation, isAnimatedStyleActive = true, ...rest }: RadioIndicatorThumbProps) {
  const { isSelected, isAllAnimationsDisabled } = useRadio();
  const thumb = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(thumb, ref);
  const boxShadow = useFieldShadow(true);

  const config = typeof animation === 'object' ? animation : undefined;
  const [unselected, selected] = config?.scale?.value ?? THUMB_SCALE;
  const duration = (config?.scale?.timingConfig?.duration ?? THUMB_SCALE_DURATION * 1000) / 1000;
  const isAnimationDisabled = isAllAnimationsDisabled || animation === false || animation === 'disabled';
  const target = isAnimationDisabled ? selected : isSelected ? selected : unselected;

  // Set on mount, animated on every later change.
  const isMounted = useRef(false);
  useLayoutEffect(() => {
    const view = thumb.current;
    if (!view || !isAnimatedStyleActive) return;
    const apply = () => view.setScale(target, target, 1);
    if (!isMounted.current || isAnimationDisabled) {
      isMounted.current = true;
      apply();
      return;
    }
    view.animate(duration, AnimationCurve.EaseOut, apply).startAnimation();
  }, [target, duration, isAnimationDisabled, isAnimatedStyleActive]);

  return (
    <View
      ref={mergedRef}
      className={radioClassNames.indicatorThumb({ isSelected, className })}
      style={{ boxShadow, ...style }}
      {...rest}
    />
  );
}

// --------------------------------------------------

RadioRoot.displayName = DISPLAY_NAME.RADIO_ROOT;
RadioIndicator.displayName = DISPLAY_NAME.RADIO_INDICATOR;
RadioIndicatorThumb.displayName = DISPLAY_NAME.RADIO_INDICATOR_THUMB;
RadioIndicatorBackground.displayName = DISPLAY_NAME.RADIO_INDICATOR_BACKGROUND;

/**
 * Compound Radio component, like heroui-native's.
 *
 * @component Radio - One option, standalone or inside a RadioGroup.Item. Renders a default
 * indicator without children; a function child receives `isSelected`, `isDisabled`, `isInvalid`.
 * @component Radio.Indicator - The circle; renders the default thumb without children.
 * @component Radio.IndicatorThumb - The inner circle shown when selected.
 * @component Radio.IndicatorBackground - Absolute-fill layer behind the indicator content.
 */
const CompoundRadio = Object.assign(RadioRoot, {
  /** @optional The radio circle */
  Indicator: RadioIndicator,
  /** @optional The inner circle shown when selected */
  IndicatorThumb: RadioIndicatorThumb,
  /** @optional Absolute-fill layer behind the indicator content */
  IndicatorBackground: RadioIndicatorBackground,
});

export default CompoundRadio;
