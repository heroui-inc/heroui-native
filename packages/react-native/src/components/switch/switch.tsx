import { forwardRef, useMemo, type Ref } from 'react';
import { View } from 'react-native';
import {
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import { useIsRTL } from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { createContext, toDataAttributes } from '../../helpers/internal/utils';
import * as SwitchPrimitives from '../../primitives/switch';
import * as SwitchPrimitivesTypes from '../../primitives/switch/switch.types';
import { useControlField } from '../control-field/control-field.context';
import { useSwitchRootLayer, useSwitchThumbLayer } from './switch.animation';
import {
  CONTENT_MOTION,
  DISPLAY_NAME,
  ROOT_MOTION,
  THUMB_MOTION,
} from './switch.constants';
import { switchClassNames } from './switch.styles';
import type {
  SwitchBackgroundProps,
  SwitchContentProps,
  SwitchContextValue,
  SwitchProps,
  SwitchRenderProps,
  SwitchThumbProps,
} from './switch.types';

/**
 * Root and thumb resolve `className` before Reanimated sees the style, so
 * a change of class between states (through the data attributes) runs as a
 * CSS transition. The library's own values (transition, the thumb's travel)
 * go through `motionLayer`, never through the app's `style`.
 */
const MotionSwitchRoot = createMotionComponent(SwitchPrimitives.Root);
const MotionSwitchThumb = createMotionComponent(SwitchPrimitives.Thumb);
const MotionView = createMotionComponent(View);

const [SwitchProvider, useSwitch] = createContext<SwitchContextValue>({
  name: 'SwitchContext',
});

/** The switch's state as data attributes, carried by every part */
function useSwitchDataAttributes() {
  const { isSelected, isDisabled, isPressed } = useSwitch();
  return toDataAttributes({
    selected: isSelected,
    pressed: isPressed,
    disabled: isDisabled,
  });
}

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the switch
 * content (clipped by the root's `overflow: hidden`). With no `children`,
 * the active library theme decides the default content: `glass` renders a
 * `GlassView` blur layer; other themes render nothing. Pass `children` to
 * host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const SwitchBackground = forwardRef<ViewRef, SwitchBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = switchClassNames.background({ className });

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

const Switch = forwardRef<SwitchPrimitivesTypes.RootRef, SwitchProps>(
  (props, ref) => {
    const {
      children,
      isDisabled = false,
      isSelected = false,
      onSelectedChange,
      className,
      style,
      animation,
      onPressIn,
      onPressOut,
      onLayout,
      background,
      ...restProps
    } = props;

    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const controlField = useControlField();

    const {
      isPressed: isSwitchPressed,
      handlePressIn,
      handlePressOut,
    } = usePressState({ onPressIn, onPressOut });

    // Pressing anywhere on an enclosing ControlField presses the switch too
    const isPressed = isSwitchPressed || (controlField?.isPressed ?? false);

    const rootClassName = switchClassNames.root({ className });

    const resolvedStyle = resolvePressableStyle(style, isPressed);

    const transition = useMotionTransition({
      animation,
      defaults: ROOT_MOTION,
      isAllAnimationsDisabled,
    });

    const { motionLayer, handleLayout } = useSwitchRootLayer({
      transition,
      onLayout,
    });

    const contextValue = useMemo<SwitchContextValue>(
      () => ({ isSelected, isDisabled, isPressed }),
      [isSelected, isDisabled, isPressed]
    );

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    const renderProps: SwitchRenderProps = {
      isSelected,
      isDisabled,
      isPressed,
    };

    const content =
      typeof children === 'function'
        ? children(renderProps)
        : (children ?? <SwitchThumb />);

    /**
     * Background layer rendered behind the switch content.
     * - `undefined`: theme-aware default while unselected (selection paints
     *   its own accent color) when the active theme registers default
     *   background content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     */
    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground && !isSelected ? (
        <SwitchBackground />
      ) : null;

    return (
      <SwitchProvider value={contextValue}>
        <AnimationSettingsProvider value={animationSettingsContextValue}>
          <MotionSwitchRoot
            ref={ref}
            className={rootClassName}
            style={resolvedStyle}
            motionLayer={motionLayer}
            isSelected={isSelected}
            isDisabled={isDisabled}
            onSelectedChange={onSelectedChange}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onLayout={handleLayout}
            {...restProps}
            {...toDataAttributes({
              selected: isSelected,
              pressed: isPressed,
              disabled: isDisabled,
            })}
          >
            {backgroundElement}
            {content}
          </MotionSwitchRoot>
        </AnimationSettingsProvider>
      </SwitchProvider>
    );
  }
);

// --------------------------------------------------

const SwitchThumb = forwardRef<
  SwitchPrimitivesTypes.ThumbRef,
  SwitchThumbProps
>((props, ref) => {
  const { children, className, style, animation, onLayout, ...restProps } =
    props;

  const { isSelected, isDisabled, isPressed } = useSwitch();
  const dataAttributes = useSwitchDataAttributes();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const isRTL = useIsRTL();

  const thumbClassName = switchClassNames.thumb({ className });

  const transition = useMotionTransition({
    animation,
    defaults: THUMB_MOTION,
    isAllAnimationsDisabled,
  });

  const { motionLayer, handleLayout } = useSwitchThumbLayer({
    transition,
    isSelected,
    isRTL,
    onLayout,
  });

  const renderProps: SwitchRenderProps = {
    isSelected,
    isDisabled,
    isPressed,
  };

  const content =
    typeof children === 'function' ? children(renderProps) : children;

  return (
    <MotionSwitchThumb
      ref={ref}
      className={thumbClassName}
      style={style}
      motionLayer={motionLayer}
      onLayout={handleLayout}
      {...restProps}
      {...dataAttributes}
    >
      {content}
    </MotionSwitchThumb>
  );
});

// --------------------------------------------------

/** Start or end content: a Motion view carrying the switch's states */
function SwitchContent({
  ref,
  side,
  children,
  className,
  animation,
  ...restProps
}: SwitchContentProps & { ref?: Ref<ViewRef>; side: 'start' | 'end' }) {
  const dataAttributes = useSwitchDataAttributes();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const contentClassName =
    side === 'start'
      ? switchClassNames.startContent({ className })
      : switchClassNames.endContent({ className });

  const transition = useMotionTransition({
    animation,
    defaults: CONTENT_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  return (
    <MotionView
      ref={ref}
      className={contentClassName}
      motionLayer={motionLayer}
      {...restProps}
      {...dataAttributes}
    >
      {children}
    </MotionView>
  );
}

const SwitchStartContent = forwardRef<ViewRef, SwitchContentProps>(
  (props, ref) => <SwitchContent ref={ref} side="start" {...props} />
);

// --------------------------------------------------

const SwitchEndContent = forwardRef<ViewRef, SwitchContentProps>(
  (props, ref) => <SwitchContent ref={ref} side="end" {...props} />
);

// --------------------------------------------------

Switch.displayName = DISPLAY_NAME.SWITCH_ROOT;
SwitchThumb.displayName = DISPLAY_NAME.SWITCH_THUMB;
SwitchBackground.displayName = DISPLAY_NAME.SWITCH_BACKGROUND;
SwitchStartContent.displayName = DISPLAY_NAME.SWITCH_START_CONTENT;
SwitchEndContent.displayName = DISPLAY_NAME.SWITCH_END_CONTENT;

/**
 * Compound Switch component with sub-components
 *
 * @component Switch - Main container that handles toggle state and user interaction.
 * Renders default thumb if no children provided. Every state (`data-selected`,
 * `data-pressed`, `data-disabled`) is a data attribute, so each state's look is
 * a class; changes between states run as Reanimated CSS transitions timed by
 * the `animation` prop. Supports render function children.
 *
 * @component Switch.Thumb - Optional sliding thumb. Its travel is derived from
 * the track and thumb sizes of the current state; its distance from the edges
 * is `start-*`. Transform classes (`data-[pressed=true]:scale-110`) apply on
 * top of the travel. Can contain custom content like icons. Supports render
 * function children.
 *
 * @component Switch.StartContent - Optional content displayed on the leading side
 * of the switch. Positioned absolutely within the switch container.
 *
 * @component Switch.EndContent - Optional content displayed on the trailing side
 * of the switch. Positioned absolutely within the switch container.
 *
 * @component Switch.Background - Absolute-fill background container behind the
 * switch content. With no children, the active library theme decides the
 * default content (e.g. a glass blur layer)
 *
 * Props flow from Switch to sub-components via context (isSelected, isDisabled, isPressed).
 * Integrates with ControlField: pressing the field presses the switch.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/switch
 */
const CompoundSwitch = Object.assign(Switch, {
  /** @optional Sliding thumb */
  Thumb: SwitchThumb,
  /** @optional Content on the leading side */
  StartContent: SwitchStartContent,
  /** @optional Content on the trailing side */
  EndContent: SwitchEndContent,
  /** Switch background - absolute-fill container behind the switch content */
  Background: SwitchBackground,
});

export { useSwitch };
export default CompoundSwitch;
