import type { Ref } from 'react';
import type { ScrollViewProps, ViewProps } from 'react-native';
import type Animated from 'react-native-reanimated';
import type {
  AnimatedProps,
  WithSpringConfig,
  WithTimingConfig,
} from 'react-native-reanimated';
import type {
  Animation,
  AnimationRootDisableAll,
  AnimationValue,
  ScrollViewRef,
  ViewRef,
} from '../../helpers/internal/types';
import type * as TabsPrimitivesTypes from '../../primitives/tabs/tabs.types';

/**
 * Props for the Tabs root component
 */
export interface TabsProps extends TabsPrimitivesTypes.RootProps {
  /**
   * Additional CSS classes for the root element
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
  /**
   * Visual variant of the tabs
   * @default 'primary'
   */
  variant?: TabsVariant;
  /**
   * Animation configuration for tabs
   * - `"disable-all"`: Disable all animations including children (cascades down to all child components)
   * - `undefined`: Use default animations
   */
  animation?: AnimationRootDisableAll;
}

/**
 * Props for the TabsList component
 */
export interface TabsListProps extends TabsPrimitivesTypes.ListProps {
  /**
   * Additional CSS classes for the list element
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
  /**
   * Background layer rendered behind the list surface.
   * - `undefined` (default): renders `Tabs.ListBackground` for the primary
   *   variant when the active library theme registers default background
   *   content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Tabs.ListBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Tabs.ListBackground sub-component.
 * Generic absolute-fill container behind the primary variant's list surface.
 * When no `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type TabsListBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
  ref?: Ref<ViewRef>;
};

/**
 * Props for the TabsScrollView component
 */
export interface TabsScrollViewProps
  extends Omit<ScrollViewProps, 'maintainVisibleContentPosition'> {
  /**
   * Additional CSS classes for the scroll view
   */
  className?: string;
  /**
   * Additional CSS classes for the content container
   */
  contentContainerClassName?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
  /**
   * Scroll alignment variant for the selected item
   * @default 'center'
   */
  scrollAlign?: 'start' | 'center' | 'end' | 'none';
  /**
   * Space between the triggers, in points. The triggers are virtualized
   * list items, so a `gap` class on the content container does not apply.
   * @default 0
   */
  gap?: number;
  /**
   * The native scroll view, plus `scrollToTab()` to scroll to any tab
   * without selecting it
   */
  ref?: Ref<TabsScrollViewRef>;
}

/**
 * Options of `TabsScrollViewRef.scrollToTab`
 */
export type TabsScrollToTabOptions = {
  /**
   * Whether the scroll animates
   * @default true
   */
  animated?: boolean;
  /**
   * Where the tab ends up: `start`, `center` or `end` of the viewport, or
   * `nearest` to scroll only when the tab is cut off, and only as far as
   * needed to show it
   * @default the scroll view's `scrollAlign`, or 'center' when it is 'none'
   */
  align?: 'start' | 'center' | 'end' | 'nearest';
};

/**
 * Ref of `Tabs.ScrollView`: the native scroll view, plus `scrollToTab()`
 */
export type TabsScrollViewRef = ScrollViewRef & {
  /**
   * Scrolls to the tab with `value` without selecting it. Resolves when
   * the scroll ends, or right away when the tab is already in place or
   * unknown.
   */
  scrollToTab: (
    value: string,
    options?: TabsScrollToTabOptions
  ) => Promise<void>;
};

/**
 * Render function props for TabsTrigger children
 */
export interface TabsTriggerRenderProps {
  /** Whether this trigger is currently selected */
  isSelected: boolean;
  /** The value of the trigger */
  value: string;
  /** Whether the trigger is disabled */
  isDisabled: boolean;
}

/**
 * Props for the TabsTrigger component
 */
export interface TabsTriggerProps
  extends Omit<TabsPrimitivesTypes.TriggerProps, 'children'> {
  /**
   * The unique value identifying this tab
   */
  value: string;
  /**
   * Whether the trigger is disabled
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Additional CSS classes for the trigger element
   */
  className?: string;
  /**
   * Child elements to render inside the trigger, or a render function
   */
  children?:
    | React.ReactNode
    | ((props: TabsTriggerRenderProps) => React.ReactNode);
}

/**
 * Props for the TabsLabel component
 */
export interface TabsLabelProps extends TabsPrimitivesTypes.LabelProps {
  /**
   * Additional CSS classes for the label element
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
}

/**
 * Spring animation value for tabs indicator properties
 */
type TabsIndicatorSpringAnimationValue = AnimationValue<{
  /**
   * Animation type
   */
  type: 'spring';
  /**
   * Spring animation configuration
   * @default { stiffness: 1200, damping: 120 }
   */
  config?: WithSpringConfig;
}>;

/**
 * Timing animation value for tabs indicator properties
 */
type TabsIndicatorTimingAnimationValue = AnimationValue<{
  /**
   * Animation type
   */
  type: 'timing';
  /**
   * Timing animation configuration
   * @default { duration: 200 }
   */
  config?: WithTimingConfig;
}>;

/**
 * Animation value for tabs indicator properties (width, height, translateX)
 */
type TabsIndicatorPropertyAnimationValue =
  | TabsIndicatorSpringAnimationValue
  | TabsIndicatorTimingAnimationValue;

/**
 * Animation configuration for tabs indicator component
 */
export type TabsIndicatorAnimation = Animation<{
  /**
   * Width animation configuration
   */
  width?: TabsIndicatorPropertyAnimationValue;
  /**
   * Height animation configuration
   */
  height?: TabsIndicatorPropertyAnimationValue;
  /**
   * TranslateX animation configuration
   * Controls the horizontal position animation using GPU-accelerated transforms
   */
  translateX?: TabsIndicatorPropertyAnimationValue;
}>;

/**
 * Props for the TabsIndicator component
 */
export interface TabsIndicatorProps extends TabsPrimitivesTypes.IndicatorProps {
  /**
   * Additional CSS classes for the indicator element
   *
   * @note The following style properties are occupied by animations and cannot be set via className:
   * - `width` - Animated for indicator width transitions when switching tabs
   * - `height` - Animated for indicator height transitions when switching tabs
   * - `translateX` - Animated for indicator position transitions when switching tabs (uses translateX for GPU-accelerated performance)
   * - `opacity` - Animated for indicator visibility transitions (0 when no active tab, 1 when active tab is selected)
   *
   * To customize these properties, use the `animation` prop:
   * ```tsx
   * <Tabs.Indicator
   *   animation={{
   *     width: { type: 'spring', config: { stiffness: 1200, damping: 120 } },
   *     height: { type: 'spring', config: { stiffness: 1200, damping: 120 } },
   *     translateX: { type: 'timing', config: { duration: 200 } }
   *   }}
   * />
   * ```
   *
   * To completely disable animated styles and use your own via className or style prop, set `isAnimatedStyleActive={false}`.
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
  /**
   * Animation configuration for indicator
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default animations
   * - `object`: Custom animation configuration
   */
  animation?: TabsIndicatorAnimation;
  /**
   * Whether animated styles (react-native-reanimated) are active
   * When `false`, the animated style is removed and you can implement custom logic
   * This prop should only be used when you want to write custom styling logic instead of the default animated styles
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}

/**
 * Animation configuration for tabs separator component
 */
export type TabsSeparatorAnimation = Animation<{
  /**
   * Opacity animation configuration
   */
  opacity?: AnimationValue<{
    /**
     * Opacity values [hidden, visible]
     * @default [0, 1]
     */
    value?: [number, number];
    /**
     * Timing animation configuration
     * @default { duration: 200 }
     */
    timingConfig?: WithTimingConfig;
  }>;
}>;

/**
 * Props for the TabsSeparator component
 */
export interface TabsSeparatorProps
  extends Omit<AnimatedProps<ViewProps>, 'ref'> {
  ref?: Ref<Animated.View>;
  /**
   * Array of tab values between which the separator should be visible
   * The separator will be visible when the current tab value is between these values
   */
  betweenValues: string[];
  /**
   * If true, opacity is always 1 regardless of the current tab value
   * @default false
   */
  isAlwaysVisible?: boolean;
  /**
   * Animation configuration for separator
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default animations
   * - `object`: Custom animation configuration
   */
  animation?: TabsSeparatorAnimation;
  /**
   * Whether animated styles (react-native-reanimated) are active
   * When `false`, the animated style is removed and you can implement custom logic
   * This prop should only be used when you want to write custom styling logic instead of the default animated styles
   * @default true
   */
  isAnimatedStyleActive?: boolean;
  /**
   * Additional CSS classes for the separator element
   *
   * @note The following style properties are occupied by animations and cannot be set via className:
   * - `opacity` - Animated for separator visibility transitions (0 when not between values, 1 when between values)
   *
   * To customize these properties, use the `animation` prop:
   * ```tsx
   * <Tabs.Separator
   *   betweenValues={["tab1", "tab2"]}
   *   animation={{
   *     opacity: { value: [0, 1], timingConfig: { duration: 200 } }
   *   }}
   * />
   * ```
   *
   * To completely disable animated styles and use your own via className or style prop, set `isAnimatedStyleActive={false}`.
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
}

/**
 * Props for the TabsContent component
 */
export interface TabsContentProps extends TabsPrimitivesTypes.ContentProps {
  /**
   * The value of the tab this content belongs to
   */
  value: string;
  /**
   * Additional CSS classes for the content element
   */
  className?: string;
  /**
   * React children elements
   */
  children?: React.ReactNode;
}

/**
 * Measurements for a tab item
 */
export type ItemMeasurements = {
  width: number;
  height: number;
  x: number;
};

/**
 * Value of the deprecated `useTabsMeasurements` hook
 * @deprecated Tabs parts read their layout from the Tabs store
 */
export type MeasurementsContextValue = {
  measurements: Record<string, ItemMeasurements>;
  setMeasurements: (key: string, measurements: ItemMeasurements) => void;
  listWidth: number;
  setListWidth: (width: number) => void;
  variant: TabsVariant;
  isScrollView: boolean;
  setIsScrollView: (isScrollView: boolean) => void;
};

/**
 * Visual variant of the tabs
 */
export type TabsVariant = 'primary' | 'secondary';

/**
 * The selected tab: a tab value, or `undefined` when no tab is selected
 */
export type TabsValue = TabsPrimitivesTypes.TabsValue;

/**
 * Options of `subscribe` on the Tabs ref and of `useTabsSubscription`
 */
export type TabsSubscribeOptions = TabsPrimitivesTypes.TabsSubscribeOptions;

/**
 * Ref of the Tabs root: the native view, plus `getValue()` and
 * `subscribe()`
 */
export type TabsRootRef = TabsPrimitivesTypes.RootRef;

/**
 * Value of `useTabs`: the selected tab and a setter
 */
export type TabsContextValue = TabsPrimitivesTypes.RootContext;

/**
 * Value of `useTabsTrigger`: the state of the enclosing trigger, as plain
 * values. The Tabs store stays internal.
 */
export type TabsTriggerContextValue = {
  /** The tab's value */
  value: string;
  /** Id of the trigger, also used by its panel's `aria-labelledby` */
  nativeID: string;
  /** Whether this tab is selected */
  isSelected: boolean;
  /** Whether this trigger is disabled */
  isDisabled: boolean;
  /** Visual variant of the enclosing Tabs */
  variant: TabsVariant;
};
