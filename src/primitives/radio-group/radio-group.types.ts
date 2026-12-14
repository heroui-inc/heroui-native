import {
  type ForceMountable,
  type PressableRef,
  type RenderablePressableProps,
  type RenderableViewProps,
  type ViewRef,
} from '../../helpers/internal/types';

/**
 * Props for the radio group root component.
 *
 * @extends RenderableViewProps Inherits view props except 'disabled'
 */
type RootProps = Omit<RenderableViewProps, 'disabled'> & {
  /** The currently selected value of the radio group */
  value: string | undefined;
  /** Callback fired when the selected value changes */
  onValueChange: (val: string) => void;
  /** Whether the entire radio group is disabled */
  isDisabled?: boolean;
  /** Whether the radio group is invalid @default false */
  isInvalid?: boolean;
  /** Variant style for the radio group */
  variant?: 'primary' | 'secondary';
};

/**
 * Props for the radio group item component.
 *
 * @extends RenderablePressableProps Inherits pressable props except 'disabled'
 */
type ItemProps = Omit<RenderablePressableProps, 'disabled'> & {
  /** Whether this specific radio item is disabled */
  'isDisabled'?: boolean;
  /** The value associated with this radio item */
  'value': string;
  /** ID of the element that labels this radio item */
  'aria-labelledby'?: string;
};

/**
 * Props for the radio group indicator component.
 *
 * @extends RenderableViewProps Inherits view props
 * @extends ForceMountable Supports forced mounting behavior
 */
type IndicatorProps = RenderableViewProps & ForceMountable;

/** Reference type for the radio group root component */
type RootRef = ViewRef;

/** Reference type for the radio group item component */
type ItemRef = PressableRef;

/** Reference type for the radio group indicator component */
type IndicatorRef = ViewRef;

export type {
  IndicatorProps,
  IndicatorRef,
  ItemProps,
  ItemRef,
  RootProps,
  RootRef,
};
