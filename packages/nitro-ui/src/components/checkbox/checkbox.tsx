import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable, useUniwind } from 'uniwind';
import { AnimatedCheckIcon } from '../../helpers/internal/components';
import { useMergedRef } from '../../helpers/internal/hooks';
import { usePress } from '../../primitives';
import { useControlField } from '../control-field/control-field.context';
import { useIsOnSurface } from '../surface/surface';
import { LIGHT_SURFACE_SHADOW } from '../surface/surface.styles';
import { DEFAULT_PRESSED_SCALE, DISPLAY_NAME, INDICATOR_DEFAULTS, PRESS_DURATION } from './checkbox.constants';
import { checkboxClassNames } from './checkbox.styles';
import type {
  CheckboxContextValue,
  CheckboxIndicatorProps,
  CheckboxProps,
  CheckboxRenderProps,
} from './checkbox.types';

const CheckboxContext = createContext<CheckboxContextValue>({
  isSelected: false,
  isInvalid: false,
  isDisabled: false,
  isAllAnimationsDisabled: false,
});

export const useCheckbox = () => useContext(CheckboxContext);

// --------------------------------------------------

/**
 * heroui-native animates the checkbox with Reanimated styles. Here the press scale and the
 * indicator's fade, slide, scale and corner radius run as NitroUI native animations
 * (`view.animate`), and the check reveals from left to right.
 */
function CheckboxRoot({
  ref,
  children,
  isSelected = false,
  onSelectedChange,
  isDisabled = false,
  isInvalid = false,
  variant,
  className,
  style,
  animation,
  isAnimatedStyleActive = true,
  onPressIn,
  onPressOut,
  ...rest
}: CheckboxProps) {
  const controlField = useControlField();
  const isOnSurface = useIsOnSurface();
  const finalVariant = variant ?? (isOnSurface ? 'secondary' : 'primary');
  const root = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(root, ref);

  const isAllAnimationsDisabled = animation === 'disable-all';
  const isAnimated = isAnimatedStyleActive && animation !== false && animation !== 'disabled' && !isAllAnimationsDisabled;
  const config = typeof animation === 'object' ? animation : undefined;
  const [pressedOut, pressedIn] = config?.scale?.value ?? DEFAULT_PRESSED_SCALE;
  const pressDuration = (config?.scale?.timingConfig?.duration ?? PRESS_DURATION * 1000) / 1000;

  const setPressed = useCallback(
    (pressed: boolean) => {
      const view = root.current;
      if (!view || !isAnimated) return;
      const scale = pressed ? pressedIn : pressedOut;
      view.animate(pressDuration, AnimationCurve.EaseOut, () => view.setScale(scale, scale, 1)).startAnimation();
    },
    [isAnimated, pressedIn, pressedOut, pressDuration]
  );

  // Inside a ControlField the field takes the press (and toggles), so the checkbox only shows feedback.
  const subscribePressed = controlField?.subscribePressed;
  useEffect(() => subscribePressed?.(setPressed), [subscribePressed, setPressed]);

  const gestureRecognizers = usePress({
    onPress: () => onSelectedChange?.(!isSelected),
    onPressIn: () => {
      setPressed(true);
      onPressIn?.();
    },
    onPressOut: () => {
      setPressed(false);
      onPressOut?.();
    },
    isDisabled: isDisabled || controlField !== undefined,
    scale: false,
  });

  // `shadow-field` (primary variant) is light-only and the bridge drops box-shadow, so it is
  // applied natively. Light `--field-shadow` has the same layers as `--surface-shadow`.
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');
  const boxShadow = finalVariant === 'primary' && !isDark ? LIGHT_SURFACE_SHADOW : undefined;

  const renderProps: CheckboxRenderProps = { isSelected, isInvalid, isDisabled };
  const content = typeof children === 'function' ? children(renderProps) : (children ?? <CheckboxIndicator />);

  return (
    <CheckboxContext.Provider value={{ ...renderProps, isAllAnimationsDisabled }}>
      <View
        ref={mergedRef}
        className={checkboxClassNames.root({ variant: finalVariant, isSelected, isDisabled, isInvalid, className })}
        style={{ cornerCurve: 'continuous', boxShadow, ...style }}
        gestureRecognizers={gestureRecognizers}
        {...rest}
      >
        {content}
      </View>
    </CheckboxContext.Provider>
  );
}

// --------------------------------------------------

function CheckboxIndicator({
  ref,
  children,
  iconProps,
  className,
  animation,
  isAnimatedStyleActive = true,
  ...rest
}: CheckboxIndicatorProps) {
  const { isSelected, isDisabled, isInvalid, isAllAnimationsDisabled } = useCheckbox();
  const indicator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(indicator, ref);
  const accentForeground = useCSSVariable('--color-accent-foreground');

  const isAnimationDisabled = isAllAnimationsDisabled || animation === false || animation === 'disabled';
  const config = typeof animation === 'object' ? animation : undefined;
  const opacity = { ...INDICATOR_DEFAULTS.opacity, ...config?.opacity };
  const radius = { ...INDICATOR_DEFAULTS.borderRadius, ...config?.borderRadius };
  const translateX = { ...INDICATOR_DEFAULTS.translateX, ...config?.translateX };
  const scale = { ...INDICATOR_DEFAULTS.scale, ...config?.scale };
  const pick = (values: [number, number]) => values[isSelected ? 1 : 0];
  const seconds = (value: { duration: number; timingConfig?: { duration?: number } }) =>
    value.timingConfig?.duration !== undefined ? value.timingConfig.duration / 1000 : value.duration;

  const [targetOpacity, targetRadius, targetX, targetScale] = [
    pick(opacity.value),
    pick(radius.value),
    pick(translateX.value),
    pick(scale.value),
  ];
  const [fadeDuration, radiusDuration] = [seconds(opacity), seconds(radius)];

  // Set on mount, animated on every later change.
  const isMounted = useRef(false);
  useLayoutEffect(() => {
    const view = indicator.current;
    if (!view || !isAnimatedStyleActive) return;
    const apply = () => {
      view.opacity = targetOpacity;
      view.setTranslation(targetX, 0, 0);
      view.setScale(targetScale, targetScale, 1);
    };
    const round = () => {
      view.cornerRadius = targetRadius;
    };
    if (!isMounted.current || isAnimationDisabled) {
      isMounted.current = true;
      apply();
      round();
      return;
    }
    view.animate(fadeDuration, AnimationCurve.EaseInOut, apply).startAnimation();
    view.animate(radiusDuration, AnimationCurve.EaseInOut, round).startAnimation();
  }, [targetOpacity, targetRadius, targetX, targetScale, fadeDuration, radiusDuration, isAnimationDisabled, isAnimatedStyleActive]);

  const renderProps: CheckboxRenderProps = { isSelected, isInvalid, isDisabled };
  const iconColor = iconProps?.color ?? (typeof accentForeground === 'string' ? accentForeground : undefined);
  const content =
    typeof children === 'function'
      ? children(renderProps)
      : (children ?? (
          <AnimatedCheckIcon
            isSelected={isSelected}
            size={iconProps?.size}
            strokeWidth={iconProps?.strokeWidth}
            color={iconColor}
            enterDuration={iconProps?.enterDuration}
            exitDuration={iconProps?.exitDuration}
            isAnimationDisabled={isAnimationDisabled}
          />
        ));

  return (
    <View ref={mergedRef} className={checkboxClassNames.indicator({ isInvalid, className })} {...rest}>
      {content}
    </View>
  );
}

// --------------------------------------------------

CheckboxRoot.displayName = DISPLAY_NAME.CHECKBOX_ROOT;
CheckboxIndicator.displayName = DISPLAY_NAME.CHECKBOX_INDICATOR;

/**
 * Compound Checkbox component
 *
 * @component Checkbox - The box. Toggles on press and renders a default indicator without children.
 * @component Checkbox.Indicator - The filled check layer; its children replace the check icon.
 */
const CompoundCheckbox = Object.assign(CheckboxRoot, {
  /** @optional The check layer */
  Indicator: CheckboxIndicator,
});

export default CompoundCheckbox;
