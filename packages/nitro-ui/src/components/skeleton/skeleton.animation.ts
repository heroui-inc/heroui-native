import { useContext, useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { AnimationCurve, processColor, useRootContext, type ViewRef } from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { useCSSVariable, useUniwind } from 'uniwind';
import {
  DEFAULT_FADE_IN_DURATION,
  DEFAULT_PULSE_DURATION,
  DEFAULT_PULSE_MAX_OPACITY,
  DEFAULT_PULSE_MIN_OPACITY,
  DEFAULT_SHIMMER_DURATION,
  DEFAULT_SPEED,
} from './skeleton.constants';
import type { SkeletonAnimation, SkeletonEasing, SkeletonRootAnimation } from './skeleton.types';

// --------------------------------------------------
// Easing

const linear: SkeletonEasing = (t) => t;

/** CSS `cubic-bezier(x1, y1, x2, y2)`, like Reanimated's `Easing.bezier`. */
function bezier(x1: number, y1: number, x2: number, y2: number): SkeletonEasing {
  const coordinate = (t: number, p1: number, p2: number) =>
    3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
  const slope = (t: number, p1: number, p2: number) =>
    3 * (1 - t) * (1 - t) * p1 + 6 * (1 - t) * t * (p2 - p1) + 3 * t * t * (1 - p2);
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton's method for the curve parameter at x, then the curve's y there.
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = slope(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      t -= (coordinate(t, x1, x2) - x) / d;
    }
    return coordinate(t, y1, y2);
  };
}

/** Reanimated's `Easing.inOut(Easing.ease)`, heroui-native's default pulse easing. */
const ease = bezier(0.42, 0, 1, 1);
const easeInOut: SkeletonEasing = (t) => (t < 0.5 ? ease(t * 2) / 2 : 1 - ease((1 - t) * 2) / 2);

// --------------------------------------------------
// Animation settings

type ConfigOf<T> = Extract<T, Record<string, unknown>>;

const isOff = (value: unknown) =>
  value === false ||
  value === 'disabled' ||
  (typeof value === 'object' && value !== null && 'state' in value && (value.state === false || value.state === 'disabled'));

/** The options of an animation config, or none when it's a boolean or a state string. */
const optionsOf = <T,>(value: T): Partial<ConfigOf<T>> =>
  typeof value === 'object' && value !== null ? (value as ConfigOf<T>) : {};

export interface SkeletonAnimationSettings {
  /** Fade in duration in ms, or undefined when the skeleton mounts without a fade */
  fadeInDuration: number | undefined;
  /** Shimmer sweep, or undefined when it doesn't run */
  shimmer: { duration: number; easing: SkeletonEasing; highlightColor: string | undefined } | undefined;
  /** Pulse, or undefined when it doesn't run */
  pulse: { duration: number; easing: SkeletonEasing; minOpacity: number; maxOpacity: number } | undefined;
}

/**
 * Resolves heroui-native's animation prop: which animations run, and their settings.
 * `variant="none"` skips the default fade in unless `animation.entering` is set.
 */
export function resolveSkeletonAnimation(
  animation: SkeletonRootAnimation | undefined,
  variant: SkeletonAnimation,
  isAnimatedStyleActive: boolean
): SkeletonAnimationSettings {
  const root = optionsOf(animation);
  const isAllDisabled = animation === 'disable-all' || root.state === 'disable-all';
  const isRootDisabled = isAllDisabled || isOff(animation);

  const entering = root.entering;
  const fadesIn = !isAllDisabled && !isOff(entering) && (variant !== 'none' || entering !== undefined);

  const shimmer = root.shimmer;
  const shimmerOptions = optionsOf(shimmer);
  const runsShimmer = variant === 'shimmer' && !isRootDisabled && !isOff(shimmer) && isAnimatedStyleActive;

  const pulse = root.pulse;
  const pulseOptions = optionsOf(pulse);
  const runsPulse = variant === 'pulse' && !isRootDisabled && !isOff(pulse) && isAnimatedStyleActive;

  return {
    fadeInDuration: fadesIn ? (optionsOf(entering).duration ?? DEFAULT_FADE_IN_DURATION) : undefined,
    shimmer: runsShimmer
      ? {
          duration: (shimmerOptions.duration ?? DEFAULT_SHIMMER_DURATION) / (shimmerOptions.speed ?? DEFAULT_SPEED),
          easing: shimmerOptions.easing ?? linear,
          highlightColor: shimmerOptions.highlightColor,
        }
      : undefined,
    pulse: runsPulse
      ? {
          duration: pulseOptions.duration ?? DEFAULT_PULSE_DURATION,
          easing: pulseOptions.easing ?? easeInOut,
          minOpacity: pulseOptions.minOpacity ?? DEFAULT_PULSE_MIN_OPACITY,
          maxOpacity: pulseOptions.maxOpacity ?? DEFAULT_PULSE_MAX_OPACITY,
        }
      : undefined,
  };
}

/** The shimmer's highlight color: a custom one, else heroui-native's default for the theme. */
export function useShimmerHighlightColor(highlightColor: string | undefined) {
  const { theme } = useUniwind();
  const background = useCSSVariable('--color-background');
  return useMemo(() => {
    if (highlightColor !== undefined) return processColor(highlightColor);
    const base = typeof background === 'string' || typeof background === 'number' ? background : 'transparent';
    // heroui-native: colorKit.increaseBrightness(background, 10) at 10% alpha in dark mode,
    // decreaseBrightness(background, 10) at 75% alpha in light mode.
    return theme === 'dark' ? withAlpha(shiftBrightness(base, 10), 0.1) : withAlpha(shiftBrightness(base, -10), 0.75);
  }, [highlightColor, theme, background]);
}

/** Moves HSV brightness by `amount` percentage points, like colorKit's in/decreaseBrightness. */
function shiftBrightness(color: string | number, amount: number) {
  const rgba = processColor(color) >>> 0;
  const channels = [(rgba >>> 24) & 0xff, (rgba >>> 16) & 0xff, (rgba >>> 8) & 0xff];
  const value = Math.max(...channels) / 255;
  const next = Math.min(1, Math.max(0, value + amount / 100));
  const shifted = channels.map((c) => Math.round(value === 0 ? next * 255 : Math.min(255, (c * next) / value)));
  return ((shifted[0]! << 24) | (shifted[1]! << 16) | (shifted[2]! << 8) | (rgba & 0xff)) >>> 0;
}

function withAlpha(rgba: number, alpha: number) {
  return ((rgba & 0xffffff00) | Math.round(alpha * 255)) >>> 0;
}

/** The same color fully transparent, so the gradient fades out without darkening. */
export const transparentOf = (rgba: number) => (rgba & 0xffffff00) >>> 0;

// --------------------------------------------------
// Native animations

/** Fades a view in when it mounts, like Reanimated's `entering={FadeIn}`. */
export function useFadeIn(view: RefObject<ViewRef | null>, duration: number | undefined) {
  useLayoutEffect(() => {
    const current = view.current;
    if (duration === undefined || !current) return;
    current.opacity = 0;
    const animator = current.animate(duration / 1000, AnimationCurve.EaseOut, () => {
      current.opacity = 1;
    });
    animator.startAnimation();
    return () => animator.stopAnimation();
    // Only on mount, like a Reanimated `entering` animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * The skeleton's width and its left edge in the window, measured after every layout pass,
 * plus the width of the root it renders in (heroui-native uses the screen width).
 */
export function useSkeletonMetrics(view: RefObject<ViewRef | null>, enabled: boolean) {
  const renderer = useContext(RendererContext);
  const controller = useRootContext();
  const [metrics, setMetrics] = useState({ width: 0, offset: 0, rootWidth: 0 });
  useLayoutEffect(() => {
    if (!enabled || renderer === undefined) return undefined;
    const measure = () => {
      const current = view.current;
      if (current === null) return;
      const width = current.getFrame().width;
      const offset = current.getFrameInWindow().x;
      const rootWidth = controller.view.getFrame().width;
      setMetrics((last) =>
        last.width === width && last.offset === offset && last.rootWidth === rootWidth
          ? last
          : { width, offset, rootWidth }
      );
    };
    measure();
    return renderer.addLayoutListener(measure);
  }, [renderer, controller, view, enabled]);
  return metrics;
}

/**
 * Sweeps the shimmer from just off the left edge of the window to its right edge, over and
 * over, like heroui-native's `withRepeat(withTiming(1))` on translateX. JavaScript runs on the UI
 * thread in NitroUI, so one native call per frame is what a Reanimated worklet would do.
 */
export function useShimmerLoop(
  view: RefObject<ViewRef | null>,
  shimmer: SkeletonAnimationSettings['shimmer'],
  metrics: { width: number; offset: number; rootWidth: number }
) {
  const { width, offset, rootWidth } = metrics;
  const duration = shimmer?.duration;
  const easing = shimmer?.easing;
  useEffect(() => {
    const current = view.current;
    if (!current || duration === undefined || easing === undefined || !(duration > 0) || width === 0) return;
    const from = -(width + offset);
    const to = rootWidth;
    let start: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const progress = easing(((now - start) % duration) / duration);
      current.setTranslation(from + (to - from) * progress, 0, 0);
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      current.setTranslation(0, 0, 0);
    };
  }, [view, duration, easing, width, offset, rootWidth]);
}

/**
 * Fades the opacity between the pulse's minimum and maximum and back, over and over, like
 * heroui-native's `withRepeat(withTiming(1), -1, true)`.
 */
export function usePulseLoop(view: RefObject<ViewRef | null>, pulse: SkeletonAnimationSettings['pulse']) {
  const duration = pulse?.duration;
  const easing = pulse?.easing;
  const minOpacity = pulse?.minOpacity;
  const maxOpacity = pulse?.maxOpacity;
  useEffect(() => {
    const current = view.current;
    if (
      !current ||
      duration === undefined ||
      easing === undefined ||
      minOpacity === undefined ||
      maxOpacity === undefined ||
      !(duration > 0)
    ) {
      return;
    }
    let start: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const cycle = ((now - start) % (duration * 2)) / duration;
      const progress = easing(cycle <= 1 ? cycle : 2 - cycle);
      current.opacity = minOpacity + (maxOpacity - minOpacity) * progress;
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      current.opacity = 1;
    };
  }, [view, duration, easing, minOpacity, maxOpacity]);
}
