import type {
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
} from '../../helpers/internal/motion';
import type { ItemProps, RootProps } from '../../primitives/radio-group';

/**
 * Props for RadioGroup root component
 */
export interface RadioGroupProps extends Omit<RootProps, 'asChild'> {
  /** Radio group content */
  children?: React.ReactNode;
  /** Custom class name */
  className?: string;
  /**
   * Animation configuration for radio group
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Context values shared between RadioGroupItem compound components
 */
export interface RadioGroupItemContextValue {
  /** Whether the radio item is selected */
  isSelected: boolean;
  /** Whether the radio item is disabled */
  isDisabled?: boolean;
  /** Whether the radio item is invalid */
  isInvalid?: boolean;
  /** Variant style for the radio item */
  variant?: 'primary' | 'secondary';
  /** Callback to change the selection state (selects this item in the group) */
  onSelectedChange?: (isSelected: boolean) => void;
  /** Whether the item is pressed: the radio inside shows it as `data-pressed` */
  isPressed: boolean;
}

/**
 * Render function props for RadioGroupItem children
 */
export interface RadioGroupItemRenderProps {
  /** Whether the radio item is selected */
  isSelected: boolean;
  /** Whether the radio item is disabled */
  isDisabled: boolean;
  /** Whether the radio item is invalid */
  isInvalid: boolean;
  /** Whether the radio item is pressed */
  isPressed: boolean;
}

/**
 * Motion of the item row between states.
 * - `undefined`: the state classes you add animate on the base timing
 *   (200 ms, `ease-out`); the item has no motion of its own
 * - `false`: the item changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @example
 * <RadioGroup.Item className="data-[selected=true]:bg-accent-soft" animation={{ duration: 150 }} />
 */
export type RadioGroupItemAnimation = MotionAnimation;

/**
 * Props for the RadioGroupItem component
 */
export interface RadioGroupItemProps
  extends Omit<ItemProps, 'children' | 'style'> {
  /** Radio item content, or a render function */
  children?:
    | React.ReactNode
    | ((props: RadioGroupItemRenderProps) => React.ReactNode);
  /** Whether the radio item is invalid @default false */
  isInvalid?: boolean;
  /** Variant style for the radio item
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';
  /**
   * Classes for the item. Each state is a data attribute: `data-selected`,
   * `data-pressed`, `data-disabled`, `data-invalid`. Pressing the item also
   * presses the radio inside.
   *
   * @example
   * <RadioGroup.Item className="rounded-xl data-[selected=true]:bg-accent-soft" />
   */
  className?: string;
  /**
   * Raw override: wins over className and the item's own motion. Accepts a
   * function of the pressed state.
   */
  style?: MotionPressableStyle;
  /** How the item moves between states. See {@link RadioGroupItemAnimation}. */
  animation?: RadioGroupItemAnimation;
}
