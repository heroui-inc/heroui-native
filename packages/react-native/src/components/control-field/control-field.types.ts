import type { PressableProps, ViewProps } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';

/**
 * Render function props for control field children
 */
export type ControlFieldRenderProps = Pick<
  ControlFieldProps,
  'isSelected' | 'isDisabled' | 'isInvalid'
>;

/**
 * ControlField component props
 */
export interface ControlFieldProps extends Omit<PressableProps, 'children'> {
  /** Content to render inside the form control, or a render function */
  children?:
    | React.ReactNode
    | ((props: ControlFieldRenderProps) => React.ReactNode);

  /**
   * Classes for the root. Each state is a data attribute: `data-selected`,
   * `data-pressed`, `data-disabled`, `data-invalid`; the indicator carries
   * them too.
   *
   * @example
   * <ControlField className="data-[pressed=true]:opacity-80" />
   */
  className?: string;

  /** Whether the control is selected/checked @default undefined */
  isSelected?: boolean;

  /** Whether the form control is disabled @default false */
  isDisabled?: boolean;

  /** Whether the form control is invalid @default false */
  isInvalid?: boolean;

  /** Whether the form control is required @default false */
  isRequired?: boolean;

  /** Callback when selection state changes */
  onSelectedChange?: (isSelected: boolean) => void;

  /** Animation configuration. Use `"disable-all"` to disable all animations including children */
  animation?: MotionDisableAllAnimation;
}

/**
 * Props for the ControlFieldIndicator component
 */
export interface ControlFieldIndicatorProps extends ViewProps {
  /** Control component to render (Switch, Checkbox) */
  children?: React.ReactNode;

  /**
   * Classes for the indicator container. It carries the field's
   * `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`.
   */
  className?: string;

  /** Variant of the control to render when no children provided @default 'switch' */
  variant?: 'checkbox' | 'radio' | 'switch';
}

/**
 * Context value for form control components
 */
export interface ControlFieldContextValue
  extends Pick<
    ControlFieldProps,
    'isSelected' | 'onSelectedChange' | 'isDisabled' | 'isInvalid'
  > {
  /** Whether the field is being pressed. Indicators show it as their own pressed state */
  isPressed: boolean;
}
