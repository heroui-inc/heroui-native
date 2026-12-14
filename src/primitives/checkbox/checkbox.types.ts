import type {
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

/**
 * Props for the checkbox root component.
 *
 * @extends RenderablePressableProps Inherits pressable props except 'disabled'
 */
type RootProps = Omit<RenderablePressableProps, 'disabled'> & {
  /** Whether the checkbox is currently selected */
  isSelected?: boolean;
  /** Callback fired when the checkbox selection state changes */
  onSelectedChange?: (isSelected: boolean) => void;
  /** Whether the checkbox is disabled and cannot be interacted with */
  isDisabled?: boolean;
  /** Whether the checkbox is in an invalid state */
  isInvalid?: boolean;
};

/**
 * Props for the checkbox indicator component.
 *
 * @extends RenderableViewProps Inherits view props except 'disabled'
 */
type IndicatorProps = Omit<RenderableViewProps, 'disabled'>;

/** Reference type for the checkbox root component */
type RootRef = PressableRef;

/** Reference type for the checkbox indicator component */
type IndicatorRef = ViewRef;

export type { IndicatorProps, IndicatorRef, RootProps, RootRef };
