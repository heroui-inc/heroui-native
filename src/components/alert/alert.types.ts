import type { ViewProps } from 'react-native';
import type * as AlertPrimitiveTypes from '../../primitives/alert/alert.types';

/**
 * Props for the Alert.Background sub-component.
 * Generic absolute-fill container behind the alert surface. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type AlertBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Props for the icon rendered inside the alert indicator.
 */
export interface AlertIconProps {
  /**
   * Icon size in pixels
   *
   * @default 18
   */
  size?: number;
  /**
   * Icon color as a CSS color string; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-danger`)
   * @default the status color: 'accent-foreground' (default),
   * 'accent-accent-soft-foreground', 'accent-success-soft-foreground',
   * 'accent-warning-soft-foreground', 'accent-danger-soft-foreground'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Props for the Alert root component.
 * Renders a styled alert container with status-based visual treatment.
 */
export interface AlertRootProps extends AlertPrimitiveTypes.RootProps {
  /**
   * Children elements to render inside the alert
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Background layer rendered behind the alert surface.
   * - `undefined` (default): renders `Alert.Background` when the active
   *   library theme registers default background content (e.g. `glass`);
   *   otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Alert.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Alert.Indicator component.
 * Renders a status icon by default when no children are provided.
 */
export interface AlertIndicatorProps
  extends AlertPrimitiveTypes.IndicatorProps {
  /**
   * Custom children to render instead of the default status icon
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Props passed to the default status icon (size, color and
   * `colorClassName` overrides)
   */
  iconProps?: AlertIconProps;
}

/**
 * Props for the Alert.Content component.
 * Container for the title and description.
 */
export interface AlertContentProps extends AlertPrimitiveTypes.ContentProps {
  /**
   * Children elements (typically Alert.Title and Alert.Description)
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Props for the Alert.Title component.
 * Renders the alert heading with status-based text color.
 */
export interface AlertTitleProps
  extends Omit<AlertPrimitiveTypes.TitleProps, 'asChild'> {
  /**
   * Title text content
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Props for the Alert.Description component.
 * Renders the alert body text with muted styling.
 */
export interface AlertDescriptionProps
  extends Omit<AlertPrimitiveTypes.DescriptionProps, 'asChild'> {
  /**
   * Description text content
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
}
