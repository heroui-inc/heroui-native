import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type Ref,
} from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { withUniwind } from 'uniwind';
import {
  getWorkletProperties,
  hasPseudoStyle,
  keyframesWithout,
  transitionWithout,
} from './motion.ownership';
import type { MotionLayer, MotionShared, MotionStyle } from './motion.types';
import {
  hasNamedProperties,
  warnAboutIneffectiveClasses,
  warnAboutIneffectiveTimings,
} from './motion.warnings';
import { NO_TRANSITION } from './use-motion-transition';

/**
 * Development only: warns when `animation` times a property the part's
 * style never sets. Checked once the part is placed (so a measured value,
 * the Tabs indicator's width, counts) and again only when the timing
 * changes. The style is flattened only for a timing that names properties.
 * In production this is a no-op, not even a hook.
 */
const useTimingCheck: (
  transition: object | undefined,
  isPlaced: boolean,
  read: () => {
    style: Record<string, unknown>;
    appWorkletProperties: readonly string[];
    className: unknown;
  }
) => void = __DEV__
  ? (transition, isPlaced, read) => {
      const readRef = useRef(read);
      readRef.current = read;
      useEffect(() => {
        if (!isPlaced || !hasNamedProperties(transition)) {
          return;
        }
        const { style, appWorkletProperties, className } = readRef.current();
        warnAboutIneffectiveTimings(
          transition,
          style,
          appWorkletProperties,
          className
        );
      }, [transition, isPlaced]);
    }
  : () => {};

const NO_SHARED: MotionShared = Object.freeze({});

/** What the nearest Motion ancestor shares (see {@link MotionLayer.share}) */
const MotionSharedContext = createContext<MotionShared>(NO_SHARED);

/** Keeps the previous object while every value is the same */
function useShallowStable(value: MotionShared | undefined) {
  const ref = useRef(value);
  const previous = ref.current;
  const isSame =
    previous !== undefined &&
    value !== undefined &&
    Object.keys(previous).length === Object.keys(value).length &&
    Object.keys(value).every((key) => previous[key] === value[key]);
  if (!isSame) {
    ref.current = value;
  }
  return ref.current;
}

/**
 * Bridges className to Reanimated CSS transitions, and keeps the library's
 * values out of the app's `style`.
 *
 * Reanimated only sees the `style` prop of the animated component. A plain
 * `Animated.View className="..."` resolves className further down (in the
 * Uniwind-wrapped host view), so Reanimated never sees those values change
 * and nothing transitions.
 *
 * Here `withUniwind` resolves className into style first, including `data-*`
 * attribute variants, which it matches against the component's own props.
 * It hands the result over as `[classNameStyle, style]`. The bridge then
 * stacks the layers for the animated component:
 *
 * 1. `motionLayer.base`: static library styles
 * 2. className, resolved for the current state
 * 3. `motionLayer.transition`: the part's transition
 * 4. `motionLayer.animated`: keyframes or a worklet style the part runs.
 *    A property the app's `style` animates with a worklet is left out of
 *    both 3 and 4, so the app's motion wins without turning the part's off
 * 5. values the part resolves for the current state (`motionLayer.resolve`),
 *    its transforms before the className transform
 * 6. `style`: the app's, which overrides everything
 *
 * A part re-renders only when a value it shows changes. Every part runs
 * Uniwind and a Reanimated component, which is too much work to repeat for
 * parts that didn't change, e.g. the 28 radios of a group whose selection
 * moved between two others. So the returned part:
 * - is memoized on its props; `style` is compared one level deep
 * - renders its children through a slot (a context the part provides), so
 *   new child elements re-render the children, not the part
 * - turns function props into stable functions that call the latest one, so
 *   an inline callback doesn't re-render it
 */
export function createMotionComponent<TProps extends object>(
  Component: ComponentType<TProps>
) {
  const AnimatedComponent = Animated.createAnimatedComponent(
    Component as ComponentType<any>
  );

  const MotionComponent = (props: any) => {
    const { className, style, motionLayer, children, ...rest } = props as {
      className?: string;
      style?: StyleProp<ViewStyle>;
      motionLayer?: MotionLayer;
      children?: ReactNode;
    } & Record<string, unknown>;

    if (__DEV__) {
      warnAboutIneffectiveClasses(className);
    }

    // `withUniwind` passes `[classNameStyle, style]` whenever either is set
    const [classStyle, appStyle] = Array.isArray(style)
      ? (style as StyleProp<ViewStyle>[])
      : [undefined, style];

    const shared = useContext(MotionSharedContext);

    const needsCurrent =
      motionLayer?.resolve !== undefined || motionLayer?.share !== undefined;
    const current = needsCurrent
      ? (StyleSheet.flatten([classStyle, appStyle]) ?? {})
      : undefined;

    const resolved = current
      ? motionLayer?.resolve?.(current, shared)
      : undefined;

    // Transitions stay off while a value the part needs is unknown, and for
    // one commit after it becomes known, so each placement is instant: the
    // first one and any after the part stopped being ready (a tab selected
    // before it was measured)
    const isReady = resolved?.isReady !== false;
    const [isSettled, setIsSettled] = useState(isReady);
    useEffect(() => {
      if (isReady !== isSettled) {
        setIsSettled(isReady);
      }
    }, [isReady, isSettled]);

    let ownedTransform: ViewStyle | undefined;
    if (resolved?.transform) {
      const classTransform = StyleSheet.flatten(classStyle)?.transform;
      ownedTransform = {
        transform: [
          ...resolved.transform,
          ...(Array.isArray(classTransform) ? classTransform : []),
        ],
      };
    }

    // A property the app animates with a worklet is the app's: the part's
    // transition and keyframes leave it alone
    const workletProperties = getWorkletProperties(appStyle).join(',');
    // The first render mounts with transitions off: Reanimated processes the
    // whole transition of every view it mounts, then drops it, since a view
    // that just mounted has nothing to transition from. The render that first
    // changes a value brings the transition with it, so that change animates.
    const hasMounted = useRef(false);
    useEffect(() => {
      hasMounted.current = true;
    }, []);
    const transition =
      isReady &&
      isSettled &&
      // Pseudo-selector values (`':active'`) take the transition on mount
      (hasMounted.current || hasPseudoStyle(appStyle))
        ? motionLayer?.transition
        : NO_TRANSITION;
    const animated = motionLayer?.animated;
    const [partTransition, partAnimated] = useMemo(() => {
      const owned = workletProperties ? workletProperties.split(',') : [];
      return [
        transitionWithout(transition, owned),
        keyframesWithout(animated, owned),
      ];
    }, [transition, animated, workletProperties]);

    // Development: a timing in `animation` for a property this part's style
    // never sets has nothing to time (see `useTimingCheck`)
    useTimingCheck(motionLayer?.transition, isReady && isSettled, () => ({
      style: (StyleSheet.flatten([
        motionLayer?.base,
        classStyle,
        resolved?.style,
        ownedTransform,
        appStyle,
      ]) ?? {}) as Record<string, unknown>,
      appWorkletProperties: workletProperties
        ? workletProperties.split(',')
        : [],
      className,
    }));

    const sharedValue = useShallowStable(
      current ? motionLayer?.share?.(current) : undefined
    );

    const content = sharedValue ? (
      <MotionSharedContext.Provider value={sharedValue}>
        {children}
      </MotionSharedContext.Provider>
    ) : (
      children
    );

    return (
      <AnimatedComponent
        {...rest}
        style={[
          motionLayer?.base,
          classStyle,
          partTransition,
          partAnimated,
          resolved?.style,
          ownedTransform,
          appStyle,
        ]}
      >
        {content}
      </AnimatedComponent>
    );
  };

  const MotionPartInner = memo(
    withUniwind(MotionComponent as ComponentType<any>),
    arePartPropsEqual
  );

  /**
   * The part as the app renders it. It re-renders only what changed:
   * - children go through {@link MotionSlotContext}, so new child elements
   *   re-render the children, not the part
   * - callbacks become stable functions that call the latest one
   * - the memo compares the rest (className, data attributes, `style`,
   *   `motionLayer`…), so an unchanged part skips Uniwind and Reanimated
   *
   * `render` is not a callback: a function given to it returns what the
   * part shows, so a new one re-renders the part (see `useStableCallbacks`).
   */
  const MotionPart = (props: any) => {
    const { children, ...rest } = props as { children?: ReactNode };
    const stableProps = useStableCallbacks(rest);

    if (children === undefined || typeof children === 'function') {
      return <MotionPartInner {...stableProps}>{children}</MotionPartInner>;
    }

    return (
      <MotionSlotContext.Provider value={children}>
        <MotionPartInner {...stableProps}>{MOTION_SLOT}</MotionPartInner>
      </MotionSlotContext.Provider>
    );
  };

  return MotionPart as unknown as ComponentType<
    Omit<TProps, 'style'> & {
      className?: string;
      style?: MotionStyle;
      /** The part's own layer (transition, base, resolved values), see {@link MotionLayer} */
      motionLayer?: MotionLayer;
      ref?: Ref<any>;
    }
  >;
}

// --------------------------------------------------
// Re-render only what changed

/** The children of the nearest Motion part, read by its slot */
const MotionSlotContext = createContext<ReactNode>(null);

function MotionSlot() {
  return <>{useContext(MotionSlotContext)}</>;
}

/** One element for every part: React skips it unless the children change */
const MOTION_SLOT = <MotionSlot />;

/**
 * Replaces function props with stable functions that call the latest one,
 * so a callback created on every render doesn't re-render the part.
 * `render` keeps its identity: its result is the part's output, so the part
 * has to render again when the function changes.
 */
function useStableCallbacks(props: Record<string, unknown>) {
  const latest = useRef<Record<string, unknown>>({});
  const stable = useRef<Record<string, (...args: unknown[]) => unknown>>({});
  const result: Record<string, unknown> = {};
  for (const key in props) {
    const value = props[key];
    if (typeof value === 'function' && key !== 'ref' && key !== 'render') {
      latest.current[key] = value;
      result[key] = stable.current[key] ??= (...args: unknown[]) =>
        (latest.current[key] as (...a: unknown[]) => unknown)?.(...args);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function isShallowEqualObject(a: unknown, b: unknown) {
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    return false;
  }
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const keys = Object.keys(aRecord);
  if (keys.length !== Object.keys(bRecord).length) {
    return false;
  }
  return keys.every((key) => aRecord[key] === bRecord[key]);
}

/** `style` is compared one level deep: an inline `{ opacity: 0.5 }` is equal */
function isSameStyle(a: unknown, b: unknown) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every((item, i) => item === b[i] || isShallowEqualObject(item, b[i]))
    );
  }
  return isShallowEqualObject(a, b);
}

function arePartPropsEqual(
  prev: Record<string, unknown>,
  next: Record<string, unknown>
) {
  const keys = Object.keys(next);
  if (keys.length !== Object.keys(prev).length) return false;
  for (const key of keys) {
    if (prev[key] === next[key]) continue;
    if (key === 'style' && isSameStyle(prev[key], next[key])) continue;
    return false;
  }
  return true;
}
