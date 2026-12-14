import type { Ref } from 'react';
import type { ViewProps, ViewStyle } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionAnimation,
  MotionPresence,
  MotionStyle,
  WithDisableAll,
} from '../../helpers/internal/motion';
import type {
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
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-muted`). The icon carries the indicator's states, so a state
   * class works too: `data-[expanded=true]:accent-accent`.
   * @default 'accent-foreground'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Motion of the accordion: the layout transition that moves the items below
 * an item that opens or closes.
 * - `undefined`: default motion
 * - `false`: items move at once; the indicators and content still animate
 * - `'disable-all'`: no motion for the accordion and every part inside
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the default layout transition, or `layout` for your own
 *   (`LinearTransition.springify()`), which keeps its own timing
 *
 * @default { duration: 315, bounce: 0.125 }
 *
 * @example
 * <Accordion animation={{ duration: 400, bounce: 0.2 }} />
 */
export type AccordionRootAnimation = WithDisableAll<
  false | (Motion & Pick<MotionPresence, 'layout'>)
>;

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
  /** How the accordion moves its items. See {@link AccordionRootAnimation}. */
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
   * Classes for the item. Each state is a data attribute:
   * `data-expanded`, `data-disabled` (the item's or the root's).
   *
   * @example
   * <Accordion.Item className="data-[expanded=true]:bg-surface-secondary" />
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
   * Classes for the trigger. Each state is a data attribute:
   * `data-expanded`, `data-disabled` (the trigger's, the item's or the
   * root's), `data-pressed`.
   *
   * @example
   * <Accordion.Trigger className="data-[pressed=true]:bg-default" />
   */
  className?: string;
}

/**
 * What the indicator animates with tuned timing: the default chevron's
 * rotation. Every other visual property animates on the base timing.
 */
export type AccordionIndicatorChannel = 'transform';

/**
 * Motion of the indicator.
 * - `undefined`: default motion
 * - `false`: the indicator changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { transform: { duration: 300, easing: 'ease-out' } }
 *
 * @example
 * <Accordion.Indicator animation={{ duration: 360, bounce: 0.4 }} />
 */
export type AccordionIndicatorAnimation = MotionAnimation<{
  /** Accordion.Indicator: the chevron turn */
  transform?: Motion | false;
}>;

/**
 * Props for the Accordion.Indicator component
 */
export interface AccordionIndicatorProps
  extends Omit<PrimitiveIndicatorProps, 'ref' | 'style'> {
  ref?: Ref<ViewRef>;
  /**
   * Custom indicator content. Without it, a chevron that turns over when
   * the item expands. Custom content does not rotate unless you add a
   * class for it, e.g. `data-[expanded=true]:rotate-45`.
   */
  children?: React.ReactNode;
  /**
   * Classes for the indicator. Each state is a data attribute:
   * `data-expanded`, `data-disabled` (the item's or the root's); the
   * default icon carries them too. Changes between states animate.
   *
   * @example
   * <Accordion.Indicator className="data-[expanded=true]:rotate-90" />
   */
  className?: string;
  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;
  /**
   * Icon configuration
   */
  iconProps?: AccordionIndicatorIconProps;
  /** How the indicator moves between states. See {@link AccordionIndicatorAnimation}. */
  animation?: AccordionIndicatorAnimation;
}

/**
 * Motion of the content as it appears and disappears.
 * - `undefined`: default motion: a 200 ms fade in and out
 * - `false`: the content appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the default fades, or your own `entering` / `exiting`
 *   presets (`FadeInDown`, `ZoomIn`…), which keep their own timing
 *
 * @example
 * <Accordion.Content animation={{ duration: 300 }} />
 * <Accordion.Content animation={{ entering: FadeInDown.duration(250) }} />
 */
export type AccordionContentAnimation =
  | false
  | (Motion & Pick<MotionPresence, 'entering' | 'exiting'>);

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
  /** How the content appears and disappears. See {@link AccordionContentAnimation}. */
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
