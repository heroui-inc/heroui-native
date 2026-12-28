import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { SpringConfig } from '../../helpers/internal/hooks';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';

export type AccordionVariant = 'default' | 'surface';

/** `'disable-all'` also turns off the indicators' and contents' animations. */
export type AccordionRootAnimation = boolean | 'disabled' | 'disable-all';

interface AccordionRootBaseProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** @default 'default' */
  variant?: AccordionVariant;
  /** Hides the separators between items. @default false */
  hideSeparator?: boolean;
  /** Whether an expanded item collapses when its trigger is pressed again. @default true */
  isCollapsible?: boolean;
  /** Disables every item. @default false */
  isDisabled?: boolean;
  /** Separator classes */
  separatorClassName?: string;
  animation?: AccordionRootAnimation;
  /** Replaces the root View with your element; it gets the root's props. */
  render?: RenderProp<RenderViewProps>;
}

export interface AccordionSingleProps extends AccordionRootBaseProps {
  /** @default 'single' */
  selectionMode?: 'single';
  /** The expanded item (controlled) */
  value?: string;
  /** The item expanded at first (uncontrolled) */
  defaultValue?: string;
  onValueChange?: (value: string | undefined) => void;
}

export interface AccordionMultipleProps extends AccordionRootBaseProps {
  selectionMode: 'multiple';
  /** The expanded items (controlled) */
  value?: string[];
  /** The items expanded at first (uncontrolled) */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

export interface AccordionItemRenderProps {
  isExpanded: boolean;
  value: string;
}

export interface AccordionItemProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  value: string;
  isDisabled?: boolean;
  children?: ReactNode | ((props: AccordionItemRenderProps) => ReactNode);
  /** Replaces the item View with your element; a function also gets `{ isExpanded, value }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface AccordionTriggerProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Puts the toggle on your element (e.g. a Button); a function also gets `{ isExpanded, isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

/** `false`/`'disabled'` turns the chevron without animating. */
export type AccordionIndicatorAnimation =
  | boolean
  | 'disabled'
  | { rotation?: { value?: [number, number]; springConfig?: SpringConfig } };

export interface AccordionIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** The default chevron's size and color. */
  iconProps?: { size?: number; color?: ColorValue };
  animation?: AccordionIndicatorAnimation;
  /** Set false to drop the rotation and style the indicator yourself. @default true */
  isAnimatedStyleActive?: boolean;
}

/** `false`/`'disabled'` shows and hides the content without fading. */
export type AccordionContentAnimation = boolean | 'disabled' | { duration?: number };

export interface AccordionContentProps extends ViewProps {
  ref?: Ref<ViewRef>;
  animation?: AccordionContentAnimation;
  /** Replaces the content View with your element; it gets the content's props, the fade ref included. */
  render?: RenderProp<RenderViewProps>;
}

export interface AccordionContextValue {
  variant: AccordionVariant;
  isDisabled: boolean;
  isAllAnimationsDisabled: boolean;
  isExpanded: (value: string) => boolean;
  toggle: (value: string) => void;
}

export interface AccordionItemContextValue extends AccordionItemRenderProps {
  isDisabled: boolean;
}
