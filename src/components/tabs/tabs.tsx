import {
  Children,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  ScrollView,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import {
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { AnimationSettingsProvider } from '../../helpers/internal/contexts';
import type { ScrollViewRef, ViewRef } from '../../helpers/internal/types';
import * as TabsPrimitives from '../../primitives/tabs';
import type * as TabsPrimitivesTypes from '../../primitives/tabs/tabs.types';
import {
  useTabsIndicatorAnimation,
  useTabsRootAnimation,
  useTabsSeparatorAnimation,
} from './tabs.animation';
import { DISPLAY_NAME } from './tabs.constants';
import { MeasurementsContext, useTabsMeasurements } from './tabs.context';
import { tabsClassNames, tabsStyleSheet } from './tabs.styles';
import type {
  ItemMeasurements,
  TabsContentProps,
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

const AnimatedIndicator = Animated.createAnimatedComponent(
  TabsPrimitives.Indicator
);

/** What `Tabs.Trigger` uses of its element on web */
type MeasurableElement = {
  measure: (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => void;
};

const useTabs = TabsPrimitives.useRootContext;
const useTabsTrigger = TabsPrimitives.useTriggerContext;

// --------------------------------------------------

const TabsRoot = forwardRef<TabsPrimitivesTypes.RootRef, TabsProps>(
  (props, ref) => {
    const {
      children,
      value,
      onValueChange,
      className,
      variant = 'primary',
      animation,
      ...restProps
    } = props;

    const [measurements, setMeasurementsState] = useState<
      Record<string, ItemMeasurements>
    >({});
    const [listWidth, setListWidth] = useState(0);
    const [isScrollView, setIsScrollView] = useState(false);

    const setMeasurements = useCallback(
      (key: string, newMeasurements: ItemMeasurements) => {
        setMeasurementsState((prev) => ({
          ...prev,
          [key]: newMeasurements,
        }));
      },
      []
    );

    const { isAllAnimationsDisabled } = useTabsRootAnimation({ animation });

    const animationSettingsContextValue = useMemo(
      () => ({
        isAllAnimationsDisabled,
      }),
      [isAllAnimationsDisabled]
    );

    const rootClassName = tabsClassNames.root({ className });

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <MeasurementsContext.Provider
          value={{
            measurements,
            setMeasurements,
            listWidth,
            setListWidth,
            variant,
            isScrollView,
            setIsScrollView,
          }}
        >
          <TabsPrimitives.Root
            ref={ref}
            value={value}
            onValueChange={onValueChange}
            className={rootClassName}
            {...restProps}
          >
            {children}
          </TabsPrimitives.Root>
        </MeasurementsContext.Provider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the primary
 * variant's list surface. With no `children`, the active library theme
 * decides the default content: `glass` renders a `GlassView` blur layer;
 * other themes render nothing. Pass `children` to host arbitrary content
 * (gradients, images) with the container's positioning and clipping applied.
 */
const TabsListBackground = forwardRef<ViewRef, TabsListBackgroundProps>(
  ({ className, ...props }, ref) => {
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
  }
);

// --------------------------------------------------

const TabsList = forwardRef<TabsPrimitivesTypes.ListRef, TabsListProps>(
  (props, ref) => {
    const { children, className, style, onLayout, background, ...restProps } =
      props;

    const { variant, setIsScrollView, setListWidth } = useTabsMeasurements();
    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        onLayout?.(event);

        const childrenArray = Children.toArray(children);
        const hasScrollView =
          childrenArray.length === 1 &&
          isValidElement(childrenArray[0]) &&
          (childrenArray[0].type as any)?.displayName ===
            DISPLAY_NAME.SCROLL_VIEW;
        setIsScrollView(hasScrollView);

        if (!hasScrollView) {
          setListWidth(event.nativeEvent.layout.width);
        }
      },
      [children, onLayout, setIsScrollView, setListWidth]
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
        ref={ref}
        className={listClassName}
        style={[tabsStyleSheet.listRoot, style]}
        onLayout={handleLayout}
        {...restProps}
      >
        {backgroundElement}
        {children}
      </TabsPrimitives.List>
    );
  }
);

// --------------------------------------------------

const TabsScrollView = forwardRef<ScrollViewRef, TabsScrollViewProps>(
  (props, ref) => {
    const {
      children,
      className,
      contentContainerClassName,
      onContentSizeChange,
      showsHorizontalScrollIndicator = false,
      scrollAlign = 'center',
      ...restProps
    } = props;

    const { value } = useTabs();
    const { measurements, setListWidth, variant } = useTabsMeasurements();
    const { width: screenWidth } = useWindowDimensions();

    const scrollViewClassName = tabsClassNames.scrollView({
      variant,
      className,
    });
    const contentContainerClassNameValue =
      tabsClassNames.scrollViewContentContainer({
        variant,
        className: contentContainerClassName,
      });

    const scrollRef = useRef<ScrollViewRef>(null);

    const handleContentSizeChange = useCallback(
      (width: number, height: number) => {
        setListWidth(width);
        onContentSizeChange?.(width, height);
      },
      [onContentSizeChange, setListWidth]
    );

    useEffect(() => {
      if (scrollAlign === 'none' || !measurements[value]) return;

      const itemMeasurement = measurements[value];
      let scrollToX = 0;

      if (scrollAlign === 'start') {
        scrollToX = itemMeasurement.x;
      } else if (scrollAlign === 'center') {
        const itemCenter = itemMeasurement.x + itemMeasurement.width / 2;
        scrollToX = itemCenter - screenWidth / 2;
      } else if (scrollAlign === 'end') {
        scrollToX = itemMeasurement.x + itemMeasurement.width - screenWidth;
      }

      scrollRef.current?.scrollTo({
        x: Math.max(0, scrollToX),
        animated: true,
      });
    }, [value, measurements, scrollAlign, screenWidth]);

    return (
      <ScrollView
        ref={(instance) => {
          scrollRef.current = instance;
          if (typeof ref === 'function') {
            ref(instance);
          } else if (ref) {
            ref.current = instance;
          }
        }}
        horizontal
        showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
        className={scrollViewClassName}
        contentContainerClassName={contentContainerClassNameValue}
        onContentSizeChange={handleContentSizeChange}
        {...restProps}
      >
        {children}
      </ScrollView>
    );
  }
);

// --------------------------------------------------

const TabsTrigger = forwardRef<
  TabsPrimitivesTypes.TriggerRef,
  TabsTriggerProps
>((props, ref) => {
  const {
    children,
    value,
    isDisabled = false,
    className,
    style,
    ...restProps
  } = props;
  const { setMeasurements } = useTabsMeasurements();
  const { value: rootValue } = useTabs();

  const isSelected = rootValue === value;

  const triggerClassName = tabsClassNames.trigger({ isDisabled, className });

  const elementRef = useRef<MeasurableElement | null>(null);
  const lastMeasurementsRef = useRef<ItemMeasurements | null>(null);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height, x } = event.nativeEvent.layout;
      if (Platform.OS === 'web') {
        // On web the target of a layout event is the element itself
        const { target } = event.nativeEvent as { target?: MeasurableElement };
        elementRef.current = target ?? null;
      }
      lastMeasurementsRef.current = { width, height, x };
      setMeasurements(value, { width, height, x });
    },
    [value, setMeasurements]
  );

  // `onLayout` does not fire again when only `value` changes
  useEffect(() => {
    if (lastMeasurementsRef.current) {
      setMeasurements(value, lastMeasurementsRef.current);
    }
  }, [value, setMeasurements]);

  // On web `onLayout` only fires on resize, so it misses a trigger that moved
  // because a sibling was added, removed or resized
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    elementRef.current?.measure((x, _y, width, height) => {
      const last = lastMeasurementsRef.current;
      if (last?.x === x && last.width === width && last.height === height) {
        return;
      }

      lastMeasurementsRef.current = { width, height, x };
      setMeasurements(value, { width, height, x });
    });
  });

  const renderProps: TabsTriggerRenderProps = {
    isSelected,
    value,
    isDisabled,
  };

  const content =
    typeof children === 'function' ? children(renderProps) : children;

  return (
    <TabsPrimitives.Trigger
      ref={ref}
      value={value}
      disabled={isDisabled}
      className={triggerClassName}
      style={[tabsStyleSheet.triggerRoot, style as ViewStyle]}
      onLayout={handleLayout}
      {...restProps}
    >
      {content}
    </TabsPrimitives.Trigger>
  );
});

// --------------------------------------------------

const TabsLabel = forwardRef<TabsPrimitivesTypes.LabelRef, TabsLabelProps>(
  (props, ref) => {
    const { children, className, ...restProps } = props;
    const { isSelected } = useTabsTrigger();

    const labelClassName = tabsClassNames.label({ isSelected, className });

    return (
      <TabsPrimitives.Label ref={ref} className={labelClassName} {...restProps}>
        {children}
      </TabsPrimitives.Label>
    );
  }
);

// --------------------------------------------------

const TabsIndicator = forwardRef<
  TabsPrimitivesTypes.IndicatorRef,
  TabsIndicatorProps
>((props, ref) => {
  const {
    children,
    className,
    style,
    animation,
    isAnimatedStyleActive = true,
    ...restProps
  } = props;

  const { variant, isScrollView } = useTabsMeasurements();

  const { rContainerStyle } = useTabsIndicatorAnimation({
    animation,
  });

  const indicatorClassName = tabsClassNames.indicator({
    variant,
    isScrollView,
    className,
  });

  const indicatorStyle = isAnimatedStyleActive
    ? [rContainerStyle, style]
    : style;

  return (
    <AnimatedIndicator
      ref={ref}
      className={indicatorClassName}
      style={indicatorStyle}
      {...restProps}
    >
      {children}
    </AnimatedIndicator>
  );
});

// --------------------------------------------------

const TabsSeparator = forwardRef<Animated.View, TabsSeparatorProps>(
  (props, ref) => {
    const {
      betweenValues,
      isAlwaysVisible = false,
      animation,
      isAnimatedStyleActive = true,
      className,
      style,
      ...restProps
    } = props;

    const { rContainerStyle } = useTabsSeparatorAnimation({
      animation,
      betweenValues,
      isAlwaysVisible,
    });

    const separatorClassName = tabsClassNames.separator({ className });

    const separatorStyle = isAnimatedStyleActive
      ? [rContainerStyle, style]
      : style;

    return (
      <Animated.View
        ref={ref}
        className={separatorClassName}
        style={separatorStyle}
        {...restProps}
      />
    );
  }
);

// --------------------------------------------------

const TabsContent = forwardRef<
  TabsPrimitivesTypes.ContentRef,
  TabsContentProps
>((props, ref) => {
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
});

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
 * @component Tabs - Main container for the tabs system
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
 * Props flow from Tabs to sub-components via context.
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

export { useTabs, useTabsMeasurements, useTabsTrigger };
export default Tabs;
