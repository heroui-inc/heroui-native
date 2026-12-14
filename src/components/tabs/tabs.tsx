import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  I18nManager,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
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
  createMotionComponent,
  resolvePressableStyle,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type { ScrollViewRef, ViewRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as TabsPrimitives from '../../primitives/tabs';
import type * as TabsPrimitivesTypes from '../../primitives/tabs/tabs.types';
import {
  DISPLAY_NAME,
  INDICATOR_MOTION,
  LABEL_MOTION,
  SEPARATOR_MOTION,
  TRIGGER_MOTION,
} from './tabs.constants';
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
const MotionTrigger = createMotionComponent(TabsPrimitives.Trigger);
const MotionLabel = createMotionComponent(TabsPrimitives.Label);

/** A trigger's state as data attributes, carried by its label */
const TriggerDataContext = createContext(
  toDataAttributes({ selected: false, pressed: false, disabled: false })
);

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
    animation,
    onPressIn,
    onPressOut,
    ...restProps
  } = props;
  const { setMeasurements } = useTabsMeasurements();
  const { value: rootValue } = useTabs();

  const isSelected = rootValue === value;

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

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height, x } = event.nativeEvent.layout;
      setMeasurements(value, { width, height, x });
    },
    [value, setMeasurements]
  );

  const renderProps: TabsTriggerRenderProps = {
    isSelected,
    value,
    isDisabled,
    isPressed,
  };

  const content =
    typeof children === 'function' ? children(renderProps) : children;

  return (
    <TriggerDataContext.Provider value={dataAttributes}>
      <MotionTrigger
        ref={ref}
        value={value}
        disabled={isDisabled}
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
});

// --------------------------------------------------

const TabsLabel = forwardRef<TabsPrimitivesTypes.LabelRef, TabsLabelProps>(
  (props, ref) => {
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
  }
);

// --------------------------------------------------

/**
 * Converts a trigger's measured left-origin `x` into the indicator's
 * `translateX`.
 *
 * @param {object} options - Measurement inputs
 * @param {boolean} options.isAnchorMirrored - Whether the indicator's `left: 0`
 *   has been re-anchored to the right edge by app-wide RTL
 * @param {number} options.listWidth - Measured width of the tab strip
 * @param {number} options.tabWidth - Measured width of the active trigger
 * @param {number} options.tabX - Measured left-origin offset of the active
 *   trigger within the tab strip
 * @returns {number} Offset to apply to the indicator
 */
function getIndicatorTranslateX({
  isAnchorMirrored,
  listWidth,
  tabWidth,
  tabX,
}: {
  isAnchorMirrored: boolean;
  listWidth: number;
  tabWidth: number;
  tabX: number;
}) {
  if (!(isAnchorMirrored && listWidth > 0)) {
    return tabX;
  }

  // Re-base the left-origin offset against the right-anchored starting point.
  return tabX - (listWidth - tabWidth);
}

const TabsIndicator = forwardRef<
  TabsPrimitivesTypes.IndicatorRef,
  TabsIndicatorProps
>((props, ref) => {
  const { children, className, style, animation, ...restProps } = props;

  const { value } = useTabs();
  const { variant, isScrollView, listWidth, measurements } =
    useTabsMeasurements();
  const activeMeasurements = measurements[value];

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  // The indicator is absolutely positioned with a physical `left: 0`, which
  // React Native re-anchors to the right edge only under app-wide RTL
  // (`I18nManager.forceRTL`). A soft direction (`HeroUINativeProvider`
  // `config.isRTL` or a `direction` style) leaves the anchor on the left while
  // still laying the triggers out right-to-left, and `onLayout` reports `x`
  // from the left edge in both cases. So the re-basing keys off the anchor
  // swap, not off the direction the tabs are rendered in.
  const isAnchorMirrored =
    I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL;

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
    !(isAnchorMirrored && listWidth === 0);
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
});

// --------------------------------------------------

const TabsSeparator = forwardRef<ViewRef, TabsSeparatorProps>((props, ref) => {
  const {
    betweenValues,
    isAlwaysVisible = false,
    animation,
    className,
    style,
    ...restProps
  } = props;

  const { value } = useTabs();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  // Hidden while the selection is on either side of it
  const isVisible = isAlwaysVisible || !betweenValues.includes(value);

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
});

// --------------------------------------------------

const TabsContent = forwardRef<
  TabsPrimitivesTypes.ContentRef,
  TabsContentProps
>((props, ref) => {
  const { children, value, className, ...restProps } = props;
  const { value: rootValue } = useTabs();

  const contentClassName = tabsClassNames.content({ className });

  return (
    <TabsPrimitives.Content
      ref={ref}
      value={value}
      className={contentClassName}
      {...restProps}
      {...toDataAttributes({ selected: rootValue === value })}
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
