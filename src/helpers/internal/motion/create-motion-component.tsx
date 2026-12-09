import type { ComponentType, Ref } from 'react';
import Animated from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

/**
 * Bridges className to Reanimated CSS transitions.
 *
 * Reanimated only sees the `style` prop of the animated component. A plain
 * `Animated.View className="..."` resolves className further down (in the
 * Uniwind-wrapped host view), so Reanimated never sees those values change
 * and nothing transitions.
 *
 * Here `withUniwind` resolves className into `style` first, including
 * `data-*` attribute variants, which it matches against the component's own
 * props. The animated component then receives the resolved style and runs
 * the transitions. className is not forwarded further, so the style is
 * resolved once.
 */
export function createMotionComponent<TProps extends object>(
  Component: ComponentType<TProps>
) {
  const AnimatedComponent = Animated.createAnimatedComponent(
    Component as ComponentType<any>
  );

  const WithoutClassName = (props: any) => {
    const rest = { ...props };
    delete rest.className;
    return <AnimatedComponent {...rest} />;
  };

  return withUniwind(WithoutClassName) as unknown as ComponentType<
    TProps & { className?: string; ref?: Ref<any> }
  >;
}
