import type { ViewStyle } from 'react-native';

/*
 * When the app's `style` animates a property with a worklet
 * (`useAnimatedStyle`), the part stops animating that property: its
 * transition and its keyframes leave it to the app. Plain values in `style`
 * keep the part's motion (they are values, not motion).
 */

/** A `useAnimatedStyle` result, as Reanimated hands it to a component */
interface AnimatedStyleHandle {
  viewDescriptors: unknown;
  initial?: { value?: Record<string, unknown> };
}

function isAnimatedStyleHandle(style: unknown): style is AnimatedStyleHandle {
  return (
    typeof style === 'object' && style !== null && 'viewDescriptors' in style
  );
}

/**
 * The properties the app's worklets animate: the keys of every
 * `useAnimatedStyle` result in `style`, read from its first-run value.
 * Sorted, so the result is stable for memoization.
 */
export function getWorkletProperties(style: unknown): string[] {
  const properties = new Set<string>();
  const visit = (entry: unknown) => {
    if (Array.isArray(entry)) {
      entry.forEach(visit);
    } else if (isAnimatedStyleHandle(entry)) {
      Object.keys(entry.initial?.value ?? {}).forEach((key) =>
        properties.add(key)
      );
    }
  };
  visit(style);
  return [...properties].sort();
}

const TRANSITION_ARRAYS = [
  'transitionDuration',
  'transitionTimingFunction',
  'transitionDelay',
] as const;

/**
 * A transition style without the given properties. The timing arrays match
 * `transitionProperty` by index, so they are filtered with it.
 */
export function transitionWithout(
  transition: ViewStyle | undefined,
  properties: readonly string[]
): ViewStyle | undefined {
  const listed = (transition as Record<string, unknown> | undefined)
    ?.transitionProperty;
  if (!transition || properties.length === 0 || !Array.isArray(listed)) {
    return transition;
  }
  const keep = listed.map((property) => !properties.includes(property));
  if (keep.every(Boolean)) {
    return transition;
  }
  if (!keep.some(Boolean)) {
    return { transitionProperty: 'none', transitionDuration: 0 } as ViewStyle;
  }
  const filtered: Record<string, unknown> = {
    ...transition,
    transitionProperty: listed.filter((_, index) => keep[index]),
  };
  for (const key of TRANSITION_ARRAYS) {
    const values = filtered[key];
    if (Array.isArray(values)) {
      filtered[key] = values.filter((_, index) => keep[index]);
    }
  }
  return filtered as ViewStyle;
}

/**
 * A keyframe animation without the given properties: they are removed from
 * every keyframe. When nothing is left to animate, the animation is dropped.
 * Worklet styles in `animated` are returned as they are.
 */
export function keyframesWithout<T>(
  animated: T,
  properties: readonly string[]
): T | undefined {
  if (
    properties.length === 0 ||
    typeof animated !== 'object' ||
    animated === null ||
    Array.isArray(animated) ||
    isAnimatedStyleHandle(animated)
  ) {
    return animated;
  }
  const style = animated as Record<string, unknown>;
  const keyframes = style.animationName;
  if (typeof keyframes !== 'object' || keyframes === null) {
    return animated;
  }

  let changed = false;
  let hasProperties = false;
  const filtered: Record<string, Record<string, unknown>> = {};
  for (const [offset, frame] of Object.entries(
    keyframes as Record<string, Record<string, unknown>>
  )) {
    const kept: Record<string, unknown> = {};
    for (const [property, value] of Object.entries(frame)) {
      if (properties.includes(property)) {
        changed = true;
      } else {
        kept[property] = value;
        hasProperties = true;
      }
    }
    filtered[offset] = kept;
  }

  if (!changed) {
    return animated;
  }
  if (!hasProperties) {
    return undefined;
  }
  return { ...style, animationName: filtered } as T;
}
