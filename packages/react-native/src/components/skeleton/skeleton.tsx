import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useResolveClassNames } from 'uniwind';
import { HeroText } from '../../helpers/internal/components';
import { useIsRTL } from '../../helpers/internal/hooks';
import {
  isMotion,
  NO_TRANSITION,
  useMotionLoop,
  useMotionPresence,
  useMotionRootDisabled,
  useMotionTransition,
  type MotionLoopAnimation,
} from '../../helpers/internal/motion';
import {
  CONTENT_MOTION,
  DISPLAY_NAME,
  getPulseKeyframes,
  HIDDEN_FROM_SCREEN_READERS,
  NO_PRESENCE,
  PULSE_LOOP,
  ROOT_PRESENCE,
  SHIMMER_LOOP,
  SWEEP_KEYFRAMES,
} from './skeleton.constants';
import { mergeSettings, useSkeletonGroup } from './skeleton.context';
import { skeletonClassNames, skeletonStyleSheet } from './skeleton.styles';
import type {
  SkeletonProps,
  SkeletonSettings,
  SkeletonTextProps,
} from './skeleton.types';
import {
  createHighlightStyle,
  getBarHeight,
  getLineAlignment,
  getSweepPhase,
  HIGHLIGHT_RATIO,
  pickLineStyle,
  resolveContent,
} from './skeleton.utils';

const AnimatedText = Animated.createAnimatedComponent(HeroText);

/**
 * A line of the invisible text that holds Skeleton.Text open. Being longer
 * than any line, it takes the width long text would take in the same parent,
 * even in one that shrinks its children to their content. Real letters: iOS
 * measures zero-width characters as having no height in RTL.
 */
const LINE_STRUT = 'W'.repeat(100);

// --------------------------------------------------

/**
 * A skeleton's settings on top of its group's, with everything that follows
 * from them: whether it loads, and the presets for the swap.
 *
 * @param own - The settings from the skeleton's props
 * @param isDataMissing - `undefined` without a `data` prop
 */
function useSkeleton(
  own: SkeletonSettings,
  isDataMissing: boolean | undefined
) {
  const settings = mergeSettings(useSkeletonGroup(), own);
  const { variant = 'shimmer', animation } = settings;

  const isLoading = settings.isLoading ?? isDataMissing ?? true;

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);
  const ownAnimation = animation === 'disable-all' ? false : animation;

  /**
   * The top-level timing of `animation` times the loop, so the swap gets
   * only the presets passed in it, or its default fade.
   */
  const { entering, exiting } = useMotionPresence({
    animation:
      ownAnimation === false || ownAnimation === undefined
        ? ownAnimation
        : { entering: ownAnimation.entering, exiting: ownAnimation.exiting },
    defaults: variant === 'none' ? NO_PRESENCE : ROOT_PRESENCE,
    isAllAnimationsDisabled,
  });

  return {
    isDataMissing,
    isLoading,
    variant,
    animation: ownAnimation,
    highlightColor: settings.highlightColor,
    classNames: settings.classNames,
    isAllAnimationsDisabled,
    entering,
    exiting,
  };
}

/** `data={undefined}` means "not there yet", so passing the prop counts */
function getIsDataMissing(props: { data?: unknown }): boolean | undefined {
  return 'data' in props
    ? props.data === undefined || props.data === null
    : undefined;
}

type ResolvedSkeleton = ReturnType<typeof useSkeleton>;

// --------------------------------------------------

/**
 * The shimmer: this skeleton's part of a highlight that crosses the window,
 * from its left edge to its right (reversed in RTL). All skeletons on the
 * screen show the same highlight at the same speed: they share a clock, and
 * each runs behind it by the time the highlight takes to get to it. With
 * motion off there is no sweep, and no highlight.
 */
const Shimmer = ({
  frame,
  animation,
  highlightColor,
  highlightClassName,
  isAllAnimationsDisabled,
}: {
  frame: { x: number; width: number };
  animation: MotionLoopAnimation | undefined;
  highlightColor: string | undefined;
  highlightClassName: string;
  isAllAnimationsDisabled: boolean;
}) => {
  const isRTL = useIsRTL();
  const { width: windowWidth } = useWindowDimensions();
  // A `bg-*` class is read and drawn as the highlight
  const classHighlightColor = (
    useResolveClassNames(highlightClassName) as ViewStyle
  ).backgroundColor as string | undefined;

  const sweepStyle = useMotionLoop({
    animation,
    keyframes: isRTL ? SWEEP_KEYFRAMES.rtl : SWEEP_KEYFRAMES.ltr,
    defaults: SHIMMER_LOOP,
    isAllAnimationsDisabled,
    phase: getSweepPhase(frame, windowWidth, isRTL),
  });

  const color = highlightColor ?? classHighlightColor;
  const highlightStyle = useMemo(
    () => (color ? createHighlightStyle(color) : undefined),
    [color]
  );

  if (!sweepStyle || !highlightStyle) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        skeletonStyleSheet.highlight,
        { width: windowWidth * HIGHLIGHT_RATIO },
        highlightStyle,
        sweepStyle,
      ]}
    />
  );
};

// --------------------------------------------------

/** The shape shown while loading: its fill, with the variant's loop */
const Placeholder = ({
  skeleton,
  children,
  className,
  style,
  onLayout,
  ...restProps
}: Omit<
  SkeletonProps,
  keyof SkeletonSettings | 'data' | 'placeholder' | 'keepMounted' | 'children'
> & {
  skeleton: Omit<ResolvedSkeleton, 'entering' | 'exiting'>;
  children?: ReactNode;
}) => {
  const {
    variant,
    animation,
    highlightColor,
    classNames,
    isAllAnimationsDisabled,
  } = skeleton;

  // Where the skeleton is in the window
  const [frame, setFrame] = useState<{ x: number; width: number }>();

  const rootClassName = skeletonClassNames.root({ className });

  /**
   * The pulse runs on the skeleton itself, so its layout classes (`flex-1`,
   * `absolute`, `self-*`) lay it out. It pulses from half the opacity of its
   * classes to all of it, so `opacity-80` dims the whole pulse.
   */
  const classOpacity = (
    useResolveClassNames(variant === 'pulse' ? rootClassName : '') as ViewStyle
  ).opacity;
  const pulseOpacity = typeof classOpacity === 'number' ? classOpacity : 1;
  const pulseKeyframes = useMemo(
    () => (variant === 'pulse' ? getPulseKeyframes(pulseOpacity) : undefined),
    [variant, pulseOpacity]
  );

  const pulseStyle = useMotionLoop({
    animation,
    keyframes: pulseKeyframes,
    defaults: PULSE_LOOP,
    isAllAnimationsDisabled,
  });

  const handleLayout = (event: LayoutChangeEvent) => {
    const view = event.currentTarget;
    if (variant === 'shimmer' && typeof view !== 'number') {
      view.measureInWindow((x, _y, width) =>
        setFrame((current) =>
          current?.x === x && current.width === width ? current : { x, width }
        )
      );
    }
    if (typeof onLayout === 'function') {
      onLayout(event);
    }
  };

  return (
    <Animated.View
      // Someone who makes it accessible has something to say with it
      {...(restProps.accessible ? undefined : HIDDEN_FROM_SCREEN_READERS)}
      style={[skeletonStyleSheet.borderCurve, style, pulseStyle]}
      className={rootClassName}
      {...restProps}
      onLayout={handleLayout}
    >
      {children}
      {variant === 'shimmer' && frame && frame.width > 0 ? (
        <Shimmer
          frame={frame}
          animation={animation}
          highlightColor={highlightColor}
          highlightClassName={skeletonClassNames.highlight({
            className: classNames?.highlight,
          })}
          isAllAnimationsDisabled={isAllAnimationsDisabled}
        />
      ) : null}
    </Animated.View>
  );
};

// --------------------------------------------------

/**
 * `keepMounted` content: hidden while loading, then faded in where it is.
 * It never mounts anew, so the fade is a transition instead of a preset.
 */
const MountedContent = ({
  skeleton,
  size,
  children,
}: {
  skeleton: ResolvedSkeleton;
  size: { width: number; height: number } | undefined;
  children: ReactNode;
}) => {
  const { isLoading, variant, animation, classNames, isAllAnimationsDisabled } =
    skeleton;
  const entering = animation ? animation.entering : undefined;

  const transitionStyle = useMotionTransition({
    animation:
      variant === 'none' || animation === false
        ? false
        : isMotion(entering)
          ? entering
          : undefined,
    defaults: CONTENT_MOTION,
    isAllAnimationsDisabled,
  });

  return (
    <Animated.View
      {...(isLoading ? HIDDEN_FROM_SCREEN_READERS : undefined)}
      pointerEvents={isLoading ? 'none' : undefined}
      className={isLoading ? undefined : classNames?.content}
      style={
        isLoading
          ? [skeletonStyleSheet.hiddenContent, size, NO_TRANSITION]
          : transitionStyle
      }
    >
      {children}
    </Animated.View>
  );
};

// --------------------------------------------------

const SkeletonRoot = <TData,>(props: SkeletonProps<TData>) => {
  const {
    children,
    data,
    placeholder,
    keepMounted = false,
    isLoading: ownIsLoading,
    variant,
    animation,
    highlightColor,
    classNames,
    onLayout,
    ...restProps
  } = props;

  const skeleton = useSkeleton(
    {
      isLoading: ownIsLoading,
      variant,
      animation,
      highlightColor,
      classNames,
    },
    getIsDataMissing(props)
  );
  const { isLoading, isDataMissing, entering, exiting } = skeleton;

  const [size, setSize] = useState<{ width: number; height: number }>();

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (keepMounted) {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }
      if (typeof onLayout === 'function') {
        onLayout(event);
      }
    },
    [keepMounted, onLayout]
  );

  const content =
    (isLoading ? keepMounted : !isDataMissing) &&
    resolveContent(children, data);

  return (
    <>
      {isLoading ? (
        <Placeholder
          skeleton={skeleton}
          entering={entering}
          exiting={exiting}
          onLayout={handleLayout}
          {...restProps}
        >
          {placeholder}
        </Placeholder>
      ) : null}
      {!content ? null : keepMounted ? (
        <MountedContent skeleton={skeleton} size={size}>
          {content}
        </MountedContent>
      ) : (
        <Animated.View
          entering={entering}
          exiting={exiting}
          className={skeleton.classNames?.content}
        >
          {content}
        </Animated.View>
      )}
    </>
  );
};

// --------------------------------------------------

const SkeletonText = <TData,>(props: SkeletonTextProps<TData>) => {
  const {
    children,
    data,
    lines = 1,
    className,
    classNames,
    style,
    isLoading: ownIsLoading,
    variant,
    animation,
    highlightColor,
    ...textProps
  } = props;

  const skeleton = useSkeleton(
    {
      isLoading: ownIsLoading,
      variant,
      animation,
      highlightColor,
      classNames,
    },
    getIsDataMissing(props)
  );
  const { isLoading, isDataMissing, entering, exiting } = skeleton;

  const classStyle = useResolveClassNames(
    isLoading && className ? className : ''
  );

  const barClassStyle = useResolveClassNames(
    classNames?.line ?? ''
  ) as ViewStyle;
  const { fontScale } = useWindowDimensions();

  if (!isLoading) {
    const content = isDataMissing ? null : resolveContent(children, data);

    return content === null ? null : (
      <AnimatedText
        key="content"
        entering={entering}
        exiting={exiting}
        className={className}
        style={style}
        {...textProps}
      >
        {content}
      </AnimatedText>
    );
  }

  const textStyle = StyleSheet.flatten([
    classStyle,
    style as TextStyle,
  ]) as TextStyle;
  const strutStyle = pickLineStyle(textStyle);
  const lineStyle = getLineAlignment(textStyle);
  // A height class on the bar wins over the height from the font size
  const barStyle =
    barClassStyle.height === undefined
      ? {
          height: getBarHeight(
            textStyle,
            textProps.allowFontScaling === false
              ? 1
              : Math.min(
                  fontScale,
                  // `0` and `null` mean no maximum
                  (textProps.maxFontSizeMultiplier as number | null) || Infinity
                )
          ),
        }
      : undefined;
  // Bars of a fixed width leave the rest of a row to its other content
  const strutWidth =
    typeof barClassStyle.width === 'number' ? barClassStyle.width : undefined;
  const lineCount = Math.max(1, Math.floor(lines));

  return (
    <Animated.View
      key="skeleton"
      entering={entering}
      exiting={exiting}
      {...HIDDEN_FROM_SCREEN_READERS}
      className={className}
      style={style as ViewStyle}
    >
      <View>
        {/* As tall and wide as the text will be, at any system text size */}
        <HeroText
          style={[strutStyle, skeletonStyleSheet.strut, { width: strutWidth }]}
          numberOfLines={lineCount}
          adjustsFontSizeToFit={false}
          allowFontScaling={textProps.allowFontScaling as boolean | undefined}
          maxFontSizeMultiplier={
            textProps.maxFontSizeMultiplier as number | undefined
          }
        >
          {Array(lineCount).fill(LINE_STRUT).join('\n')}
        </HeroText>
        <View style={StyleSheet.absoluteFill}>
          {Array.from({ length: lineCount }, (_, index) => (
            <View
              key={index}
              className={skeletonClassNames.textLine()}
              style={lineStyle}
            >
              <Placeholder
                skeleton={skeleton}
                style={barStyle}
                className={skeletonClassNames.textBar({
                  isLast: lineCount > 1 && index === lineCount - 1,
                  className: classNames?.line,
                })}
              />
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
};

// --------------------------------------------------

SkeletonRoot.displayName = DISPLAY_NAME.SKELETON;
SkeletonText.displayName = DISPLAY_NAME.SKELETON_TEXT;

/**
 * Compound Skeleton component for displaying loading placeholders
 *
 * @component Skeleton - Loading placeholder with a shimmer or pulse loop.
 * Shows the skeleton while it loads (`isLoading`, or `data` that is still
 * missing), otherwise its children, with a fade as they swap. The loops are
 * CSS keyframes timed by `animation`; the pulse fades the skeleton between
 * half its opacity and all of it, and the shimmer is one highlight crossing
 * all skeletons on the screen. Shape, size and layout are controlled via
 * className. Inside a SkeletonGroup it follows the group's settings.
 *
 * @component Skeleton.Text - Text with its own placeholder: one bar per
 * line, sized by the text's classes, so nothing moves as the text arrives.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/skeleton
 */
const Skeleton = Object.assign(SkeletonRoot, {
  /** @optional Text that shows bars of the same height while it loads */
  Text: SkeletonText,
});

export default Skeleton;
