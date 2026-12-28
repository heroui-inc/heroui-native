import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { AnimationCurve, processColor, View, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable, useUniwind } from 'uniwind';
import { toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { usePress } from '../../primitives';
import { useControlField } from '../control-field/control-field.context';
import { LIGHT_SURFACE_SHADOW } from '../surface/surface.styles';
import {
  COLOR_DURATION,
  DEFAULT_PRESSED_SCALE,
  DEFAULT_SPRING_CONFIG,
  DEFAULT_THUMB_OFFSET,
  DISPLAY_NAME,
  PRESS_DURATION,
} from './switch.constants';
import { switchClassNames } from './switch.styles';
import type {
  SwitchContentProps,
  SwitchContextValue,
  SwitchProps,
  SwitchRenderProps,
  SwitchThumbProps,
} from './switch.types';

const SwitchContext = createContext<SwitchContextValue>({
  isSelected: false,
  isDisabled: false,
  isAllAnimationsDisabled: false,
  root: { current: null },
});

export const useSwitch = () => useContext(SwitchContext);

const asColor = (value: unknown) => (typeof value === 'string' ? processColor(value) : undefined);

// --------------------------------------------------

/**
 * heroui-native animates the track and thumb with Reanimated styles. Here the same changes run
 * as NitroUI native animations (`view.animate` / `view.animateSpring`): the track color fades
 * over 175 ms, the thumb springs across, and the track scales while pressed.
 */
function SwitchRoot({
  ref,
  children,
  isSelected = false,
  onSelectedChange,
  isDisabled = false,
  className,
  style,
  animation,
  isAnimatedStyleActive = true,
  onPressIn,
  onPressOut,
  ...rest
}: SwitchProps) {
  const controlField = useControlField();
  const root = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(root, ref);

  const isAllAnimationsDisabled = animation === 'disable-all';
  const isAnimated = isAnimatedStyleActive && animation !== false && animation !== 'disabled' && !isAllAnimationsDisabled;
  const config = typeof animation === 'object' ? animation : undefined;
  const [pressedOut, pressedIn] = config?.scale?.value ?? DEFAULT_PRESSED_SCALE;

  const [themeOff, themeOn] = useCSSVariable(['--color-default', '--color-accent']);
  const [colorOff, colorOn] = config?.backgroundColor?.value ?? [themeOff, themeOn];
  const trackColor = asColor(isSelected ? colorOn : colorOff);

  // Track color: set on mount, faded on every later change.
  const hasTrackColor = useRef(false);
  useLayoutEffect(() => {
    const view = root.current;
    if (!view || !isAnimatedStyleActive) return;
    if (!hasTrackColor.current || !isAnimated) {
      hasTrackColor.current = true;
      view.setBackgroundColor(trackColor);
      return;
    }
    const animator = view.animate(COLOR_DURATION, AnimationCurve.EaseInOut, () => view.setBackgroundColor(trackColor));
    animator.startAnimation();
  }, [trackColor, isAnimated, isAnimatedStyleActive]);

  const setPressed = useCallback(
    (pressed: boolean) => {
      const view = root.current;
      if (!view || !isAnimated) return;
      const scale = pressed ? pressedIn : pressedOut;
      view.animate(PRESS_DURATION, AnimationCurve.EaseOut, () => view.setScale(scale, scale, 1)).startAnimation();
    },
    [isAnimated, pressedIn, pressedOut]
  );

  // Inside a ControlField the field takes the press (and toggles), so the track only shows feedback.
  // Its own recognizer would fire with the field's and toggle twice.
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

  const renderProps: SwitchRenderProps = { isSelected, isDisabled };
  const content = typeof children === 'function' ? children(renderProps) : (children ?? <SwitchThumb />);

  return (
    <SwitchContext.Provider value={{ isSelected, isDisabled, isAllAnimationsDisabled, root }}>
      <View
        ref={mergedRef}
        className={switchClassNames.root({ isDisabled, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        gestureRecognizers={gestureRecognizers}
        {...rest}
      >
        {content}
      </View>
    </SwitchContext.Provider>
  );
}

// --------------------------------------------------

function SwitchThumb({
  ref,
  children,
  className,
  style,
  layout,
  animation,
  isAnimatedStyleActive = true,
  ...rest
}: SwitchThumbProps) {
  const { isSelected, isDisabled, isAllAnimationsDisabled, root } = useSwitch();
  const thumb = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(thumb, ref);

  const isAnimated = !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation : undefined;
  const offset = config?.left?.value ?? DEFAULT_THUMB_OFFSET;
  const spring = toNativeSpring({ ...DEFAULT_SPRING_CONFIG, ...config?.left?.springConfig });

  const themeOn = useCSSVariable('--color-accent-foreground');
  // `shadow-field` is light-only and the bridge drops box-shadow, so it is applied natively.
  // Light `--field-shadow` has the same layers as `--surface-shadow`.
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');
  const [colorOff, colorOn] = config?.backgroundColor?.value ?? ['white', themeOn];
  const thumbColor = asColor(isSelected ? colorOn : colorOff);

  // The thumb sits at `offset` from the leading edge and translates to the trailing edge, a
  // distance read from the native frames. On mount the track's ref isn't attached yet (React
  // attaches children first) and nothing is laid out, so the first placement waits for both
  // and doesn't animate.
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const view = thumb.current;
    if (!view || !isAnimatedStyleActive) return;
    let frame = 0;
    const place = () => {
      const track = root.current;
      if (!track) {
        frame = requestAnimationFrame(place);
        return;
      }
      const trackWidth = track.getFrame().width;
      const thumbWidth = view.getFrame().width;
      if (trackWidth === 0 || thumbWidth === 0) {
        frame = requestAnimationFrame(place);
        return;
      }
      const x = isSelected ? trackWidth - thumbWidth - 2 * offset : 0;
      if (!isPlaced.current || !isAnimated) {
        isPlaced.current = true;
        view.setTranslation(x, 0, 0);
        view.setBackgroundColor(thumbColor);
        return;
      }
      view.animateSpring(spring.duration, spring.dampingRatio, () => view.setTranslation(x, 0, 0)).startAnimation();
      view.animate(COLOR_DURATION, AnimationCurve.EaseInOut, () => view.setBackgroundColor(thumbColor)).startAnimation();
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [isSelected, offset, thumbColor, isAnimated, isAnimatedStyleActive, spring.duration, spring.dampingRatio, root]);

  const renderProps: SwitchRenderProps = { isSelected, isDisabled };
  const content = typeof children === 'function' ? children(renderProps) : children;

  return (
    <View
      ref={mergedRef}
      className={switchClassNames.thumb({ className })}
      style={{ cornerCurve: 'continuous', boxShadow: isDark ? undefined : LIGHT_SURFACE_SHADOW, ...style }}
      layout={{ left: offset, ...layout }}
      {...rest}
    >
      {content}
    </View>
  );
}

// --------------------------------------------------

function SwitchStartContent({ className, ...rest }: SwitchContentProps) {
  return <View className={switchClassNames.startContent({ className })} {...rest} />;
}

function SwitchEndContent({ className, ...rest }: SwitchContentProps) {
  return <View className={switchClassNames.endContent({ className })} {...rest} />;
}

// --------------------------------------------------

SwitchRoot.displayName = DISPLAY_NAME.SWITCH_ROOT;
SwitchThumb.displayName = DISPLAY_NAME.SWITCH_THUMB;
SwitchStartContent.displayName = DISPLAY_NAME.SWITCH_START_CONTENT;
SwitchEndContent.displayName = DISPLAY_NAME.SWITCH_END_CONTENT;

/**
 * Compound Switch component
 *
 * @component Switch - The track. Toggles on press and renders a default thumb without children.
 * @component Switch.Thumb - The sliding thumb; its children are drawn inside it.
 * @component Switch.StartContent - Content at the track's leading edge (shown under the thumb when off).
 * @component Switch.EndContent - Content at the track's trailing edge.
 */
const CompoundSwitch = Object.assign(SwitchRoot, {
  /** @optional The sliding thumb */
  Thumb: SwitchThumb,
  /** @optional Content at the leading edge */
  StartContent: SwitchStartContent,
  /** @optional Content at the trailing edge */
  EndContent: SwitchEndContent,
});

export default CompoundSwitch;
