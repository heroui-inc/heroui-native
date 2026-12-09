import { forwardRef, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  ViewStyle,
} from 'react-native';
import { useHasDefaultThemeBackground } from '../../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../../helpers/internal/contexts';
import {
  useCombinedAnimationDisabledState,
  useIsRTL,
  useResolvedStyleProperty,
} from '../../../helpers/internal/hooks';
import {
  createMotionComponent,
  useMotionTransition,
} from '../../../helpers/internal/motion';
import { createContext } from '../../../helpers/internal/utils';
import * as SwitchPrimitives from '../../../primitives/switch';
import type * as SwitchPrimitivesTypes from '../../../primitives/switch/switch.types';
import Switch from '../switch';
import { switchStyleSheet } from '../switch.styles';
import { ROOT_MOTION, THUMB_MOTION } from './switch-v2.constants';
import { switchV2ClassNames } from './switch-v2.styles';
import type {
  SwitchV2ContextValue,
  SwitchV2Props,
  SwitchV2RenderProps,
  SwitchV2ThumbProps,
} from './switch-v2.types';

const MotionSwitchRoot = createMotionComponent(SwitchPrimitives.Root);
const MotionSwitchThumb = createMotionComponent(SwitchPrimitives.Thumb);

const [SwitchV2Provider, useSwitchV2] = createContext<SwitchV2ContextValue>({
  name: 'SwitchV2Context',
});

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

// --------------------------------------------------

const SwitchV2Root = forwardRef<SwitchPrimitivesTypes.RootRef, SwitchV2Props>(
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

    const [isPressed, setIsPressed] = useState(false);

    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    const isAllAnimationsDisabled =
      useCombinedAnimationDisabledState(animation);

    const rootClassName = switchV2ClassNames.root({ className });

    const transitionStyle = useMotionTransition({
      animation,
      defaults: ROOT_MOTION,
      isAllAnimationsDisabled,
    });

    // The thumb derives its travel from the root size. Read it from
    // className/style; measure only when it is not a plain number.
    const [resolvedWidth, resolvedBorderWidth] = useResolvedStyleProperty({
      className: rootClassName,
      style,
      propertyNames: ['width', 'borderWidth'] as const,
    });
    const resolvedRootWidth = toNumber(resolvedWidth);
    const rootBorderWidth = toNumber(resolvedBorderWidth) ?? 0;

    const [measuredRootWidth, setMeasuredRootWidth] = useState<number>();

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        if (resolvedRootWidth === undefined) {
          setMeasuredRootWidth(event.nativeEvent.layout.width);
        }
        onLayout?.(event);
      },
      [resolvedRootWidth, onLayout]
    );

    const handlePressIn = useCallback(
      (event: GestureResponderEvent) => {
        setIsPressed(true);
        onPressIn?.(event);
      },
      [onPressIn]
    );

    const handlePressOut = useCallback(
      (event: GestureResponderEvent) => {
        setIsPressed(false);
        onPressOut?.(event);
      },
      [onPressOut]
    );

    const contextValue = useMemo<SwitchV2ContextValue>(
      () => ({
        isSelected,
        isDisabled,
        isPressed,
        resolvedRootWidth,
        rootBorderWidth,
        measuredRootWidth,
      }),
      [
        isSelected,
        isDisabled,
        isPressed,
        resolvedRootWidth,
        rootBorderWidth,
        measuredRootWidth,
      ]
    );

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    const renderProps: SwitchV2RenderProps = {
      isSelected,
      isDisabled,
      isPressed,
    };

    const content =
      typeof children === 'function'
        ? children(renderProps)
        : (children ?? <SwitchV2Thumb />);

    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground && !isSelected ? (
        <Switch.Background />
      ) : null;

    return (
      <SwitchV2Provider value={contextValue}>
        <AnimationSettingsProvider value={animationSettingsContextValue}>
          <MotionSwitchRoot
            ref={ref}
            className={rootClassName}
            style={[switchStyleSheet.borderCurve, transitionStyle, style]}
            data-selected={isSelected}
            data-pressed={isPressed}
            data-disabled={isDisabled}
            isSelected={isSelected}
            isDisabled={isDisabled}
            onSelectedChange={onSelectedChange}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onLayout={handleLayout}
            {...restProps}
          >
            {backgroundElement}
            {content}
          </MotionSwitchRoot>
        </AnimationSettingsProvider>
      </SwitchV2Provider>
    );
  }
);

// --------------------------------------------------

const SwitchV2Thumb = forwardRef<
  SwitchPrimitivesTypes.ThumbRef,
  SwitchV2ThumbProps
>((props, ref) => {
  const { children, className, style, animation, onLayout, ...restProps } =
    props;

  const {
    isSelected,
    isDisabled,
    isPressed,
    resolvedRootWidth,
    rootBorderWidth,
    measuredRootWidth,
  } = useSwitchV2();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const isRTL = useIsRTL();

  const thumbClassName = switchV2ClassNames.thumb({ className });

  // Travel = inner root width - thumb width - leading and trailing offsets.
  // Resolved from className/style when they are plain numbers (the common
  // case, no extra render); measured otherwise (e.g. percentage sizes).
  const [resolvedWidth, resolvedStart, resolvedInsetInlineStart] =
    useResolvedStyleProperty({
      className: thumbClassName,
      style,
      propertyNames: ['width', 'start', 'insetInlineStart'] as const,
    });

  const [measured, setMeasured] = useState<{ width: number; start: number }>();

  const rootWidth = resolvedRootWidth ?? measuredRootWidth;
  const thumbWidth = toNumber(resolvedWidth) ?? measured?.width;
  const thumbStart =
    toNumber(resolvedStart) ??
    toNumber(resolvedInsetInlineStart) ??
    measured?.start;

  const travel =
    rootWidth !== undefined &&
    thumbWidth !== undefined &&
    thumbStart !== undefined
      ? Math.max(
          0,
          rootWidth - 2 * rootBorderWidth - thumbWidth - 2 * thumbStart
        )
      : undefined;

  const needsMeasurement =
    toNumber(resolvedWidth) === undefined ||
    (toNumber(resolvedStart) === undefined &&
      toNumber(resolvedInsetInlineStart) === undefined);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (needsMeasurement) {
        const { x, width } = event.nativeEvent.layout;
        const innerRootWidth =
          rootWidth !== undefined ? rootWidth - 2 * rootBorderWidth : undefined;
        // Yoga reports x from the parent's left edge, borders included
        const start =
          isRTL && innerRootWidth !== undefined
            ? innerRootWidth - (x - rootBorderWidth) - width
            : x - rootBorderWidth;
        setMeasured({ width, start });
      }
      onLayout?.(event);
    },
    [needsMeasurement, rootWidth, rootBorderWidth, isRTL, onLayout]
  );

  // On the measured path the travel arrives after mount. Keep motion off
  // for that first placement, so the thumb doesn't slide in on mount.
  const [isSettled, setIsSettled] = useState(travel !== undefined);
  useEffect(() => {
    if (travel !== undefined && !isSettled) {
      setIsSettled(true);
    }
  }, [travel, isSettled]);

  const transitionStyle = useMotionTransition({
    animation,
    defaults: THUMB_MOTION,
    isAllAnimationsDisabled,
    isSuspended: !isSettled,
  });

  const offset = isSelected && travel !== undefined ? travel : 0;

  const positionStyle = useMemo<ViewStyle>(
    () => ({
      transform: [{ translateX: isRTL ? -offset : offset }],
      // Selected but not measured yet: hide rather than flash at the start
      opacity: isSelected && travel === undefined ? 0 : undefined,
    }),
    [isRTL, offset, isSelected, travel]
  );

  const renderProps: SwitchV2RenderProps = {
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
      style={[
        switchStyleSheet.borderCurve,
        transitionStyle,
        positionStyle,
        style,
      ]}
      data-selected={isSelected}
      data-pressed={isPressed}
      data-disabled={isDisabled}
      onLayout={handleLayout}
      {...restProps}
    >
      {content}
    </MotionSwitchThumb>
  );
});

// --------------------------------------------------

SwitchV2Root.displayName = 'HeroUINative.SwitchV2.Root';
SwitchV2Thumb.displayName = 'HeroUINative.SwitchV2.Thumb';

/**
 * EXPERIMENTAL: className-first Switch (not exported from the package).
 *
 * - Each state is a data attribute (`data-selected`, `data-pressed`,
 *   `data-disabled`) on the root and the thumb; all visuals per state are
 *   classes (`switch-v2.css`), overridable with `data-[...]:` utilities.
 * - Reanimated CSS transitions animate whatever changes between states;
 *   the `animation` prop only sets timing or turns motion off.
 */
export const SwitchV2 = Object.assign(SwitchV2Root, {
  Thumb: SwitchV2Thumb,
  StartContent: Switch.StartContent,
  EndContent: Switch.EndContent,
  Background: Switch.Background,
});
