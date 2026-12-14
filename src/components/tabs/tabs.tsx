import { useTracked } from '@heroui-native/store-react';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  I18nManager,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ScrollViewProps,
} from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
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
  resolvePressableStyle,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import LegendListPackage from '../../optional/legend-list';
import * as TabsPrimitives from '../../primitives/tabs';
import {
  DISPLAY_NAME,
  INDICATOR_MOTION,
  LABEL_MOTION,
  SEPARATOR_MOTION,
  TRIGGER_MOTION,
} from './tabs.constants';
import { TabsContent } from './tabs.content';
import {
  createTabsLayoutStore,
  type PagerGeometry,
  type TabsStyleConfig,
} from './tabs.context';
import {
  TabsScrollContext,
  useIndicatorState,
  useTabsScroll,
  useTabsStyleConfig,
  useTriggerLayout,
} from './tabs.hooks';
import { TabsPager } from './tabs.pager';
import { interpolatePageFrame } from './tabs.pager.utils';
import { tabsClassNames, tabsStyleSheet } from './tabs.styles';
import type {
  TabsIndicatorProps,
  TabsLabelProps,
  TabsListBackgroundProps,
  TabsListProps,
  TabsProps,
  TabsScrollViewProps,
  TabsSeparatorProps,
  TabsTriggerProps,
  TabsTriggerRenderProps,
} from './tabs.types';
import {
  getIndicatorTranslateX,
  getIsIndicatorAnchorMirrored,
  getScrollItems,
  isIndicatorWaitingForListWidth,
  type ScrollItem,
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

/**
 * The trigger and its label resolve `className` before Reanimated sees the
 * style, so a change of class between states (`data-selected`,
 * `data-pressed`) runs as a CSS transition.
 */
const MotionTrigger = createMotionComponent(TabsPrimitives.TriggerView);
const MotionLabel = createMotionComponent(TabsPrimitives.Label);

/** A trigger's state as data attributes, carried by its label */
const TriggerDataContext = createContext(
  toDataAttributes({ selected: false, pressed: false, disabled: false })
);

// --------------------------------------------------

const TabsRoot = ({ ref, ...props }: TabsProps) => {
  const {
    children,
    className,
    variant = 'primary',
    animation,
    ...restProps
  } = props;

  const layout = useState(createTabsLayoutStore)[0];

  const styleConfig = useMemo<TabsStyleConfig>(
    () => ({ variant, layout }),
    [variant, layout]
  );

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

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

  const listRef = useMergedRefs<ViewRef>(ref, layout.listNode);

  // First placement, before paint: the triggers (children) have registered
  // their host views by the time the list's layout effect runs, and layout
  // is already computed on the New Architecture, so one synchronous pass
  // places the indicator on the first frame. No `onLayout` round trip.
  useLayoutEffect(() => {
    if (layout.strip.get().isScrollView) return;
    layout.listNode.current?.measure((_x, _y, width) => {
      layout.listWidth.set(width);
    });
    layout.measureTriggers();
  }, [layout]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      if (!layout.strip.get().isScrollView) {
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

const MISSING_LEGEND_LIST =
  'Tabs.ScrollView requires the optional peer dependency `@legendapp/list` ' +
  '(>= 3.7.0). Install it, then rebuild the app.';

const isTabsIndicator = (element: ReactElement) =>
  element.type === TabsIndicator;

const scrollItemKey = (item: ScrollItem) => item.key;
const renderScrollItem = ({ item }: { item: ScrollItem }) => item.element;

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

  const { layout, variant } = useTabsStyleConfig();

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

  const isRTL = useIsRTL();
  const { listRef, initialScrollIndex, handleItemSizeChanged, handleLayout } =
    useTabsScroll({
      ref,
      layout,
      items,
      offsetX,
      gap,
      isRTL,
      scrollAlign,
      onLayout: restProps.onLayout,
    });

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

// --------------------------------------------------

const TabsTrigger = ({ ref, ...props }: TabsTriggerProps) => {
  const {
    children,
    value,
    isDisabled: isDisabledProp = false,
    disabled,
    className,
    style,
    animation,
    onPressIn,
    onPressOut,
    onLayout,
    ...restProps
  } = props;
  const isDisabled = isDisabledProp || !!disabled;

  const state = TabsPrimitives.useTriggerState(value, isDisabled);
  const { isSelected } = state;
  const { layout } = state.config.extra as TabsStyleConfig;
  const { triggerRef, handleLayout } = useTriggerLayout({
    layout,
    ref,
    value,
    isDisabled,
    onLayout,
  });

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({
    onPressIn,
    onPressOut,
  });

  const dataAttributes = useMemo(
    () =>
      toDataAttributes({
        selected: isSelected,
        pressed: isPressed,
        disabled: isDisabled,
      }),
    [isSelected, isPressed, isDisabled]
  );

  const triggerClassName = tabsClassNames.trigger({ className });

  const transition = useMotionTransition({
    animation,
    defaults: TRIGGER_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ base: tabsStyleSheet.triggerRoot, transition }),
    [transition]
  );

  const content =
    typeof children === 'function'
      ? children({
          isSelected,
          value,
          isDisabled,
          isPressed,
        } satisfies TabsTriggerRenderProps)
      : children;

  return (
    <TriggerDataContext.Provider value={dataAttributes}>
      <MotionTrigger
        ref={triggerRef}
        state={state}
        className={triggerClassName}
        style={resolvePressableStyle(style, isPressed)}
        motionLayer={motionLayer}
        onLayout={handleLayout}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        {...restProps}
        {...dataAttributes}
      >
        {content}
      </MotionTrigger>
    </TriggerDataContext.Provider>
  );
};

// --------------------------------------------------

const TabsLabel = ({ ref, ...props }: TabsLabelProps) => {
  const { children, className, animation, ...restProps } = props;
  const dataAttributes = useContext(TriggerDataContext);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const labelClassName = tabsClassNames.label({ className });

  const transition = useMotionTransition({
    animation,
    defaults: LABEL_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  return (
    <MotionLabel
      ref={ref}
      className={labelClassName}
      motionLayer={motionLayer}
      {...restProps}
      {...dataAttributes}
    >
      {children}
    </MotionLabel>
  );
};

// --------------------------------------------------

const PagerIndicator = ({
  pager: { keys, progress, mirror },
  animation: _animation,
  className,
  style,
  ...props
}: TabsIndicatorProps & { pager: PagerGeometry }) => {
  const { layout, variant } = useTabsStyleConfig();
  const mirrored = getIsIndicatorAnchorMirrored(
    I18nManager.isRTL,
    I18nManager.doLeftAndRightSwapInRTL
  );
  const { frames, listWidth, isScrollView } = useTracked(
    useCallback(
      () => ({
        frames: keys.map((key) => layout.measurements.get(key)),
        listWidth: mirrored ? layout.listWidth.get() : 0,
        isScrollView: layout.strip.get().isScrollView,
      }),
      [keys, layout, mirrored]
    )
  );
  const position = useAnimatedStyle(() => {
    const offset = progress.get();
    const frame = interpolatePageFrame(
      frames,
      mirror ? frames.length - 1 - offset : offset
    );
    if (!frame || (mirrored && !listWidth)) return { opacity: 0 };
    return {
      opacity: 1,
      width: frame.width,
      height: frame.height,
      transform: [
        {
          translateX: getIndicatorTranslateX({
            tabX: frame.x,
            tabWidth: frame.width,
            isAnchorMirrored: mirrored,
            listWidth,
          }),
        },
      ],
    };
  });
  return (
    <MotionIndicator
      {...props}
      className={tabsClassNames.indicator({ variant, isScrollView, className })}
      style={[position, style]}
      data-ready={frames.some(Boolean)}
    />
  );
};

const TabsIndicator = ({ ref, ...props }: TabsIndicatorProps) => {
  const { children, className, style, animation, ...restProps } = props;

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

  const { variant, isScrollView, activeMeasurements, listWidth, pager } =
    useIndicatorState(
      isAnchorMirrored,
      animation !== false && !isAllAnimationsDisabled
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
  const isMeasured =
    tabWidth !== undefined &&
    tabHeight !== undefined &&
    tabX !== undefined &&
    !isIndicatorWaitingForListWidth(isAnchorMirrored, listWidth);
  const motionLayer = useMemo<MotionLayer>(() => {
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
  }, [
    transition,
    isMeasured,
    tabWidth,
    tabHeight,
    tabX,
    isAnchorMirrored,
    listWidth,
  ]);

  if (pager) return <PagerIndicator ref={ref} {...props} pager={pager} />;

  return (
    <MotionIndicator
      ref={ref}
      className={indicatorClassName}
      style={style}
      motionLayer={motionLayer}
      {...restProps}
      {...toDataAttributes({ ready: isMeasured })}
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

  const store = TabsPrimitives.useStore();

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
      {...restProps}
      {...toDataAttributes({ visible: isVisible })}
    />
  );
};

// --------------------------------------------------

TabsRoot.displayName = DISPLAY_NAME.ROOT;
TabsList.displayName = DISPLAY_NAME.LIST;
TabsListBackground.displayName = DISPLAY_NAME.LIST_BACKGROUND;
TabsScrollView.displayName = DISPLAY_NAME.SCROLL_VIEW;
TabsTrigger.displayName = DISPLAY_NAME.TRIGGER;
TabsLabel.displayName = DISPLAY_NAME.LABEL;
TabsIndicator.displayName = DISPLAY_NAME.INDICATOR;
TabsSeparator.displayName = DISPLAY_NAME.SEPARATOR;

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
 * @component Tabs.Pager - Optional native swipeable viewport for content panels
 *
 * @component Tabs.Content - Content panel for each tab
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
  /** Native swipeable pages with lazy content. */
  Pager: TabsPager,
  /** Content panel for each tab */
  Content: TabsContent,
});

export {
  useTabs,
  useTabsMeasurements,
  useTabsSubscription,
  useTabsTrigger,
} from './tabs.hooks';
export default Tabs;
