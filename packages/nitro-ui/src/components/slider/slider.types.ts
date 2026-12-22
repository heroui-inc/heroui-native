import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { SpringConfig } from '../../helpers/internal/hooks';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderViewProps } from '../../primitives';

export type SliderValue = number | number[];
export type SliderOrientation = 'horizontal' | 'vertical';

/** `'disable-all'` also turns off the thumbs' animations. */
export type SliderRootAnimation = boolean | 'disabled' | 'disable-all';

export interface SliderState {
  values: number[];
  getThumbValueLabel: (index: number) => string;
}

export interface SliderRenderProps {
  state: SliderState;
  orientation: SliderOrientation;
  isDisabled: boolean;
}

export interface SliderProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** The value (controlled): a number, or an array for a range with one thumb per entry. */
  value?: SliderValue;
  /** The value at first (uncontrolled). */
  defaultValue?: SliderValue;
  /** Called on every change while dragging. */
  onChange?: (value: SliderValue) => void;
  /** Called once a drag ends. */
  onChangeEnd?: (value: SliderValue) => void;
  /** @default 0 */
  minValue?: number;
  /** @default 100 */
  maxValue?: number;
  /** @default 1 */
  step?: number;
  /** Formats the value labels (Slider.Output). */
  formatOptions?: Intl.NumberFormatOptions;
  /** @default 'horizontal' */
  orientation?: SliderOrientation;
  /** @default false */
  isDisabled?: boolean;
  animation?: SliderRootAnimation;
  /** Replaces the root View. */
  render?: RenderProp<RenderViewProps>;
}

export interface SliderOutputProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode | ((props: SliderRenderProps) => ReactNode);
  /** Props for the default label text */
  textProps?: Omit<TextProps, 'children'>;
  classNames?: { container?: string; text?: string };
}

export interface SliderTrackProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode | ((props: SliderRenderProps) => ReactNode);
}

export interface SliderFillProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

/** `false`/`'disabled'` scales the knob without animating. */
export type SliderThumbAnimation =
  | boolean
  | 'disabled'
  | { scale?: { value?: [number, number]; springConfig?: SpringConfig } };

export interface SliderThumbProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Which value this thumb drags (range sliders). @default 0 */
  index?: number;
  isDisabled?: boolean;
  animation?: SliderThumbAnimation;
  classNames?: { thumbContainer?: string; thumbKnob?: string };
}

export interface SliderContextValue {
  values: number[];
  minValue: number;
  maxValue: number;
  step: number;
  orientation: SliderOrientation;
  isDisabled: boolean;
  isAllAnimationsDisabled: boolean;
  getThumbPercent: (index: number) => number;
  getThumbValueLabel: (index: number) => string;
  updateValue: (index: number, value: number) => void;
  draggingIndex: number | null;
  setThumbDragging: (index: number, isDragging: boolean) => void;
  trackSize: number;
  setTrackSize: (size: number) => void;
  thumbSize: number;
  setThumbSize: (size: number) => void;
}
