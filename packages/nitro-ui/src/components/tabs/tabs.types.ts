import type { ReactNode, Ref } from 'react';
import type { ScrollViewProps, ViewRef } from 'nitro-ui-renderer';
import type { SpringConfig } from '../../helpers/internal/hooks';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderTextProps, RenderViewProps } from '../../primitives';

export type TabsVariant = 'primary' | 'secondary';

/** `'disable-all'` also turns off the indicator's and separators' animations. */
export type TabsRootAnimation = boolean | 'disabled' | 'disable-all';

export interface TabsProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** The selected tab */
  value: string;
  onValueChange: (value: string) => void;
  /** @default 'primary' */
  variant?: TabsVariant;
  animation?: TabsRootAnimation;
  /** Replaces the root View. */
  render?: RenderProp<RenderViewProps>;
}

export type TabsListProps = ViewProps & {
  ref?: Ref<ViewRef>;
  /** Replaces the list View. */
  render?: RenderProp<RenderViewProps>;
};

export type TabsScrollViewProps = ScrollViewProps & {
  className?: string;
  /** Classes for the row that holds the triggers (heroui-native's `contentContainerClassName`). */
  contentContainerClassName?: string;
};

export interface TabsTriggerRenderProps {
  isSelected: boolean;
  value: string;
  isDisabled: boolean;
}

export interface TabsTriggerProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  value: string;
  /** @default false */
  isDisabled?: boolean;
  children?: ReactNode | ((props: TabsTriggerRenderProps) => ReactNode);
  /** Replaces the trigger's pressable View. */
  render?: RenderProp<PressableProps>;
}

export interface TabsLabelProps extends TextProps {
  /** Replaces the label Text. */
  render?: RenderProp<RenderTextProps>;
}

/** `false`/`'disabled'` moves the indicator without animating. */
export type TabsIndicatorAnimation = boolean | 'disabled' | { springConfig?: SpringConfig };

export interface TabsIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  animation?: TabsIndicatorAnimation;
}

/** `false`/`'disabled'` shows and hides the separator without fading. */
export type TabsSeparatorAnimation = boolean | 'disabled' | { opacity?: { value?: [number, number]; duration?: number } };

export interface TabsSeparatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** The two tabs this separator sits between: it hides while either is selected. */
  betweenValues: string[];
  /** @default false */
  isAlwaysVisible?: boolean;
  animation?: TabsSeparatorAnimation;
}

export interface TabsContentProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Shown while this tab is selected */
  value: string;
}

export interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
  variant: TabsVariant;
  isAllAnimationsDisabled: boolean;
  /** The triggers' native views by value, for the indicator to measure. */
  triggers: Map<string, ViewRef>;
}
