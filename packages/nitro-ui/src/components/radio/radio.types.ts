import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp } from '../../primitives';

export type RadioVariant = 'primary' | 'secondary';

export interface RadioRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
}

/** Root animation: `'disable-all'` turns off the thumb's animation. */
export type RadioRootAnimation = 'disable-all' | undefined;

export type RadioIndicatorThumbAnimation =
  | boolean
  | 'disabled'
  | {
      /** Scale [unselected, selected]. @default [1.5, 1] over 300 ms */
      scale?: { value?: [number, number]; timingConfig?: { duration?: number } };
    };

export interface RadioProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  /** Replaces the default indicator. A function receives the render props. */
  children?: ReactNode | ((props: RadioRenderProps) => ReactNode);
  /** Inside a RadioGroup.Item it comes from the item. */
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  /** Defaults to the group's, then `secondary` on a Surface and `primary` elsewhere. */
  variant?: RadioVariant;
  animation?: RadioRootAnimation;
  /** Replaces the radio's element; a function also gets `{ isSelected, isDisabled, isInvalid }`. */
  render?: RenderProp<PressableProps>;
}

export interface RadioIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** A layer behind the indicator content; `null` removes it. */
  background?: ReactNode;
}

export interface RadioIndicatorThumbProps extends ViewProps {
  ref?: Ref<ViewRef>;
  animation?: RadioIndicatorThumbAnimation;
  /** When false, the thumb isn't animated, so you can style it yourself. */
  isAnimatedStyleActive?: boolean;
}

export interface RadioIndicatorBackgroundProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

export interface RadioContextValue extends RadioRenderProps {
  variant: RadioVariant;
  isAllAnimationsDisabled: boolean;
}
