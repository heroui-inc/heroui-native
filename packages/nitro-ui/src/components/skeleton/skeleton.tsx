import { useRef, type ReactNode, type Ref } from 'react';
import { View, type ViewRef } from 'nitro-ui-renderer';
import { useMergedRef } from '../../helpers/internal/hooks';
import type { ViewProps } from '../../helpers/internal/types';
import {
  resolveSkeletonAnimation,
  transparentOf,
  useFadeIn,
  usePulseLoop,
  useShimmerHighlightColor,
  useShimmerLoop,
  useSkeletonMetrics,
} from './skeleton.animation';
import { DISPLAY_NAME } from './skeleton.constants';
import { skeletonClassNames } from './skeleton.styles';
import type { SkeletonProps } from './skeleton.types';

// --------------------------------------------------

/** A view that fades in when it mounts, like an `Animated.View` with `entering={FadeIn}`. */
function FadeInView({
  ref,
  fadeInDuration,
  children,
  ...rest
}: ViewProps & { ref?: Ref<ViewRef>; fadeInDuration: number | undefined; children?: ReactNode }) {
  const view = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(view, ref);
  useFadeIn(view, fadeInDuration);
  return (
    <View ref={mergedRef} {...rest}>
      {children}
    </View>
  );
}

// --------------------------------------------------

function Skeleton(props: SkeletonProps) {
  const {
    ref,
    children,
    isLoading = true,
    variant = 'shimmer',
    animation,
    isAnimatedStyleActive = true,
    className,
    ...rest
  } = props;

  const root = useRef<ViewRef>(null);
  const shimmerView = useRef<ViewRef>(null);
  const pulseView = useRef<ViewRef>(null);
  const rootRef = useMergedRef(root, ref);

  const settings = resolveSkeletonAnimation(animation, variant, isAnimatedStyleActive);
  const showsShimmer = isLoading && variant === 'shimmer';
  const metrics = useSkeletonMetrics(root, showsShimmer);
  const highlight = useShimmerHighlightColor(settings.shimmer?.highlightColor);

  useShimmerLoop(shimmerView, isLoading ? settings.shimmer : undefined, metrics);
  usePulseLoop(pulseView, isLoading ? settings.pulse : undefined);

  if (!isLoading) {
    return (
      <FadeInView key="content" ref={ref} fadeInDuration={settings.fadeInDuration}>
        {children}
      </FadeInView>
    );
  }

  const bone = (
    <FadeInView
      key="skeleton"
      ref={rootRef}
      fadeInDuration={settings.fadeInDuration}
      className={skeletonClassNames.root({ className })}
      {...rest}
    >
      {showsShimmer && metrics.width > 0 ? (
        <View
          ref={shimmerView}
          layout={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          style={{
            background: {
              type: 'linear-gradient',
              colors: [transparentOf(highlight), highlight, transparentOf(highlight)],
              start: { x: 0, y: 0.5 },
              end: { x: 1, y: 0.5 },
            },
          }}
        />
      ) : null}
    </FadeInView>
  );

  // Like heroui-native, the pulse fades a wrapper, so the root's own opacity and fade in stay free.
  if (variant === 'pulse') {
    return <View ref={pulseView}>{bone}</View>;
  }

  return bone;
}

// --------------------------------------------------

Skeleton.displayName = DISPLAY_NAME.SKELETON;

/**
 * Skeleton component for displaying loading placeholders
 *
 * @component Skeleton - Loading placeholder with a shimmer or pulse effect. Shows the
 * placeholder while isLoading is true, otherwise its children. Customize the animations with
 * the animation prop; shape and size the placeholder with className.
 */
export default Skeleton;
