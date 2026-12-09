import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import type {
  MotionAnimation,
  MotionRootAnimation,
} from '../../../helpers/internal/motion';
import type * as SwitchPrimitivesTypes from '../../../primitives/switch/switch.types';

export interface SwitchV2RenderProps {
  isSelected: boolean;
  isDisabled: boolean;
  isPressed: boolean;
}

/**
 * EXPERIMENTAL v2 Switch props.
 *
 * Every state is exposed as a data attribute on the root and the thumb:
 * `data-selected`, `data-pressed`, `data-disabled`. Style any state with
 * className, e.g. `data-[selected=true]:bg-success`.
 */
export interface SwitchV2Props
  extends Omit<SwitchPrimitivesTypes.RootProps, 'children' | 'style'> {
  /** Plain style only: function styles are not supported */
  style?: StyleProp<ViewStyle>;
  children?:
    | React.ReactNode
    | ((props: SwitchV2RenderProps) => React.ReactNode);
  isDisabled?: boolean;
  /**
   * Classes for the track. Nothing is reserved for animation: colors,
   * scale and size per state all come from className.
   */
  className?: string;
  /**
   * How the root moves between states. Also accepts `'disable-all'` to turn
   * off motion for the thumb and any other part inside.
   * @default { duration: 175, easing: 'ease' }
   */
  animation?: MotionRootAnimation;
  /** Background layer behind the content (same contract as v1) */
  background?: React.ReactNode;
}

export interface SwitchV2ThumbProps extends Omit<ViewProps, 'children'> {
  children?:
    | React.ReactNode
    | ((props: SwitchV2RenderProps) => React.ReactNode);
  /**
   * Classes for the thumb. Its travel is derived from the root and thumb
   * sizes, so resizing either needs no extra classes.
   */
  className?: string;
  /**
   * How the thumb moves between states.
   * @default { duration: 250, easing: cubicBezier(0.22, 1, 0.36, 1) }
   */
  animation?: MotionAnimation;
}

export interface SwitchV2ContextValue {
  isSelected: boolean;
  isDisabled: boolean;
  isPressed: boolean;
  /** Root width resolved from className/style, when it is a number */
  resolvedRootWidth: number | undefined;
  /** Root border width resolved from className/style */
  rootBorderWidth: number;
  /** Measured root width, used only when the resolved width is not a number */
  measuredRootWidth: number | undefined;
}
