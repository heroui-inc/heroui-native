import type { ReactNode } from 'react';
import type { ColorValue } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';

export type AlertStatus = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export interface AlertRootProps extends ViewProps {
  /** Status that drives the indicator icon and title color. Defaults to `default`. */
  status?: AlertStatus;
  /** Custom content rendered behind the alert (gradients, images). */
  background?: ReactNode;
}

export interface AlertIconProps {
  size?: number;
  color?: ColorValue;
}

export interface AlertIndicatorProps extends ViewProps {
  /** Size and color of the default status icon. Ignored when `children` is set. */
  iconProps?: AlertIconProps;
}

export type AlertContentProps = ViewProps;
export type AlertBackgroundProps = ViewProps;
export type AlertTitleProps = TextProps;
export type AlertDescriptionProps = TextProps;

export interface AlertContextValue {
  status: AlertStatus;
}
