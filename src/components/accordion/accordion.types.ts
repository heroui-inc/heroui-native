import type { Ref } from 'react';
import type { ViewProps, ViewStyle } from 'react-native';
import type {
  AnimatedProps,
  EntryOrExitLayoutType,
  WithSpringConfig,
} from 'react-native-reanimated';
import type {
  Animation,
  AnimationRoot,
  AnimationValue,
  ElementSlots,
  LayoutTransition,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  AccordionSubscribeOptions as PrimitiveAccordionSubscribeOptions,
  AccordionValue as PrimitiveAccordionValue,
  ContentProps as PrimitiveContentProps,
  IndicatorProps as PrimitiveIndicatorProps,
  ItemProps as PrimitiveItemProps,
  RootProps as PrimitiveRootProps,
  RootRef as PrimitiveRootRef,
  TriggerProps as PrimitiveTriggerProps,
} from '../../primitives/accordion';
import type { RootSlots } from './accordion.styles';

/**
 * Expanded item(s) of an Accordion: a string (or none) in single mode, an
 * array in multiple mode
 */
export type AccordionValue = PrimitiveAccordionValue;

/**
 * Options of `subscribe` on the Accordion ref and of `useAccordionSubscription`
 */
export type AccordionSubscribeOptions = PrimitiveAccordionSubscribeOptions;

/**
 * Ref of the Accordion root: the native view plus `getValue()` and
 * `subscribe({ callback, signal? })`
 */
export type AccordionRootRef = PrimitiveRootRef;

/**
 * Variant types for the Accordion component
 */
export type AccordionVariant = 'default' | 'surface';

/**
 * Styled settings kept in the Accordion store next to the root settings
 * (the primitive's `extra`)
 */
export type AccordionStyleConfig = {
  variant: AccordionVariant;
  layoutTransition: LayoutTransition | undefined;
  hideSeparator: boolean;
  separatorClassName: string;
  separatorStyle: ViewStyle | undefined;
};

/**
 * Argument of `renderItem` on the Accordion
 */
export type AccordionRenderItemInfo<T> = {
  /** The item from `items` */
  item: T;
  /** Its index in `items` */
  index: number;
};

/**
 * Props for the Accordion.Background sub-component.
 * Generic absolute-fill container behind the surface variant's root
 * container. When no `children` are given, the active library theme decides
 * the default content (e.g. a frosted-glass blur layer when the theme is
 * `glass`).
 */
export type AccordionBackgroundProps = ViewProps & {
  ref?: Ref<ViewRef>;
  /** Additional CSS classes */
  className?: string;
};

/**
 * Icon props for the Accordion.Indicator component
 */
export interface AccordionIndicatorIconProps {
  /**
   * Size of the icon
   * @default 16
   */
  size?: number;
  /**
   * Color of the icon
   * @default foreground
   */
  color?: string;
}

/**
 * Animation configuration for accordion root component
 */
export type AccordionRootAnimation = AnimationRoot<{
  layout?: AnimationValue<{
    /**
     * Custom layout animation for accordion transitions
     * @default LinearTransition.springify().damping(140).stiffness(1600).mass(4)
     */
    value?: LayoutTransition;
  }>;
}>;

/**
 * Props for the Accordion root component
 */
export type AccordionRootProps<T = unknown> = Omit<
  AnimatedProps<PrimitiveRootProps>,
  'layout' | 'ref'
> & {
  /** The native view, plus `getValue()` and `subscribe()` */
  ref?: Ref<AccordionRootRef>;
  /**
   * Children elements to be rendered inside the accordion
   */
  children?: React.ReactNode;
  /**
   * Visual variant of the accordion
   * @default 'default'
   */
  variant?: AccordionVariant;
  /**
   * Whether to hide the separator between accordion items
   * @default false
   */
  hideSeparator?: boolean;
  /**
   * Data to render as items, instead of `children`. Each item is rendered
   * by `renderItem` (same compound structure: return an `Accordion.Item`).
   * Rows are memoized: when the parent re-renders, for example with a new
   * controlled `value`, only rows whose item changed render again.
   */
  items?: readonly T[];
  /**
   * Key of an item in `items`
   * @default item.key, then item.id, then the index
   */
  keyExtractor?: (item: T, index: number) => string;
  /**
   * Renders one item of `items`; return an `Accordion.Item`. Read through a
   * ref, so an inline function keeps rows memoized; when the output depends
   * on other state than the item, pass that state as `extraData`.
   */
  renderItem?: (info: AccordionRenderItemInfo<T>) => React.ReactElement | null;
  /**
   * Re-renders every row of `items` when it changes (state that
   * `renderItem` reads besides the item itself)
   */
  extraData?: unknown;
  /**
   * Additional CSS classes for the container
   */
  className?: string;
  /**
   * Additional CSS classes for the slots
   */
  classNames?: ElementSlots<RootSlots>;
  /**
   * Styles for different parts of the accordion root
   */
  styles?: Partial<Record<RootSlots, ViewStyle>>;
  /**
   * Animation configuration for accordion
   * - `false` or `"disabled"`: Disable only root animations
   * - `"disable-all"`: Disable all animations including children
   * - `true` or `undefined`: Use default animations
   * - `object`: Custom animation configuration
   */
  animation?: AccordionRootAnimation;
  /**
   * Background layer rendered behind the surface variant's root container.
   * - `undefined` (default): renders `Accordion.Background` for the surface
   *   variant when the active library theme registers default background
   *   content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Accordion.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
};

/**
 * Render function props for accordion item children
 */
export type AccordionItemRenderProps = {
  /**
   * Whether the accordion item is currently expanded
   */
  isExpanded: boolean;
  /**
   * Unique value identifier for this accordion item
   */
  value: string;
};

/**
 * Props for the Accordion.Item component
 */
export interface AccordionItemProps
  extends Omit<AnimatedProps<PrimitiveItemProps>, 'children' | 'ref'> {
  ref?: Ref<ViewRef>;
  /**
   * Children elements to be rendered inside the accordion item, or a render function
   */
  children?:
    | React.ReactNode
    | ((props: AccordionItemRenderProps) => React.ReactNode);
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Props for the Accordion.Trigger component
 */
export interface AccordionTriggerProps extends PrimitiveTriggerProps {
  /**
   * Children elements to be rendered inside the trigger
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Animation configuration for accordion indicator component
 */
export type AccordionIndicatorAnimation = Animation<{
  rotation?: AnimationValue<{
    /**
     * Rotation values [collapsed, expanded] in degrees
     * @default [0, -180]
     */
    value?: [number, number];
    /**
     * Animates the rotation with this spring instead of the default CSS
     * transition (300ms, ease-out). Merged with
     * `{ damping: 140, stiffness: 1000, mass: 4 }`. The transition is
     * cheaper: use a spring only when the motion needs one.
     */
    springConfig?: WithSpringConfig;
  }>;
}>;

/**
 * Props for the Accordion.Indicator component
 */
export interface AccordionIndicatorProps
  extends Omit<AnimatedProps<PrimitiveIndicatorProps>, 'ref'> {
  ref?: Ref<ViewRef>;
  /**
   * Custom indicator content, if not provided defaults to animated chevron
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   *
   * @note The following style properties are occupied by animations and cannot be set via className:
   * - `transform` (specifically `rotate`) - Animated for expand/collapse rotation transitions
   *
   * To customize this property, use the `animation` prop:
   * ```tsx
   * <Accordion.Indicator
   *   animation={{
   *     rotation: { value: [0, -180], springConfig: { damping: 140, stiffness: 1000, mass: 4 } }
   *   }}
   * />
   * ```
   *
   * To completely disable animated styles and use your own via className or style prop, set `isAnimatedStyleActive={false}`.
   */
  className?: string;
  /**
   * Icon configuration
   */
  iconProps?: AccordionIndicatorIconProps;
  /**
   * Animation configuration for indicator
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default animations
   * - `object`: Custom animation configuration
   */
  animation?: AccordionIndicatorAnimation;
  /**
   * Whether animated styles (react-native-reanimated) are active
   * When `false`, the animated style is removed and you can implement custom logic
   * This prop should only be used when you want to write custom styling logic instead of the default animated styles
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}

/**
 * Animation configuration for accordion content component
 */
export type AccordionContentAnimation = Animation<{
  entering?: AnimationValue<{
    /**
     * Custom entering animation for content
     */
    value?: EntryOrExitLayoutType;
  }>;
  exiting?: AnimationValue<{
    /**
     * Custom exiting animation for content
     */
    value?: EntryOrExitLayoutType;
  }>;
}>;

/**
 * Props for the Accordion.Content component
 */
export interface AccordionContentProps extends PrimitiveContentProps {
  /**
   * Children elements to be rendered inside the content
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Animation configuration for content
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default animations
   * - `object`: Custom animation configuration
   */
  animation?: AccordionContentAnimation;
}

/**
 * Value of `useAccordionItem`: the state of the enclosing item, as plain
 * values. The Accordion store stays internal.
 */
export type AccordionItemContextValue = {
  /** The item's value */
  value: string;
  /** Id linking the trigger and the content for accessibility */
  nativeID: string;
  /** Whether the item is expanded */
  isExpanded: boolean;
  /** Whether this item is disabled (its own `isDisabled` prop) */
  isDisabled: boolean | undefined;
  /** Visual variant of the enclosing Accordion */
  variant: AccordionVariant;
};

/**
 * Context values shared between Accordion components (extends primitive context)
 *
 * @deprecated No longer used: the Accordion keeps its settings in an
 * internal store, read through `useAccordionItem()`. Kept for type
 * compatibility; will be removed in the next major version.
 */
export interface AccordionContextValue {
  /**
   * Visual variant of the accordion
   */
  variant: AccordionVariant;
}
