import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type { RadioVariant } from '../radio/radio.types';

/** Root animation: `'disable-all'` turns off the animations of every radio inside. */
export type RadioGroupRootAnimation = 'disable-all' | undefined;

export interface RadioGroupProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** The selected item's value. */
  value: string | undefined;
  onValueChange: (value: string) => void;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** The radios' variant; by default `secondary` on a Surface and `primary` elsewhere. */
  variant?: RadioVariant;
  animation?: RadioGroupRootAnimation;
  /** Replaces the root View. */
  render?: RenderProp<RenderViewProps>;
}

export interface RadioGroupItemRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
}

export interface RadioGroupItemProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  /**
   * A string renders a Label and a Radio. Anything else replaces them; a function receives the
   * render props.
   */
  children?: ReactNode | ((props: RadioGroupItemRenderProps) => ReactNode);
  value: string;
  isDisabled?: boolean;
  isInvalid?: boolean;
  variant?: RadioVariant;
  /** Replaces the item's pressable View. */
  render?: RenderProp<PressableProps>;
}

export interface RadioGroupContextValue {
  value: string | undefined;
  onValueChange: (value: string) => void;
  isDisabled: boolean;
  isInvalid: boolean;
  variant: RadioVariant | undefined;
  isAllAnimationsDisabled: boolean;
}

/** What a Radio inside a RadioGroup.Item takes from it. */
export interface RadioGroupItemContextValue extends RadioGroupItemRenderProps {
  variant: RadioVariant;
  onSelectedChange: () => void;
}
