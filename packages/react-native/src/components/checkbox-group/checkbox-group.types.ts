import type {
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
} from '../../helpers/internal/motion';
import type { ItemProps, RootProps } from '../../primitives/checkbox-group';

/**
 * Props for CheckboxGroup root component
 */
export interface CheckboxGroupProps extends RootProps {
  /** Checkbox group content */
  children?: React.ReactNode;
  /** Custom class name */
  className?: string;
  /**
   * Animation configuration for checkbox group
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Context values shared between CheckboxGroupItem compound components
 */
export interface CheckboxGroupItemContextValue {
  /** Whether the option is selected */
  isSelected: boolean;
  /** Whether the option is disabled */
  isDisabled?: boolean;
  /** Whether the option is invalid */
  isInvalid?: boolean;
  /** Variant style for the option */
  variant?: 'primary' | 'secondary';
  /** Selects (`true`) or clears (`false`) this option in the group */
  onSelectedChange?: (isSelected: boolean) => void;
  /** Whether the item is pressed: the checkbox inside shows it as `data-pressed` */
  isPressed: boolean;
}

/**
 * Render function props for CheckboxGroupItem children
 */
export interface CheckboxGroupItemRenderProps {
  /** Whether the option is selected */
  isSelected: boolean;
  /** Whether the option is disabled */
  isDisabled: boolean;
  /** Whether the option is invalid */
  isInvalid: boolean;
  /** Whether the option is pressed */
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
 * <CheckboxGroup.Item className="data-[selected=true]:bg-accent-soft" animation={{ duration: 150 }} />
 */
export type CheckboxGroupItemAnimation = MotionAnimation;

/**
 * Props for the CheckboxGroupItem component
 */
export interface CheckboxGroupItemProps
  extends Omit<ItemProps, 'children' | 'style'> {
  /** Option content, or a render function */
  children?:
    | React.ReactNode
    | ((props: CheckboxGroupItemRenderProps) => React.ReactNode);
  /** Whether the option is invalid @default false */
  isInvalid?: boolean;
  /** Variant style for the option
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';
  /**
   * Classes for the item. Each state is a data attribute: `data-selected`,
   * `data-pressed`, `data-disabled`, `data-invalid`. Pressing the item also
   * presses the checkbox inside.
   *
   * @example
   * <CheckboxGroup.Item className="rounded-xl data-[selected=true]:bg-accent-soft" />
   */
  className?: string;
  /**
   * Raw override: wins over className and the item's own motion. Accepts a
   * function of the pressed state.
   */
  style?: MotionPressableStyle;
  /** How the item moves between states. See {@link CheckboxGroupItemAnimation}. */
  animation?: CheckboxGroupItemAnimation;
}
