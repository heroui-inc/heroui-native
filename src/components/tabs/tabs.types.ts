import type { ScrollViewProps, ViewProps } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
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
  variant?: 'primary' | 'secondary';
  /**
   * Animation configuration for tabs
   * - `"disable-all"`: Disable all animations including children (cascades down to all child components)
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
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
};

/**
 * Props for the TabsScrollView component
 */
export interface TabsScrollViewProps extends ScrollViewProps {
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
}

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
  /** Whether the trigger is pressed */
  isPressed: boolean;
}

/**
 * Motion of a trigger, or of its label, between states.
 * - `undefined`: default motion: the label's selected color, and any state
 *   class you add, animate on the base timing (200 ms, `ease-out`)
 * - `false`: the part changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @example
 * <Tabs.Label animation={{ color: { duration: 120 } }} />
 */
export type TabsTriggerAnimation = MotionAnimation;

export interface TabsTriggerProps
  extends Omit<TabsPrimitivesTypes.TriggerProps, 'children' | 'style'> {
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
   * Classes for the trigger. Each state is a data attribute:
   * `data-selected`, `data-pressed`, `data-disabled`; the label carries
   * them too.
   *
   * @example
   * <Tabs.Trigger className="rounded-full data-[selected=true]:bg-accent-soft" />
   */
  className?: string;
  /**
   * Raw override: wins over className and the trigger's own motion. Accepts
   * a function of the pressed state.
   */
  style?: MotionPressableStyle;
  /** How the trigger moves between states. See {@link TabsTriggerAnimation}. */
  animation?: TabsTriggerAnimation;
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
export interface TabsLabelProps
  extends Omit<TabsPrimitivesTypes.LabelProps, 'style'> {
  /**
   * Classes for the label. It carries its trigger's states
   * (`data-selected`, `data-pressed`, `data-disabled`); the selected color is
   * a `data-selected` rule.
   *
   * @example
   * <Tabs.Label className="data-[selected=true]:text-accent" />
   */
  className?: string;
  /**
   * Style of the label. Accepts your own Reanimated CSS animations and
   * `useAnimatedStyle` results.
   */
  style?: MotionStyle;
  /** How the label moves between states. See {@link TabsTriggerAnimation}. */
  animation?: TabsTriggerAnimation;
  /**
   * React children elements
   */
  children?: React.ReactNode;
}

/**
 * What the indicator animates with tuned timing: its size (`width`,
 * `height`) and its move to the selected tab (`transform`). Every other
 * visual property animates on the base timing.
 */
export type TabsIndicatorChannel = 'width' | 'height' | 'transform';

/**
 * Motion of the indicator: its move and resize to the selected tab. Its
 * first placement, and any while the selected tab is not measured yet, is
 * instant.
 * - `undefined`: default motion: a 180 ms spring without overshoot
 * - `false`: the indicator jumps to the selected tab
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the move, the resize and every other animated property,
 *   plus per-property timings
 *
 * @default { width, height, transform: { duration: 180, bounce: -0.42 } }
 *
 * @example
 * <Tabs.Indicator animation={{ duration: 300, bounce: 0.2 }} />
 * <Tabs.Indicator animation={{ width: false, height: false }} />
 */
export type TabsIndicatorAnimation = MotionAnimation<{
  /** Tabs.Indicator: resizing to the selected tab (horizontal list) */
  width?: Motion | boolean;
  /** Tabs.Indicator: resizing to the selected tab (vertical list) */
  height?: Motion | boolean;
  /** Tabs.Indicator: the slide to the selected tab */
  transform?: Motion | false;
}>;

/**
 * Props for the TabsIndicator component
 */
export interface TabsIndicatorProps
  extends Omit<TabsPrimitivesTypes.IndicatorProps, 'style'> {
  /**
   * Classes for the indicator. Its size and offset come from the selected
   * tab's measurement, so they win over size classes; color, radius and the
   * rest are yours.
   */
  className?: string;
  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;
  /**
   * React children elements
   */
  children?: React.ReactNode;
  /** How the indicator moves, see {@link TabsIndicatorAnimation} */
  animation?: TabsIndicatorAnimation;
}

/**
 * What the separator animates with tuned timing: its fade (`opacity`).
 */
export type TabsSeparatorChannel = 'opacity';

/**
 * Motion of the separator: its fade as the selection moves next to it
 * (`data-visible`).
 * - `undefined`: default motion: 200 ms
 * - `false`: it shows and hides at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { opacity: { duration: 200 } }
 */
export type TabsSeparatorAnimation = MotionAnimation<{
  /** Tabs.Separator: hiding next to the selected tab */
  opacity?: Motion | false;
}>;

/**
 * Props for the TabsSeparator component
 */
export interface TabsSeparatorProps
  extends Omit<ViewProps, 'style'>,
    Pick<AnimatedProps<ViewProps>, 'entering' | 'exiting' | 'layout'> {
  /**
   * Array of tab values between which the separator should be visible
   * The separator will be visible when the current tab value is between these values
   */
  betweenValues: string[];
  /**
   * If true, the separator is always visible regardless of the current tab
   * value
   * @default false
   */
  isAlwaysVisible?: boolean;
  /** How the separator fades, see {@link TabsSeparatorAnimation} */
  animation?: TabsSeparatorAnimation;
  /**
   * Classes for the separator. It carries `data-visible`; the hidden look is
   * `opacity: 0`, so a `data-[visible=false]:*` class restyles it.
   */
  className?: string;
  /** Raw override: wins over className and the separator's own motion */
  style?: MotionStyle;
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
   * Classes for the content. It carries `data-selected`, so content kept
   * mounted with `forceMount` can be styled while its tab is not selected.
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
 * Context value for tab measurements
 */
export type MeasurementsContextValue = {
  measurements: Record<string, ItemMeasurements>;
  setMeasurements: (key: string, measurements: ItemMeasurements) => void;
  listWidth: number;
  setListWidth: (width: number) => void;
  variant: 'primary' | 'secondary';
  isScrollView: boolean;
  setIsScrollView: (isScrollView: boolean) => void;
};
