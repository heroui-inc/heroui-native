import {
  createContext,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  I18nManager,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import {
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  useIsRTL,
  useMergedRefs,
  useResolvedStyleProperty,
} from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  useMotionRootDisabled,
  useMotionTransition,
  type MotionLayer,
} from '../../helpers/internal/motion';
import { useTracked } from '../../helpers/internal/store-react';
import { useSubscription } from '../../helpers/internal/store-v2';
import type {
  PressableRef,
  ScrollViewRef,
  ViewRef,
} from '../../helpers/internal/types';
import LegendListPackage, {
  type LegendListRefLike,
} from '../../optional/legend-list';
import * as TabsPrimitives from '../../primitives/tabs';
import {
  DISPLAY_NAME,
  INDICATOR_MOTION,
  SEPARATOR_MOTION,
} from './tabs.constants';
import {
  connectLegendListGeometry,
  createTabsLayoutStore,
  scrollListToTab,
  scrollToKeyAligned,
  useSelectedMeasurement,
  useTabsMeasurements,
  useTabsStyleConfig,
  useTabsTrigger,
  type TabsLayoutStore,
  type TabsStyleConfig,
} from './tabs.context';
import { tabsClassNames, tabsStyleSheet } from './tabs.styles';
import type {
  TabsContentProps,
  TabsIndicatorProps,
  TabsLabelProps,
  TabsListBackgroundProps,
  TabsListProps,
  TabsProps,
  TabsRootRef,
  TabsScrollToTabOptions,
  TabsScrollViewProps,
  TabsScrollViewRef,
  TabsSeparatorProps,
  TabsSubscribeOptions,
  TabsTriggerProps,
  TabsTriggerRenderProps,
} from './tabs.types';
import {
  getIndicatorTranslateX,
  getIsIndicatorAnchorMirrored,
  getScrollItems,
  isIndicatorWaitingForListWidth,
  type ScrollItem,
  type TabsScrollAlign,
} from './tabs.utils';

/**
 * The indicator owns its measured size and offset (`motionLayer.resolve`),
 * so a new selection runs as a CSS transition on them; its other looks are
 * classes.
 */
const MotionIndicator = createMotionComponent(TabsPrimitives.Indicator);

/**
 * The separator resolves `className` before Reanimated sees the style, so
 * its `data-visible` looks run as a CSS transition.
 */
const MotionSeparator = createMotionComponent(View);

const useTabs = TabsPrimitives.useRootContext;

// --------------------------------------------------

const TabsRoot = ({ ref, ...props }: TabsProps) => {
  const {
    children,
    className,
    variant = 'primary',
    animation,
    ...restProps
  } = props;

  // Trigger measurements, list width and scroll mode live in signals:
  // a trigger's layout wakes only the parts that read it, never the root.
  const layout = useState(createTabsLayoutStore)[0];

  // Stored with the root settings in the Tabs store: triggers read it
  // through their single subscription.
  const styleConfig = useMemo<TabsStyleConfig>(
    () => ({ variant, layout }),
    [variant, layout]
  );

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  // Shared with every HeroUI component rendered inside (e.g. a Button in
  // a panel), so it stays a context.
  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  const rootClassName = tabsClassNames.root({ className });

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <TabsPrimitives.Root
        ref={ref}
        className={rootClassName}
        extra={styleConfig}
        {...restProps}
      >
        {children}
      </TabsPrimitives.Root>
    </AnimationSettingsProvider>
  );
};

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the primary
 * variant's list surface. With no `children`, the active library theme
 * decides the default content: `glass` renders a `GlassView` blur layer;
 * other themes render nothing. Pass `children` to host arbitrary content
 * (gradients, images) with the container's positioning and clipping applied.
 */
const TabsListBackground = ({
  className,
  ref,
  ...props
}: TabsListBackgroundProps) => {
  const listBackgroundClassName = tabsClassNames.listBackground({
    className,
  });

  return (
    <ThemeBackground
      ref={ref}
      className={listBackgroundClassName}
      fallbackColor="default"
      {...props}
    />
  );
};

// --------------------------------------------------

const TabsList = ({ ref, ...props }: TabsListProps) => {
  const { children, className, style, onLayout, background, ...restProps } =
    props;

  const { variant, layout } = useTabsStyleConfig();
  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  // The list is the reference triggers of a fixed list measure against.
  const listRef = useMergedRefs<ViewRef>(ref, layout.listNode);

  // First placement, before paint: the triggers (children) have registered
  // their host views by the time the list's layout effect runs, and layout
  // is already computed on the New Architecture, so one synchronous pass
  // places the indicator on the first frame. No `onLayout` round trip.
  useLayoutEffect(() => {
    if (layout.isScrollView.get()) return;
    layout.listNode.current?.measure((_x, _y, width) => {
      layout.listWidth.set(width);
    });
    layout.measureTriggers();
  }, [layout]);

  // Native-only resizes (rotation, split view) change the list's width
  // without a React commit; each trigger re-measures itself from its own
  // layout event.
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      if (!layout.isScrollView.get()) {
        layout.listWidth.set(event.nativeEvent.layout.width);
      }
    },
    [onLayout, layout]
  );

  const listClassName = tabsClassNames.list({ variant, className });

  /**
   * Background layer rendered behind the list surface.
   * - `undefined`: theme-aware default for the primary variant when the
   *   active theme registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground && variant === 'primary' ? (
      <TabsListBackground />
    ) : null;

  return (
    <TabsPrimitives.List
      ref={listRef}
      className={listClassName}
      style={[tabsStyleSheet.listRoot, style]}
      onLayout={handleLayout}
      {...restProps}
    >
      {backgroundElement}
      {children}
    </TabsPrimitives.List>
  );
};

// --------------------------------------------------

/** `scrollAlign` → LegendList `viewPosition` (0 start, 0.5 center, 1 end). */
const SCROLL_VIEW_POSITION = { start: 0, center: 0.5, end: 1 } as const;

const MISSING_LEGEND_LIST =
  'Tabs.ScrollView requires the optional peer dependency `@legendapp/list` ' +
  '(>= 3.7.0). Install it, then rebuild the app.';

const isTabsIndicator = (element: ReactElement) =>
  element.type === TabsIndicator;

const scrollItemKey = (item: ScrollItem) => item.key;
const renderScrollItem = ({ item }: { item: ScrollItem }) => item.element;

/** Triggers inside `Tabs.ScrollView` are positioned by the list: no measuring. */
const TabsScrollContext = createContext(false);

type ScrollSlot = {
  indicator: ReactNode;
  className: string;
  contentContainerClassName: string;
};

const ScrollSlotContext = createContext<ScrollSlot | null>(null);

/**
 * The scroll component LegendList renders: a ScrollView with the indicator
 * as the first child of the scroll content (under the triggers, scrolling
 * with them). Module-level so its identity never changes.
 */
const ScrollViewWithIndicator = ({ children, ...props }: ScrollViewProps) => {
  const slot = useContext(ScrollSlotContext);
  return (
    <ScrollView
      {...props}
      className={slot?.className}
      contentContainerClassName={slot?.contentContainerClassName}
    >
      {slot?.indicator}
      {children}
    </ScrollView>
  );
};

const renderScrollComponent = (props: ScrollViewProps) => (
  <ScrollViewWithIndicator {...props} />
);

const TabsScrollView = ({ ref, ...props }: TabsScrollViewProps) => {
  const {
    children,
    className,
    contentContainerClassName,
    showsHorizontalScrollIndicator = false,
    scrollAlign = 'center',
    gap = 0,
    ...restProps
  } = props;

  const LegendList = LegendListPackage?.LegendList;
  if (!LegendList) {
    throw new Error(MISSING_LEGEND_LIST);
  }

  const store = TabsPrimitives.useRootStore();
  const { layout, variant } = useTabsStyleConfig();
  const listRef = useRef<LegendListRefLike>(null);

  const { indicator, items } = useMemo(
    () => getScrollItems(children, isTabsIndicator),
    [children]
  );

  const scrollViewClassName = tabsClassNames.scrollView({
    variant,
    className,
  });
  const contentClassName = tabsClassNames.scrollViewContentContainer({
    variant,
    className: contentContainerClassName,
  });

  // The items sit after the content's leading padding; the indicator is
  // positioned from the padding edge, so it adds that padding.
  const [paddingLeft, paddingHorizontal, padding] = useResolvedStyleProperty({
    className: contentClassName,
    propertyNames: ['paddingLeft', 'paddingHorizontal', 'padding'],
  });
  const offsetX = toNumber(paddingLeft ?? paddingHorizontal ?? padding);

  const slot = useMemo<ScrollSlot>(
    () => ({
      indicator,
      className: scrollViewClassName,
      contentContainerClassName: contentClassName,
    }),
    [indicator, scrollViewClassName, contentClassName]
  );

  // Scroll mode is registered before paint, so the indicator picks its
  // class and the list stops measuring on the first frame.
  useLayoutEffect(() => {
    layout.isScrollView.set(true);
    return () => layout.isScrollView.set(false);
  }, [layout]);

  // Soft RTL (provider or `direction` style) included: LegendList only
  // follows `I18nManager` on its own.
  const isRTL = useIsRTL();
  const handleItemSizeChanged = useLegendListGeometry({
    listRef,
    store,
    layout,
    offsetX,
    gap,
    isRTL,
  });

  // Selecting a tab scrolls it into place: LegendList computes and clamps
  // the offset from its own viewport and measurements.
  const viewPosition =
    scrollAlign === 'none' ? undefined : SCROLL_VIEW_POSITION[scrollAlign];
  const scrollToSelected = useCallback(
    (animated: boolean) => {
      const selected = store.value.get();
      const list = listRef.current;
      if (!list || viewPosition === undefined || selected === undefined) return;
      scrollToKeyAligned(list, selected, viewPosition, animated);
    },
    [store, viewPosition]
  );
  useLayoutEffect(() => {
    const subscription = store.value.subscribe(() => scrollToSelected(true));
    return () => subscription.dispose();
  }, [store, scrollToSelected]);

  // Rotation or a resized container changes the viewport natively: keep
  // the selected tab aligned, without animating the jump.
  const viewportWidthRef = useRef(0);
  const { onLayout: onLayoutProp } = restProps;
  const handleLayout = (event: LayoutChangeEvent) => {
    onLayoutProp?.(event);
    const { width } = event.nativeEvent.layout;
    if (viewportWidthRef.current !== 0 && viewportWidthRef.current !== width) {
      scrollToSelected(false);
    }
    viewportWidthRef.current = width;
  };

  // Starts on the selected tab, aligned, without a scroll animation.
  const initialScrollIndex = useState(() => {
    const index = items.findIndex((item) => item.key === store.value.get());
    return index > 0 && viewPosition !== undefined
      ? { index, viewPosition }
      : undefined;
  })[0];

  // The ref is the native scroll view plus `scrollToTab`, which scrolls
  // without selecting. Its default alignment follows `scrollAlign`.
  const defaultAlignRef = useRef<TabsScrollAlign>('center');
  defaultAlignRef.current = scrollAlign === 'none' ? 'center' : scrollAlign;
  useImperativeHandle(ref, () => {
    const node = (
      listRef.current as unknown as {
        getNativeScrollRef: () => ScrollViewRef;
      } | null
    )?.getNativeScrollRef();
    const methods = {
      scrollToTab: (value: string, options: TabsScrollToTabOptions = {}) =>
        scrollListToTab(
          listRef.current,
          value,
          options.align ?? defaultAlignRef.current,
          options.animated ?? true
        ),
    };
    return (node ? Object.assign(node, methods) : methods) as TabsScrollViewRef;
  }, []);

  return (
    <ScrollSlotContext.Provider value={slot}>
      <TabsScrollContext.Provider value={true}>
        <LegendList
          ref={listRef}
          data={items}
          renderItem={renderScrollItem}
          keyExtractor={scrollItemKey}
          horizontal
          rtl={isRTL}
          recycleItems
          // The indicator is the first child of the scroll content: native
          // content-position anchoring would hold it still while it slides,
          // dragging the strip along. A tab strip never prepends, so it
          // needs no anchoring.
          maintainVisibleContentPosition={false}
          initialScrollIndex={initialScrollIndex}
          columnWrapperStyle={gap ? { gap } : undefined}
          onItemSizeChanged={handleItemSizeChanged}
          renderScrollComponent={renderScrollComponent}
          showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
          {...restProps}
          onLayout={handleLayout}
        />
      </TabsScrollContext.Provider>
    </ScrollSlotContext.Provider>
  );
};

function toNumber(value: unknown): number {
  return typeof value === 'number' ? value : 0;
}

/**
 * Feeds the layout store from LegendList's own layout: the selected tab's
 * position (it moves when items before it resize) and every item's size.
 * The triggers never measure themselves here; only the indicator follows
 * the selected tab's geometry.
 */
function useLegendListGeometry({
  listRef,
  store,
  layout,
  offsetX,
  gap,
  isRTL,
}: {
  listRef: RefObject<LegendListRefLike | null>;
  store: TabsPrimitives.TabsStore;
  layout: TabsLayoutStore;
  offsetX: number;
  gap: number;
  isRTL: boolean;
}) {
  // Set while subscribed; item size events reach the latest `sync`.
  const syncRef = useRef<((key: string) => void) | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const connection = connectLegendListGeometry(list, store.value, layout, {
      offsetX,
      gap,
      isRTL,
      isLeftRightSwapped: getIsIndicatorAnchorMirrored(
        I18nManager.isRTL,
        I18nManager.doLeftAndRightSwapInRTL
      ),
    });
    syncRef.current = connection.sync;
    return () => {
      syncRef.current = null;
      connection.disconnect();
    };
  }, [listRef, store, layout, offsetX, gap, isRTL]);

  // A tab can change size without moving (its label changed): LegendList
  // reports it here, not as a position change.
  return useCallback(
    (info: { itemKey: string }) => syncRef.current?.(info.itemKey),
    []
  );
}

// --------------------------------------------------

const TabsTrigger = ({ ref, ...props }: TabsTriggerProps) => {
  const {
    children,
    value,
    isDisabled: isDisabledProp = false,
    disabled,
    className,
    style,
    onLayout,
    ...restProps
  } = props;
  // `disabled` (Pressable) is accepted as an alias of `isDisabled`.
  const isDisabled = isDisabledProp || !!disabled;

  // The trigger's ONE subscription (its selected flag + the root
  // settings), shared with its parts through the trigger context. Other
  // tabs being selected do not re-render it.
  const state = TabsPrimitives.useTriggerState(value, isDisabled);
  const { isSelected } = state;
  const { layout } = state.config.extra as TabsStyleConfig;
  const isInScrollView = useContext(TabsScrollContext);

  // A trigger of a fixed list registers its host view; the list measures
  // it against itself (first placement) and the trigger re-measures on its
  // own layout events (rotation, font load). Scroll items are positioned
  // by LegendList instead.
  const nodeRef = useRef<PressableRef | null>(null);
  const registerNode = useCallback(
    (node: PressableRef | null) => {
      const previous = nodeRef.current;
      nodeRef.current = node;
      if (isInScrollView) return;
      if (node) {
        layout.triggerNodes.set(value, node as unknown as ViewRef);
      } else if (
        previous &&
        layout.triggerNodes.get(value) === (previous as unknown as ViewRef)
      ) {
        layout.triggerNodes.delete(value);
      }
    },
    [layout, value, isInScrollView]
  );
  const triggerRef = useMergedRefs<PressableRef>(ref, registerNode);

  // A trigger mounted after the list (a tab added later) places itself
  // before paint; on the first mount the list measures every trigger.
  useLayoutEffect(() => {
    if (!isInScrollView) layout.measureTrigger(value);
  }, [layout, value, isInScrollView]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      if (!isInScrollView) layout.measureTrigger(value);
    },
    [value, layout, onLayout, isInScrollView]
  );

  const triggerClassName = tabsClassNames.trigger({ isDisabled, className });

  const content =
    typeof children === 'function'
      ? children({
          isSelected,
          value,
          isDisabled,
        } satisfies TabsTriggerRenderProps)
      : children;

  return (
    <TabsPrimitives.TriggerView
      ref={triggerRef}
      state={state}
      className={triggerClassName}
      style={[tabsStyleSheet.triggerRoot, style as ViewStyle]}
      onLayout={handleLayout}
      {...restProps}
    >
      {content}
    </TabsPrimitives.TriggerView>
  );
};

// --------------------------------------------------

const TabsLabel = ({ ref, ...props }: TabsLabelProps) => {
  const { children, className, ...restProps } = props;
  const { isSelected } = TabsPrimitives.useTriggerContext();

  const labelClassName = tabsClassNames.label({ isSelected, className });

  return (
    <TabsPrimitives.Label ref={ref} className={labelClassName} {...restProps}>
      {children}
    </TabsPrimitives.Label>
  );
};

// --------------------------------------------------

const TabsIndicator = ({ ref, ...props }: TabsIndicatorProps) => {
  const { children, className, style, animation, ...restProps } = props;

  const store = TabsPrimitives.useRootStore();
  const { variant, layout } = useTabsStyleConfig();
  const isScrollView = useTracked(() => layout.isScrollView.get());

  // Only the selected trigger's geometry drives the CSS transition.
  const activeMeasurements = useSelectedMeasurement(store.value, layout);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  // The indicator is absolutely positioned with a physical `left: 0`, which
  // React Native re-anchors to the right edge only under app-wide RTL
  // (`I18nManager.forceRTL`). A soft direction (`HeroUINativeProvider`
  // `config.isRTL` or a `direction` style) leaves the anchor on the left while
  // still laying the triggers out right-to-left, and `onLayout` reports `x`
  // from the left edge in both cases. So the re-basing keys off the anchor
  // swap, not off the direction the tabs are rendered in.
  const isAnchorMirrored = getIsIndicatorAnchorMirrored(
    I18nManager.isRTL,
    I18nManager.doLeftAndRightSwapInRTL
  );
  const listWidth = useTracked(() =>
    isAnchorMirrored ? layout.listWidth.get() : 0
  );

  const indicatorClassName = tabsClassNames.indicator({
    variant,
    isScrollView,
    className,
  });

  const transition = useMotionTransition({
    animation,
    defaults: INDICATOR_MOTION,
    isAllAnimationsDisabled,
  });

  /**
   * The selected tab's measured box. Until it is known (and, with a
   * mirrored anchor, until the list width is) the indicator is hidden and
   * not ready, so it lands on the tab without animating; later selections
   * transition.
   */
  const tabWidth = activeMeasurements?.width;
  const tabHeight = activeMeasurements?.height;
  const tabX = activeMeasurements?.x;
  const motionLayer = useMemo<MotionLayer>(() => {
    const isMeasured =
      tabWidth !== undefined &&
      tabHeight !== undefined &&
      tabX !== undefined &&
      !isIndicatorWaitingForListWidth(isAnchorMirrored, listWidth);
    return {
      transition,
      resolve: () => {
        if (!isMeasured) {
          return {
            style: { width: 0, height: 0, opacity: 0 },
            transform: [{ translateX: 0 }],
            isReady: false,
          };
        }
        return {
          style: { width: tabWidth, height: tabHeight },
          transform: [
            {
              translateX: getIndicatorTranslateX({
                isAnchorMirrored,
                listWidth,
                tabWidth,
                tabX,
              }),
            },
          ],
        };
      },
    };
  }, [transition, tabWidth, tabHeight, tabX, isAnchorMirrored, listWidth]);

  return (
    <MotionIndicator
      ref={ref}
      className={indicatorClassName}
      style={style}
      motionLayer={motionLayer}
      {...restProps}
    >
      {children}
    </MotionIndicator>
  );
};

// --------------------------------------------------

const TabsSeparator = ({ ref, ...props }: TabsSeparatorProps) => {
  const {
    betweenValues,
    isAlwaysVisible = false,
    animation,
    className,
    style,
    ...restProps
  } = props;

  const store = TabsPrimitives.useRootStore();

  // Re-renders only when its visibility flips, not on every tab change.
  const isVisible = useTracked(() => {
    if (isAlwaysVisible) return true;
    const value = store.value.get();
    return value === undefined || !betweenValues.includes(value);
  });

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const separatorClassName = tabsClassNames.separator({ className });

  const transition = useMotionTransition({
    animation,
    defaults: SEPARATOR_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  return (
    <MotionSeparator
      ref={ref}
      className={separatorClassName}
      style={style}
      motionLayer={motionLayer}
      data-visible={isVisible}
      {...restProps}
    />
  );
};

// --------------------------------------------------

const TabsContent = ({ ref, ...props }: TabsContentProps) => {
  const { children, value, className, ...restProps } = props;

  const contentClassName = tabsClassNames.content({ className });

  return (
    <TabsPrimitives.Content
      ref={ref}
      value={value}
      className={contentClassName}
      {...restProps}
    >
      {children}
    </TabsPrimitives.Content>
  );
};

// --------------------------------------------------

/**
 * Listens to the selected tab of a Tabs through its ref, without
 * re-rendering the calling component. Subscribes after mount and
 * unsubscribes on unmount; an inline `callback` does not resubscribe.
 *
 * @example
 * const ref = useRef<TabsRootRef>(null);
 * useTabsSubscription(ref, {
 *   callback: (value, previousValue) => analytics.track(value),
 * });
 * return <Tabs ref={ref} defaultValue="general">…</Tabs>;
 */
function useTabsSubscription(
  ref: RefObject<TabsRootRef | null>,
  options: TabsSubscribeOptions
): void {
  useSubscription(
    (callback: TabsSubscribeOptions['callback']) =>
      ref.current?.subscribe({ callback, signal: options.signal }),
    options.callback,
    [ref, options.signal]
  );
}

// --------------------------------------------------

TabsRoot.displayName = DISPLAY_NAME.ROOT;
TabsList.displayName = DISPLAY_NAME.LIST;
TabsListBackground.displayName = DISPLAY_NAME.LIST_BACKGROUND;
TabsScrollView.displayName = DISPLAY_NAME.SCROLL_VIEW;
TabsTrigger.displayName = DISPLAY_NAME.TRIGGER;
TabsLabel.displayName = DISPLAY_NAME.LABEL;
TabsIndicator.displayName = DISPLAY_NAME.INDICATOR;
TabsSeparator.displayName = DISPLAY_NAME.SEPARATOR;
TabsContent.displayName = DISPLAY_NAME.CONTENT;

/**
 * Compound Tabs component with sub-components
 *
 * @component Tabs - Main container for the tabs system. Controlled
 * (`value` + `onValueChange`) or uncontrolled (`defaultValue`).
 *
 * @component Tabs.List - Container for tab triggers
 *
 * @component Tabs.ListBackground - Absolute-fill background container behind the
 * primary variant's list surface. With no children, the active library theme
 * decides the default content (e.g. a glass blur layer)
 *
 * @component Tabs.ScrollView - Scrollable wrapper for tab triggers
 *
 * @component Tabs.Trigger - Individual tab button
 *
 * @component Tabs.Label - Label text for tab triggers
 *
 * @component Tabs.Indicator - Visual indicator for active tab
 *
 * @component Tabs.Separator - Visual separator between tabs
 *
 * @component Tabs.Content - Content panel for each tab
 *
 * State lives in one store per Tabs (selected value + root settings,
 * including the variant and trigger measurements). Each Trigger subscribes
 * once to its own selected flag, so a tab change re-renders only the
 * previous and the next trigger and panel, plus the indicator.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/tabs
 */
const Tabs = Object.assign(TabsRoot, {
  /** Container for tab triggers */
  List: TabsList,
  /** List background - absolute-fill container behind the list surface */
  ListBackground: TabsListBackground,
  /** Scrollable wrapper for tab triggers */
  ScrollView: TabsScrollView,
  /** Individual tab button */
  Trigger: TabsTrigger,
  /** Label text for tab triggers */
  Label: TabsLabel,
  /** Visual indicator for active tab */
  Indicator: TabsIndicator,
  /** Visual separator between tabs */
  Separator: TabsSeparator,
  /** Content panel for each tab */
  Content: TabsContent,
});

export { useTabs, useTabsMeasurements, useTabsSubscription, useTabsTrigger };
export default Tabs;
