import type { ReactNode } from 'react';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp } from '../../primitives';

export type ChipSize = 'sm' | 'md' | 'lg';
export type ChipVariant = 'primary' | 'secondary' | 'tertiary' | 'soft';
export type ChipColor = 'accent' | 'default' | 'success' | 'warning' | 'danger';

export interface ChipRootProps extends Omit<ViewProps, 'children' | 'gestureRecognizers'> {
  variant?: ChipVariant;
  size?: ChipSize;
  color?: ChipColor;
  onPress?: () => void;
  /** Strings are wrapped in `Chip.Label`. */
  children?: ReactNode;
  /** Puts the chip's press on your element (e.g. a Button); it gets the chip's props. */
  render?: RenderProp<PressableProps>;
}

/** @deprecated Use `ChipRootProps`, the heroui-native name. */
export type ChipProps = ChipRootProps;

export interface ChipContextValue {
  variant: ChipVariant;
  size: ChipSize;
  color: ChipColor;
}
