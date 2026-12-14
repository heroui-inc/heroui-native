import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import {
  PixelRatio,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { withUniwind } from 'uniwind';
import {
  ChevronRightIcon,
  ThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import { useIsRTL } from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionPresence,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
  type MotionStyle,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import {
  createContext,
  toDataAttributes,
  type DataAttributes,
} from '../../helpers/internal/utils';
import { useRootContext as useMenu } from '../../primitives/menu';
import * as SubMenuPrimitives from '../../primitives/sub-menu';
import type * as SubMenuPrimitivesTypes from '../../primitives/sub-menu/sub-menu.types';
import {
  BACKGROUND_PRESENCE,
  CONTENT_MOTION,
  DEFAULT_INDICATOR_ICON_SIZE,
  DEFAULT_ROOT_CONTENT_PADDING_TOP,
  DISPLAY_NAME,
  ROOT_MOTION,
  TRIGGER_INDICATOR_MOTION,
  TRIGGER_MOTION,
} from './sub-menu.constants';
import { subMenuClassNames, subMenuStyleSheet } from './sub-menu.styles';
import type {
  SubMenuBackgroundProps,
  SubMenuContentProps,
  SubMenuMeasurementsContextValue,
  SubMenuRootAnimation,
  SubMenuRootProps,
  SubMenuTriggerIndicatorProps,
  SubMenuTriggerProps,
} from './sub-menu.types';

// --------------------------------------------------

/**
 * These parts resolve `className` before Reanimated sees the style, so a
 * change of class between states (`data-open`, `data-pressed`) runs as a
 * CSS transition. The root also owns its height, computed from the measured
 * trigger and content, and shares where the content sits.
 */
const MotionRootContent = createMotionComponent(View);

const MotionTrigger = createMotionComponent(SubMenuPrimitives.Trigger);

const MotionTriggerIndicator = createMotionComponent(View);

const MotionContent = createMotionComponent(SubMenuPrimitives.Content);

const useSubMenu = SubMenuPrimitives.useSubMenuContext;

/** The chevron takes its color from a class (`colorClassName`) */
const StyledChevronRightIcon = withUniwind(ChevronRightIcon);

type TriggerDataAttributes = DataAttributes<{
  open: boolean;
  pressed: boolean;
  disabled: boolean;
}>;

/** The trigger's state as data attributes, shared with its indicator */
const [TriggerDataProvider, useTriggerData] =
  createContext<TriggerDataAttributes>({
    name: 'SubMenuTriggerDataContext',
    strict: false,
  });

/** The measured heights the root expands to, set by the trigger and content */
const [SubMenuMeasurementsProvider, useSubMenuMeasurements] =
  createContext<SubMenuMeasurementsContextValue>({
    name: 'SubMenuMeasurementsContext',
  });

/**
 * A measured height on the device's pixel grid. While the root expands, its
 * children are laid out every frame and their heights flip between two
 * sub-pixel values; each flip would re-render the sub-menu and restart the
 * root's transition. On the grid they are equal, so state doesn't change.
 */
function toPixelGrid(height: number) {
  return PixelRatio.roundToNearestPixel(height);
}

/** A number from a resolved style, `0` for anything else */
function toNumber(value: unknown) {
  return typeof value === 'number' ? value : 0;
}

// --------------------------------------------------

const SubMenuRoot = forwardRef<
  SubMenuPrimitivesTypes.RootRef,
  SubMenuRootProps
>(
  (
    {
      children,
      isOpen: isOpenProp,
      isDefaultOpen,
      animation,
      background,
      className,
      style,
      ...props
    },
    ref
  ) => {
    const { presentation } = useMenu();

    if (__DEV__) {
      if (presentation === 'bottom-sheet') {
        throw new Error(
          'SubMenu cannot be used inside a Menu with presentation="bottom-sheet". Use presentation="popover" instead.'
        );
      }
    }

    const animationSettingsContext = useAnimationSettings();
    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const [triggerHeight, setTriggerHeight] = useState(0);
    const [contentHeight, setContentHeight] = useState(0);

    // Memoized: a new value would re-render every part that reads it
    const animationSettingsContextValue = useMemo(
      () => ({ ...animationSettingsContext, isAllAnimationsDisabled }),
      [animationSettingsContext, isAllAnimationsDisabled]
    );

    const measurementsContextValue = useMemo(
      () => ({
        triggerHeight,
        contentHeight,
        setTriggerHeight,
        setContentHeight,
      }),
      [triggerHeight, contentHeight]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <SubMenuMeasurementsProvider value={measurementsContextValue}>
          <SubMenuPrimitives.Root
            ref={ref}
            isOpen={isOpenProp}
            isDefaultOpen={isDefaultOpen}
            {...props}
          >
            <RootContentContainer
              animation={animation}
              background={background}
              className={className}
              style={style}
            >
              {children}
            </RootContentContainer>
          </SubMenuPrimitives.Root>
        </SubMenuMeasurementsProvider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

/**
 * Absolute-fill background container rendered behind the open sub-menu
 * surface. It paints the sub-menu surface itself (the `--color-overlay`
 * coat) and, with no `children`, lets the active library theme decide the
 * layer above it: `glass` renders a `GlassView` blur; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 *
 * The coat lives here rather than on the root so it exists only while the
 * sub-menu is presented — under themes with a translucent `--color-overlay`
 * a permanent coat would tint the collapsed trigger row twice and make it
 * read differently from its sibling menu items.
 */
const SubMenuBackground = forwardRef<ViewRef, SubMenuBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = subMenuClassNames.background({ className });

    return (
      <ThemeBackground ref={ref} className={backgroundClassName} {...props} />
    );
  }
);

// --------------------------------------------------

const RootContentContainer: FC<
  PropsWithChildren<{
    animation?: SubMenuRootAnimation;
    background?: ReactNode;
    className?: string;
    style?: MotionStyle;
  }>
> = ({ children, animation, background, className, style }) => {
  const [isMounted, setIsMounted] = useState(false);
  const { isOpen, onOpenChange, nativeID } = useSubMenu();
  const { openSubMenuId, openSubMenu, closeSubMenu } = useMenu();
  const { triggerHeight, contentHeight } = useSubMenuMeasurements();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const rootClassName = subMenuClassNames.root({ className });

  const transition = useMotionTransition({
    animation,
    defaults: ROOT_MOTION,
    isAllAnimationsDisabled,
  });

  const { exiting: backgroundExiting } = useMotionPresence({
    animation:
      animation === false || animation === 'disable-all' ? false : undefined,
    defaults: BACKGROUND_PRESENCE,
    isAllAnimationsDisabled,
  });

  /**
   * The padding above the content while open, from the root's
   * `data-[open=true]` look. The content keeps that offset while it fades
   * out on close, as the root collapses.
   */
  const openPaddingTop = useRef(DEFAULT_ROOT_CONTENT_PADDING_TOP);

  /**
   * The root expands from the trigger row to the trigger, the content and
   * the padding between them (from className). Until both are measured it
   * sizes to its children and doesn't animate, so the first height is set
   * at once.
   */
  const motionLayer = useMemo<MotionLayer>(
    () => ({
      transition,
      resolve: (current) => {
        if (triggerHeight === 0 || contentHeight === 0) {
          return { isReady: false };
        }
        const height = isOpen
          ? triggerHeight + contentHeight + toNumber(current.paddingTop)
          : triggerHeight;
        return { style: { height } };
      },
      share: (current) => {
        if (isOpen) {
          openPaddingTop.current = toNumber(current.paddingTop);
        }
        return { contentTop: triggerHeight + openPaddingTop.current };
      },
    }),
    [transition, isOpen, triggerHeight, contentHeight]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  /** Register / unregister this sub-menu with the parent Menu context. */
  useEffect(() => {
    if (isOpen) {
      openSubMenu(nativeID);
    } else {
      closeSubMenu(nativeID);
    }
    return () => {
      closeSubMenu(nativeID);
    };
  }, [isOpen, nativeID, openSubMenu, closeSubMenu]);

  /** Close this sub-menu when it's no longer the active one (e.g. backdrop press). */
  useEffect(() => {
    if (openSubMenuId !== nativeID && isOpen) {
      onOpenChange(false);
    }
    // Only react to openSubMenuId changes (not isOpen) to avoid
    // a race condition where isOpen=true fires before registration sets the ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSubMenuId]);

  /**
   * Background layer rendered behind the open sub-menu surface. `undefined`
   * falls back to the theme-aware default: mounted without a transition when
   * the sub-menu opens, then faded out so the collapsing root dissolves into
   * the menu surface instead of exposing the items behind it in one frame.
   * `null` removes the layer; a custom node is rendered as provided.
   */
  const backgroundElement =
    background === undefined
      ? isOpen && (
          <Animated.View
            exiting={backgroundExiting}
            style={StyleSheet.absoluteFill}
          >
            <SubMenuBackground />
          </Animated.View>
        )
      : background;

  // The outer view keeps the trigger row's height in the menu's layout; the
  // root expands over it
  return (
    <View
      className={isOpen ? 'z-50' : 'z-40'}
      style={triggerHeight > 0 ? { height: triggerHeight } : undefined}
    >
      {isMounted ? (
        <MotionRootContent
          className={rootClassName}
          style={style}
          motionLayer={motionLayer}
          {...toDataAttributes({ open: isOpen })}
        >
          {backgroundElement}
          {children}
        </MotionRootContent>
      ) : (
        children
      )}
    </View>
  );
};

// --------------------------------------------------

const SubMenuTrigger = forwardRef<
  SubMenuPrimitivesTypes.TriggerRef,
  SubMenuTriggerProps
>(
  (
    {
      children,
      className,
      style,
      animation,
      onLayout: onLayoutProp,
      onPressIn,
      onPressOut,
      isDisabled = false,
      ...props
    },
    ref
  ) => {
    const { setTriggerHeight } = useSubMenuMeasurements();
    const { openSubMenuId } = useMenu();
    const subMenuContext = useSubMenu();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const isOtherSubMenuOpen =
      openSubMenuId !== null && openSubMenuId !== subMenuContext.nativeID;

    // The sub-menu's own `isDisabled` disables its trigger too
    const isTriggerDisabled = isDisabled || subMenuContext.isDisabled;

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          open: subMenuContext.isOpen,
          pressed: isPressed,
          disabled: isTriggerDisabled,
        }),
      [subMenuContext.isOpen, isPressed, isTriggerDisabled]
    );

    const triggerClassName = subMenuClassNames.trigger({
      className,
      isOtherSubMenuOpen,
    });

    const transition = useMotionTransition({
      animation,
      defaults: TRIGGER_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ base: subMenuStyleSheet.borderCurve, transition }),
      [transition]
    );

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        setTriggerHeight(toPixelGrid(event.nativeEvent.layout.height));
        onLayoutProp?.(event);
      },
      [setTriggerHeight, onLayoutProp]
    );

    return (
      <TriggerDataProvider value={dataAttributes}>
        <MotionTrigger
          ref={ref}
          className={triggerClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
          isDisabled={isDisabled || isOtherSubMenuOpen}
          onLayout={handleLayout}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...props}
          {...dataAttributes}
        >
          {children}
        </MotionTrigger>
      </TriggerDataProvider>
    );
  }
);

// --------------------------------------------------

const SubMenuTriggerIndicator = forwardRef<
  ViewRef,
  SubMenuTriggerIndicatorProps
>(({ children, className, iconProps, animation, style, ...restProps }, ref) => {
  const { isOpen, isDisabled } = useSubMenu();

  // The trigger's state; outside a trigger, the sub-menu's own
  const triggerData = useTriggerData();
  const dataAttributes =
    triggerData ??
    toDataAttributes({ open: isOpen, pressed: false, disabled: isDisabled });

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  // Only the default chevron turns: custom children (an icon that swaps
  // between states) are left alone, as in v1
  const hasChevron = !children;

  const indicatorClassName = subMenuClassNames.triggerIndicator({
    hasChevron,
    className,
  });

  const transition = useMotionTransition({
    animation,
    defaults: TRIGGER_INDICATOR_MOTION,
    isAllAnimationsDisabled,
  });

  // The chevron points toward the reading direction: mirrored in RTL. The
  // mirror stays in every state's transform, before the turn from className.
  const isRTL = useIsRTL();
  const motionLayer = useMemo<MotionLayer>(
    () =>
      hasChevron
        ? {
            transition,
            resolve: () => ({ transform: [{ scaleX: isRTL ? -1 : 1 }] }),
          }
        : { transition },
    [transition, hasChevron, isRTL]
  );

  return (
    <MotionTriggerIndicator
      ref={ref}
      className={indicatorClassName}
      style={style}
      motionLayer={motionLayer}
      {...restProps}
      {...dataAttributes}
    >
      {children ?? (
        <StyledChevronRightIcon
          size={iconProps?.size}
          defaultSize={DEFAULT_INDICATOR_ICON_SIZE}
          className={iconProps?.className}
          color={iconProps?.color}
          colorClassName={subMenuClassNames.triggerIndicatorIcon({
            className: iconProps?.colorClassName,
          })}
          {...dataAttributes}
        />
      )}
    </MotionTriggerIndicator>
  );
});

// --------------------------------------------------

const SubMenuContent = forwardRef<
  SubMenuPrimitivesTypes.ContentRef,
  SubMenuContentProps
>(
  (
    { children, className, style, animation, onLayout: onLayoutProp, ...props },
    ref
  ) => {
    const { isOpen } = useSubMenu();
    const { setContentHeight } = useSubMenuMeasurements();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const contentClassName = subMenuClassNames.content({ className });

    const transition = useMotionTransition({
      animation,
      defaults: CONTENT_MOTION,
      isAllAnimationsDisabled,
    });

    // Sits below the trigger and the root's padding, shared by the root
    const motionLayer = useMemo<MotionLayer>(
      () => ({
        transition,
        resolve: (_current, shared) => ({
          style: { top: toNumber(shared.contentTop) },
        }),
      }),
      [transition]
    );

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        setContentHeight(toPixelGrid(event.nativeEvent.layout.height));
        onLayoutProp?.(event);
      },
      [setContentHeight, onLayoutProp]
    );

    return (
      <MotionContent
        ref={ref}
        className={contentClassName}
        style={resolvePressableStyle(style, false)}
        motionLayer={motionLayer}
        pointerEvents={isOpen ? 'auto' : 'none'}
        onLayout={handleLayout}
        forceMount
        {...props}
        {...toDataAttributes({ open: isOpen })}
      >
        {children}
      </MotionContent>
    );
  }
);

// --------------------------------------------------

SubMenuRoot.displayName = DISPLAY_NAME.ROOT;
SubMenuBackground.displayName = DISPLAY_NAME.BACKGROUND;
SubMenuTrigger.displayName = DISPLAY_NAME.TRIGGER;
SubMenuTriggerIndicator.displayName = DISPLAY_NAME.TRIGGER_INDICATOR;
SubMenuContent.displayName = DISPLAY_NAME.CONTENT;

// --------------------------------------------------

/**
 * Compound SubMenu component with sub-components.
 *
 * @component SubMenu - Root container that manages open/close state and
 * provides animation settings context to children.
 *
 * @component SubMenu.Background - Absolute-fill background container behind
 * the open sub-menu surface, painting the surface coat and, with no children,
 * the layer chosen by the active library theme (glass theme renders a blur
 * layer). Accepts children to host custom content such as gradients with the
 * container's positioning and clipping applied. Replaceable via the
 * `background` prop on SubMenu.
 *
 * @component SubMenu.Trigger - Pressable item that toggles the submenu,
 * styled like a menu item. It carries `data-open`, `data-pressed` and
 * `data-disabled`; its indicator carries them too.
 *
 * @component SubMenu.TriggerIndicator - Animated indicator (default: chevron-right)
 * that rotates when the submenu opens/closes. Place inside SubMenu.Trigger.
 *
 * @component SubMenu.Content - Absolutely positioned content that animates
 * its height when the submenu opens/closes.
 */
const SubMenu = Object.assign(SubMenuRoot, {
  Background: SubMenuBackground,
  Trigger: SubMenuTrigger,
  TriggerIndicator: SubMenuTriggerIndicator,
  Content: SubMenuContent,
});

export { useSubMenu };
export default SubMenu;
