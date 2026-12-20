import { useCSSVariable } from 'uniwind';
import type { AlertStatus } from './alert.types';

const STATUS_COLOR_VARIABLES: Record<AlertStatus, string> = {
  default: '--color-foreground',
  accent: '--color-accent-soft-foreground',
  success: '--color-success-soft-foreground',
  warning: '--color-warning-soft-foreground',
  danger: '--color-danger-soft-foreground',
};

/** The status icon color, like heroui-native's useStatusColor. */
export function useStatusColor(status: AlertStatus): string | undefined {
  const color = useCSSVariable(STATUS_COLOR_VARIABLES[status]);
  return typeof color === 'string' ? color : undefined;
}
