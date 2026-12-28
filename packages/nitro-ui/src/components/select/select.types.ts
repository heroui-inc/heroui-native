import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverOverlayProps,
  PopoverPortalProps,
  PopoverTriggerProps,
} from '../popover/popover.types';

export type SelectOption = { value: string; label: string } | undefined;
export type SelectionMode = 'single' | 'multiple';
export type SelectValueType<M extends SelectionMode> = M extends 'single' ? SelectOption : SelectOption[];
export type SelectPresentation = 'popover' | 'dialog';

export interface SelectRootProps<M extends SelectionMode = 'single'> extends ViewProps {
  children?: ReactNode;
  /** Selected option(s), controlled: an option, or an array in `multiple` mode. */
  value?: SelectValueType<M>;
  /** Initially selected option(s), uncontrolled. */
  defaultValue?: SelectValueType<M>;
  onValueChange?: (value: SelectValueType<M>) => void;
  /** @default 'single' */
  selectionMode?: M;
  /** Open state, controlled. */
  isOpen?: boolean;
  /** Initial open state, uncontrolled. */
  isDefaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  /** `popover` floats next to the trigger; `dialog` is centered. Must match `Select.Content`. @default 'popover' */
  presentation?: SelectPresentation;
  /** Replaces the root View with your element; a function also gets `{ isDisabled }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface SelectTriggerProps extends PopoverTriggerProps {
  /** `unstyled` drops the field look, e.g. with `render`. @default 'default' */
  variant?: 'default' | 'unstyled';
}

export interface SelectValueProps extends TextProps {
  /** Shown while nothing is selected. */
  placeholder?: string;
}

export type SelectTriggerIndicatorAnimation =
  | boolean
  | 'disabled'
  | { rotation?: { value?: [number, number]; springConfig?: { damping?: number; stiffness?: number; mass?: number } } };

export interface SelectTriggerIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the chevron (custom children don't rotate). */
  children?: ReactNode;
  iconProps?: { size?: number; color?: ColorValue };
  animation?: SelectTriggerIndicatorAnimation;
}

export type SelectPortalProps = PopoverPortalProps;
export type SelectOverlayProps = PopoverOverlayProps;
export type SelectCloseProps = PopoverCloseProps;

export type SelectContentPopoverProps = PopoverContentProps & { presentation?: 'popover' };

/** The centered panel. `Select.Portal` centers it (heroui-native's `classNames.wrapper` goes on the Portal). */
export interface SelectContentDialogProps extends ViewProps {
  presentation: 'dialog';
  children?: ReactNode;
  /** `false` or `'disabled'` shows and hides the panel without animating. */
  animation?: boolean | 'disabled';
  /** Replaces the panel View with your element; a function also gets `{ isOpen }`. */
  render?: RenderProp<RenderViewProps>;
}

export type SelectContentProps = SelectContentPopoverProps | SelectContentDialogProps;

export type SelectListLabelProps = TextProps;

export interface SelectItemRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
  value: string;
}

export interface SelectItemProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  value: string;
  label: string;
  /** Defaults to a label and an indicator. */
  children?: ReactNode | ((props: SelectItemRenderProps) => ReactNode);
  isDisabled?: boolean;
  /** Close the select when pressed. Defaults to `true` in `single` mode, `false` in `multiple`. */
  closeOnPress?: boolean;
  onPress?: () => void;
  /** Puts the option's press on your element; a function also gets `{ isSelected, isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

export type SelectItemLabelProps = Omit<TextProps, 'children'>;
export type SelectItemDescriptionProps = TextProps;

export interface SelectItemIndicatorProps extends ViewProps {
  children?: ReactNode;
  iconProps?: { size?: number; color?: ColorValue };
}

export interface SelectContextValue {
  value: SelectOption | SelectOption[];
  onValueChange: (value: SelectOption | SelectOption[]) => void;
  selectionMode: SelectionMode;
  isDisabled: boolean;
  presentation: SelectPresentation;
}

export interface SelectItemContextValue {
  value: string;
  label: string;
  isSelected: boolean;
  isDisabled: boolean;
}
