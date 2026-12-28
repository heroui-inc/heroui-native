import type {
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

/**
 * Props for the activity indicator root component.
 *
 * @extends RenderableViewProps Inherits view props
 */
export interface RootProps extends RenderableViewProps {
  /** Whether the activity indicator is loading */
  isLoading?: boolean;
}

/** Reference type for the activity indicator root component */
export type RootRef = ViewRef;

/**
 * Props for the activity indicator indicator component.
 *
 * @extends RenderableViewProps Inherits view props
 */
export interface IndicatorProps extends RenderableViewProps {}

/** Reference type for the activity indicator indicator component */
export type IndicatorRef = ViewRef;
