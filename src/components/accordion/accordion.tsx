import { useMemo, type ComponentProps, type RefObject } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useThemeColor } from '../../helpers/external/hooks';
import {
  ChevronDownIcon,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { AnimationSettingsProvider } from '../../helpers/internal/contexts';
import { useSubscription } from '../../helpers/internal/hooks';
import * as AccordionPrimitive from '../../primitives/accordion';
import {
  getAccordionIndicatorTransitionStyle,
  useAccordionContentAnimation,
  useAccordionIndicatorSettings,
  useAccordionIndicatorSpringStyle,
  useAccordionRootAnimation,
  type AccordionIndicatorAnimationSettings,
} from './accordion.animation';
import { DEFAULT_ICON_SIZE, DISPLAY_NAME } from './accordion.constants';
import { useAccordionList, useIsLastItem } from './accordion.list';
import { accordionClassNames, accordionStyleSheet } from './accordion.styles';
import type {
  AccordionBackgroundProps,
  AccordionContentProps,
  AccordionIndicatorProps,
  AccordionItemProps,
  AccordionItemRenderProps,
  AccordionRootProps,
  AccordionRootRef,
  AccordionStyleConfig,
  AccordionSubscribeOptions,
  AccordionTriggerProps,
} from './accordion.types';

const AnimatedRootView = Animated.createAnimatedComponent(
  AccordionPrimitive.Root
);

const AnimatedItemView = Animated.createAnimatedComponent(
  AccordionPrimitive.ItemView
);

const AnimatedIndicator = Animated.createAnimatedComponent(
  AccordionPrimitive.Indicator
);

// ------------------------------------------------------------------------------

const useAccordion = AccordionPrimitive.useRootContext;
const useAccordionItem = AccordionPrimitive.useItemContext;

/**
 * The styled settings (variant, layout transition) of the item's Accordion,
 * read from the item context: no extra subscription or context per part.
 */
function useStyleConfig(): AccordionStyleConfig {
  return useAccordionItem().config.extra as AccordionStyleConfig;
}

// ------------------------------------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the surface
 * variant's root container. With no `children`, the active library theme
 * decides the default content: `glass` renders a `GlassView` blur layer;
 * other themes render nothing. Pass `children` to host arbitrary content
 * (gradients, images) with the container's positioning and clipping applied.
 */
const Background = ({ className, ref, ...props }: AccordionBackgroundProps) => {
  const backgroundClassName = accordionClassNames.background({ className });

  return (
    <ThemeBackground
      ref={ref}
      className={backgroundClassName}
      fallbackColor="surface"
      {...props}
    />
  );
};

// ------------------------------------------------------------------------------

function Root<T = unknown>({ ref, ...props }: AccordionRootProps<T>) {
  const {
    children,
    variant = 'default',
    hideSeparator = false,
    className,
    classNames,
    styles,
    style,
    animation,
    background,
    items,
    keyExtractor,
    renderItem,
    extraData,
    ...restProps
  } = props;

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const { container, separator } = accordionClassNames.root({ variant });

  const containerClassName = container({
    className: [className, classNames?.container],
  });

  const separatorClassName = separator({ className: classNames?.separator });

  const { layoutTransition, isAllAnimationsDisabled } =
    useAccordionRootAnimation({
      animation,
    });

  // Stored with the root settings in the Accordion store: items read it
  // through their single subscription.
  const separatorStyle = styles?.separator;
  const styleConfig = useMemo<AccordionStyleConfig>(
    () => ({
      variant,
      layoutTransition,
      hideSeparator,
      separatorClassName,
      separatorStyle,
    }),
    [
      variant,
      layoutTransition,
      hideSeparator,
      separatorClassName,
      separatorStyle,
    ]
  );

  // Shared with every HeroUI component rendered inside (e.g. a Button in
  // the content), so it stays a context.
  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  /**
   * Background layer rendered behind the surface variant's container.
   * - `undefined`: theme-aware default for the surface variant when the
   *   active theme registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground && variant === 'surface' ? (
      <Background />
    ) : null;

  const list = useAccordionList({
    children,
    items,
    keyExtractor,
    renderItem,
    extraData,
  });

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <AnimatedRootView
        ref={ref}
        className={containerClassName}
        style={[accordionStyleSheet.root, style, styles?.container]}
        layout={layoutTransition}
        extra={styleConfig}
        {...restProps}
      >
        {backgroundElement}
        {list}
      </AnimatedRootView>
    </AnimationSettingsProvider>
  );
}

// ------------------------------------------------------------------------------

const Item = ({ ref, ...props }: AccordionItemProps) => {
  const {
    children,
    value,
    layout: layoutProp,
    className,
    isDisabled: isDisabledProp,
    ...restProps
  } = props;

  const itemClassName = accordionClassNames.item({ className });

  const itemValue = value as string;

  // The item's ONE subscription (its expanded state + the root settings),
  // shared with every part through the item context. Other items opening
  // or closing do not re-render it.
  const state = AccordionPrimitive.useItemState(
    itemValue,
    isDisabledProp as boolean | undefined
  );
  const { isExpanded } = state;
  const {
    layoutTransition,
    hideSeparator,
    separatorClassName,
    separatorStyle,
  } = state.config.extra as AccordionStyleConfig;

  // The item draws the separator below itself, inside its own animated
  // view: it moves with the item's layout transition, with no animated view
  // of its own.
  const isLast = useIsLastItem();
  const hasSeparator = !hideSeparator && !isLast;

  const renderProps: AccordionItemRenderProps = useMemo(
    () => ({
      isExpanded,
      value: itemValue,
    }),
    [isExpanded, itemValue]
  );

  const content =
    typeof children === 'function' ? children(renderProps) : children;

  return (
    <AnimatedItemView
      ref={ref}
      layout={layoutProp || layoutTransition}
      state={state}
      className={itemClassName}
      // `value` and `isDisabled` went into `state`; the rest are view props.
      {...(restProps as Omit<
        ComponentProps<typeof AnimatedItemView>,
        'state' | 'ref'
      >)}
    >
      {content}
      {hasSeparator && (
        <View className={separatorClassName} style={separatorStyle} />
      )}
    </AnimatedItemView>
  );
};

// ------------------------------------------------------------------------------

const Trigger = ({ ref, ...props }: AccordionTriggerProps) => {
  const { children, className, ...restProps } = props;

  const { variant } = useStyleConfig();

  const triggerClassName = accordionClassNames.trigger({
    variant,
    className,
  });

  return (
    <AccordionPrimitive.Header>
      <AccordionPrimitive.Trigger
        ref={ref}
        className={triggerClassName}
        {...restProps}
      >
        {children}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
};

// ------------------------------------------------------------------------------

type IndicatorViewProps = Omit<
  AccordionIndicatorProps,
  'animation' | 'iconProps' | 'isAnimatedStyleActive'
> & {
  settings: AccordionIndicatorAnimationSettings;
  isExpanded: boolean;
  /** Apply the rotation style (false: custom children or opted out) */
  isRotating: boolean;
};

/** Default: the rotation is a CSS transition (no shared value or worklet). */
const TransitionIndicatorView = ({
  settings,
  isExpanded,
  isRotating,
  style,
  ref,
  ...restProps
}: IndicatorViewProps) => (
  <AnimatedIndicator
    ref={ref}
    style={
      isRotating
        ? [getAccordionIndicatorTransitionStyle(settings, isExpanded), style]
        : style
    }
    {...restProps}
  />
);

/** Opt-in for a custom `rotation.springConfig`: a shared-value spring. */
const SpringIndicatorView = ({
  settings,
  isExpanded,
  isRotating,
  style,
  ref,
  ...restProps
}: IndicatorViewProps) => {
  const rSpringStyle = useAccordionIndicatorSpringStyle(settings, isExpanded);
  return (
    <AnimatedIndicator
      ref={ref}
      style={isRotating ? [rSpringStyle, style] : style}
      {...restProps}
    />
  );
};

const Indicator = ({ ref, ...props }: AccordionIndicatorProps) => {
  const {
    children,
    className,
    iconProps,
    animation,
    isAnimatedStyleActive = true,
    style,
    ...restProps
  } = props;

  const { isExpanded } = useAccordionItem();

  const themeColorForeground = useThemeColor('foreground');

  const indicatorClassName = accordionClassNames.indicator({ className });

  const settings = useAccordionIndicatorSettings({ animation });

  // Separate components, so switching between the transition and the
  // spring remounts instead of changing the hooks of one component.
  const IndicatorView =
    settings.springConfig !== undefined
      ? SpringIndicatorView
      : TransitionIndicatorView;

  return (
    <IndicatorView
      ref={ref}
      className={indicatorClassName}
      style={style}
      settings={settings}
      isExpanded={isExpanded}
      // Custom children are not rotated, as before.
      isRotating={!children && isAnimatedStyleActive}
      {...restProps}
    >
      {children ?? (
        <ChevronDownIcon
          size={iconProps?.size ?? DEFAULT_ICON_SIZE}
          color={iconProps?.color ?? themeColorForeground}
        />
      )}
    </IndicatorView>
  );
};

// ------------------------------------------------------------------------------

const Content = ({ ref, ...props }: AccordionContentProps) => {
  const { children, className, animation, ...restProps } = props;

  const { variant } = useStyleConfig();

  const { isExpanded } = useAccordionItem();

  const contentClassName = accordionClassNames.content({ variant, className });

  const { entering: animatedEntering, exiting: animatedExiting } =
    useAccordionContentAnimation({
      animation,
    });

  if (!isExpanded) {
    return null;
  }

  return (
    <Animated.View entering={animatedEntering} exiting={animatedExiting}>
      <AccordionPrimitive.Content
        ref={ref}
        className={contentClassName}
        {...restProps}
      >
        {children}
      </AccordionPrimitive.Content>
    </Animated.View>
  );
};

// ------------------------------------------------------------------------------

/**
 * Listens to the expanded item(s) of an Accordion through its ref, without
 * re-rendering the calling component. Subscribes after mount and
 * unsubscribes on unmount; an inline `callback` does not resubscribe.
 *
 * @example
 * const ref = useRef<AccordionRootRef>(null);
 * useAccordionSubscription(ref, {
 *   callback: (value, previousValue) => analytics.track(value),
 * });
 * return <Accordion ref={ref}>…</Accordion>;
 */
function useAccordionSubscription(
  ref: RefObject<AccordionRootRef | null>,
  options: AccordionSubscribeOptions
): void {
  useSubscription(
    (callback: AccordionSubscribeOptions['callback']) =>
      ref.current?.subscribe({ callback, signal: options.signal }),
    options.callback,
    [ref, options.signal]
  );
}

// ------------------------------------------------------------------------------

Root.displayName = DISPLAY_NAME.ROOT;
Background.displayName = DISPLAY_NAME.BACKGROUND;
Item.displayName = DISPLAY_NAME.ITEM;
Trigger.displayName = DISPLAY_NAME.TRIGGER;
Indicator.displayName = DISPLAY_NAME.INDICATOR;
Content.displayName = DISPLAY_NAME.CONTENT;

/**
 * Compound Accordion component with sub-components
 *
 * @component Accordion - Main container that manages the accordion state and behavior.
 * Controls expansion/collapse of items, supports single or multiple selection modes,
 * and provides variant styling (default or surface).
 *
 * @component Accordion.Background - Absolute-fill background container behind
 * the surface variant's root container. With no children, the active library
 * theme decides the content (glass theme renders a blur layer with a
 * surface-matched fallback). Accepts children to host custom content such as
 * gradients with the container's positioning and clipping applied. Replaceable
 * via the `background` prop on Accordion.
 *
 * @component Accordion.Item - Container for individual accordion items.
 * Wraps the trigger and content, managing the expanded state for each item.
 * Supports render function children that receive expansion state.
 *
 * @component Accordion.Trigger - Interactive element that toggles item expansion.
 * Built on Header and Trigger primitives.
 *
 * @component Accordion.Indicator - Optional visual indicator showing expansion state.
 * Defaults to an animated chevron icon that rotates based on item state.
 * Supports custom animation configuration.
 *
 * @component Accordion.Content - Container for expandable content.
 * Animated with layout transitions for smooth expand/collapse effects.
 * Supports custom entering and exiting animations.
 *
 * State lives in one store per Accordion (expanded value + root settings,
 * including variant and layout transition). Each Item subscribes once and
 * passes its state to its parts, so a toggle re-renders only the items that
 * opened or closed.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/accordion
 */
const CompoundAccordion = Object.assign(Root, {
  /** @optional Theme-aware background container behind the surface variant */
  Background,
  /** @required Container for individual accordion items */
  Item,
  /** @required Interactive trigger element */
  Trigger,
  /** @optional Visual indicator showing expansion state (defaults to chevron) */
  Indicator,
  /** @required Container for expandable content with animations */
  Content,
});

export default CompoundAccordion;
export { useAccordion, useAccordionItem, useAccordionSubscription };
