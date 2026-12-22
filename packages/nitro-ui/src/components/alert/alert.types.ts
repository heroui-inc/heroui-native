import type { ReactNode } from 'react';
import type { ColorValue } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderTextProps, RenderViewProps } from '../../primitives';

export type AlertStatus = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export interface AlertRootProps extends ViewProps {
  /** Status that drives the indicator icon and title color. Defaults to `default`. */
  status?: AlertStatus;
  /** Custom content rendered behind the alert (gradients, images). */
  background?: ReactNode;
  /** Replaces the root View with your element; it gets the root's props. */
  render?: RenderProp<RenderViewProps>;
}

export interface AlertIconProps {
  size?: number;
  color?: ColorValue;
}

export interface AlertIndicatorProps extends ViewProps {
  /** Size and color of the default status icon. Ignored when `children` is set. */
  iconProps?: AlertIconProps;
}

export interface AlertContentProps extends ViewProps {
  /** Replaces the content View with your element; it gets the content's props. */
  render?: RenderProp<RenderViewProps>;
}

export type AlertBackgroundProps = ViewProps;

export interface AlertTitleProps extends TextProps {
  /** Replaces the title Text with your element; it gets the title's props. */
  render?: RenderProp<RenderTextProps>;
}

export interface AlertDescriptionProps extends TextProps {
  /** Replaces the description Text with your element; it gets the description's props. */
  render?: RenderProp<RenderTextProps>;
}

export interface AlertContextValue {
  status: AlertStatus;
}
