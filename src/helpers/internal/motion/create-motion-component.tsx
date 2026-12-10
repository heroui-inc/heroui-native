import {
  createContext,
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
  keyframesWithout,
  transitionWithout,
} from './motion.ownership';
import type { MotionLayer, MotionShared, MotionStyle } from './motion.types';
import { warnAboutIneffectiveClasses } from './motion.warnings';
import { NO_TRANSITION } from './use-motion-transition';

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

    const isReady = resolved?.isReady !== false;
    const [isSettled, setIsSettled] = useState(isReady);
    useEffect(() => {
      if (isReady && !isSettled) {
        setIsSettled(true);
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
    const transition = isSettled ? motionLayer?.transition : NO_TRANSITION;
    const animated = motionLayer?.animated;
    const [partTransition, partAnimated] = useMemo(() => {
      const owned = workletProperties ? workletProperties.split(',') : [];
      return [
        transitionWithout(transition, owned),
        keyframesWithout(animated, owned),
      ];
    }, [transition, animated, workletProperties]);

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

  return withUniwind(MotionComponent) as unknown as ComponentType<
    Omit<TProps, 'style'> & {
      className?: string;
      style?: MotionStyle;
      /** Internal: the library's layer, see {@link MotionLayer} */
      motionLayer?: MotionLayer;
      ref?: Ref<any>;
    }
  >;
}
