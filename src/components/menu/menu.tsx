import {
  createContext,
  forwardRef,
  useContext,
  useMemo,
  useState,
} from 'react';
import type { GestureResponderEvent, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { cn } from '../../helpers/external/utils';
import {
  CheckIcon,
  HeroText,
  isFullWindow,
  OverlayLayer,
  ThemeBackground,
} from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  POPOVER_CONTENT_MOTION,
  usePopupOverlayAnimation,
  usePopupPopoverContentMotion,
  usePopupRootAnimation,
} from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import {
  childrenToString,
  resolveIconSize,
  toDataAttributes,
  type IconSizeProps,
} from '../../helpers/internal/utils';
import * as MenuPrimitives from '../../primitives/menu';
import * as MenuPrimitivesTypes from '../../primitives/menu/menu.types';
import { useIsInPortalScope } from '../../primitives/portal/portal';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
import { CloseButton } from '../close-button';
import { useSubMenu } from '../sub-menu';
import { MenuAnimationProvider, useMenuAnimation } from './menu.animation';
import {
  CONTENT_SUBMENU_MOTION,
  DEFAULT_ALIGN_OFFSET,
  DEFAULT_INSETS,
  DEFAULT_OFFSET,
  DISPLAY_NAME,
  ITEM_MOTION,
} from './menu.constants';
import { menuClassNames, menuStyleSheet } from './menu.styles';
import type {
  MenuCloseProps,
  MenuContentBackgroundProps,
  MenuContentBottomSheetProps,
  MenuContentContextValue,
  MenuContentPopoverProps,
  MenuContentProps,
  MenuGroupProps,
  MenuItemDescriptionProps,
  MenuItemIndicatorProps,
  MenuItemProps,
  MenuItemTitleProps,
  MenuLabelProps,
  MenuOverlayProps,
  MenuPortalProps,
  MenuRootProps,
  MenuTriggerProps,
} from './menu.types';

const AnimatedOverlay = Animated.createAnimatedComponent(
  MenuPrimitives.Overlay
);

const AnimatedContent = Animated.createAnimatedComponent(
  MenuPrimitives.Content
);

/**
 * These parts resolve `className` before Reanimated sees the style, so a
 * change of class between states (`data-ready`, `data-sub-menu-open`,
 * `data-pressed`) runs as a CSS transition.
 */
const MotionContent = createMotionComponent(MenuPrimitives.Content);

const MotionItem = createMotionComponent(MenuPrimitives.Item);

const useMenu = MenuPrimitives.useRootContext;
const useMenuItem = MenuPrimitives.useItemContext;

const MenuContentContext = createContext<MenuContentContextValue>({
  placement: undefined,
});

/**
 * An item's state as data attributes, shared with its title, description,
 * indicator and the indicator's default icon
 */
const ItemDataContext = createContext(
  toDataAttributes({ pressed: false, selected: false, disabled: false })
);

/**
 * The indicator's default dot, with its color as a prop. Its class reaches
 * it as `style`: `size-*` sizes it (`size` wins), `rounded-*` shapes it
 * (round by default), and the rest applies as is.
 */
function IndicatorDot({
  size,
  defaultSize = 8,
  color,
  style,
}: IconSizeProps & { color?: string }) {
  const { width, height } = resolveIconSize(size, style, defaultSize);
  const classRadius = (StyleSheet.flatten(style) as ViewStyle | undefined)
    ?.borderRadius;
  return (
    <View
      style={[
        style,
        {
          width,
          height,
          borderRadius:
            typeof classRadius === 'number'
              ? classRadius
              : Math.min(width, height) / 2,
          backgroundColor: color,
        },
      ]}
    />
  );
}

/** The indicator's icons take their color from a class (`colorClassName`) */
const StyledCheckIcon = withUniwind(CheckIcon);
const StyledIndicatorDot = withUniwind(IndicatorDot);

// --------------------------------------------------

const MenuRoot = forwardRef<MenuPrimitivesTypes.RootRef, MenuRootProps>(
  (
    {
      children,
      isOpen: isOpenProp,
      isDefaultOpen,
      onOpenChange: onOpenChangeProp,
      presentation = 'popover',
      animation,
      ...props
    },
    ref
  ) => {
    const { isAllAnimationsDisabled, progress, isDragging } =
      usePopupRootAnimation({
        animation,
      });

    const animationContextValue = useMemo(
      () => ({
        progress,
        isDragging,
      }),
      [progress, isDragging]
    );

    const animationSettingsContextValue = useMemo(
      () => ({
        isAllAnimationsDisabled,
      }),
      [isAllAnimationsDisabled]
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <MenuAnimationProvider value={animationContextValue}>
          <MenuPrimitives.Root
            ref={ref}
            presentation={presentation}
            isOpen={isOpenProp}
            isDefaultOpen={isDefaultOpen}
            onOpenChange={onOpenChangeProp}
            {...props}
          >
            {children}
          </MenuPrimitives.Root>
        </MenuAnimationProvider>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

const MenuTrigger = forwardRef<
  MenuPrimitivesTypes.TriggerRef,
  MenuTriggerProps
>((props, ref) => {
  const { isOpen, isDisabled: isRootDisabled } = useMenu();

  // The root disables every trigger, as in the primitive
  const isDisabled = Boolean(props.isDisabled || isRootDisabled);

  return (
    <MenuPrimitives.Trigger
      ref={ref}
      {...props}
      {...toDataAttributes({ open: isOpen, disabled: isDisabled })}
    />
  );
});

// --------------------------------------------------

const MenuPortal = ({
  className,
  children,
  hostName,
  fullWindow = false,
  ...props
}: MenuPortalProps) => {
  const { presentation } = useMenu();
  const isInPortalScope = useIsInPortalScope() && hostName === undefined;

  const portalClassName = menuClassNames.portal({ className });

  /**
   * The bottom sheet presents natively above everything, so it renders in
   * place: no portal and no overlay layer.
   */
  if (presentation === 'bottom-sheet') {
    return (
      <MenuPrimitives.Portal hostName={hostName} {...props}>
        {children}
      </MenuPrimitives.Portal>
    );
  }

  return (
    <MenuPrimitives.Portal
      hostName={hostName}
      inPlace={isFullWindow(fullWindow)}
      {...props}
    >
      <OverlayLayer fullWindow={fullWindow} isInPortalScope={isInPortalScope}>
        <View className={portalClassName} pointerEvents="box-none">
          {children}
        </View>
      </OverlayLayer>
    </MenuPrimitives.Portal>
  );
};

// --------------------------------------------------

const MenuOverlay = forwardRef<
  MenuPrimitivesTypes.OverlayRef,
  MenuOverlayProps
>(({ className, style, animation, ...props }, ref) => {
  const { isOpen, presentation } = useMenu();

  const overlayClassName = menuClassNames.overlay({ className });

  const { rContainerStyle, entering, exiting } = usePopupOverlayAnimation({
    animation,
  });

  // The opacity worklet runs on a view of its own, so the overlay's
  // className and `style` (an `opacity-*` class, the app's own worklet)
  // are never overridden
  const motionStyle = [StyleSheet.absoluteFill, rContainerStyle];

  // The bottom sheet dims the screen natively.
  if (presentation === 'bottom-sheet') {
    return null;
  }

  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
    >
      <Animated.View style={motionStyle} pointerEvents="box-none">
        <AnimatedOverlay
          ref={ref}
          className={overlayClassName}
          style={style}
          pointerEvents={isOpen ? 'auto' : 'none'}
          {...props}
        />
      </Animated.View>
    </Animated.View>
  );
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the menu
 * content. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
const MenuContentBackground = forwardRef<ViewRef, MenuContentBackgroundProps>(
  ({ className, ...props }, ref) => {
    const contentBackgroundClassName = menuClassNames.contentBackground({
      className,
    });

    return (
      <ThemeBackground
        ref={ref}
        className={contentBackgroundClassName}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const MenuContentPopover = forwardRef<
  MenuPrimitivesTypes.ContentRef,
  MenuContentPopoverProps
>(
  (
    {
      placement = 'bottom',
      align = 'center',
      avoidCollisions = true,
      offset = DEFAULT_OFFSET,
      alignOffset = DEFAULT_ALIGN_OFFSET,
      className,
      children,
      background,
      style,
      animation,
      ...props
    },
    ref
  ) => {
    const { contentLayout, isSubMenuOpen, openSubMenuId, closeSubMenu } =
      useMenu();

    const safeAreaInsets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    const isReady = Boolean(contentLayout?.y && contentLayout.y < screenHeight);

    const insets = {
      top: DEFAULT_INSETS.top + safeAreaInsets.top,
      bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
      left: DEFAULT_INSETS.left + safeAreaInsets.left,
      right: DEFAULT_INSETS.right + safeAreaInsets.right,
    };

    const contentClassName = menuClassNames.content({ className });

    /**
     * The content's `transform` runs the entrance, then the scale behind a
     * sub-menu. Like CSS, the timing follows the state it moves into: the
     * entrance's until a sub-menu has opened, the sub-menu spring after.
     */
    const [hasOpenedSubMenu, setHasOpenedSubMenu] = useState(false);
    if (isSubMenuOpen && !hasOpenedSubMenu) {
      setHasOpenedSubMenu(true);
    }

    const { motionLayer, isCustomEntering, entering, exiting, fadeExiting } =
      usePopupPopoverContentMotion({
        placement,
        offset,
        animation,
        isReady,
        defaults: hasOpenedSubMenu
          ? CONTENT_SUBMENU_MOTION
          : POPOVER_CONTENT_MOTION,
        base: menuStyleSheet.borderCurve,
        isEntrance: !hasOpenedSubMenu,
      });

    /** Closing with a sub-menu open fades the whole menu out at once */
    const contentExiting = isSubMenuOpen ? fadeExiting : exiting;

    /**
     * Background layer rendered behind the menu content. `undefined` falls
     * back to the theme-aware default; `null` removes the layer. The default
     * layer is suppressed while a sub-menu is open to avoid a stacked
     * double-blur seam under the sub-menu's own background layer.
     */
    const backgroundElement =
      background === undefined
        ? !isSubMenuOpen && <MenuContentBackground />
        : background;

    const subMenuBackdrop = isSubMenuOpen && (
      <Pressable
        className="absolute inset-0 z-40"
        onPress={() => {
          if (openSubMenuId !== null) {
            closeSubMenu(openSubMenuId);
          }
        }}
      />
    );

    // Single-mount path: the content subtree is rendered once and its CSS
    // entrance runs once it has been measured and positioned (`data-ready`).
    if (!isCustomEntering) {
      return (
        <MenuContentContext value={{ placement }}>
          {/* The wrapper must fill the portal: Android only dispatches native
              touches to children inside their parent's bounds, so a
              zero-height wrapper breaks native scrolling in the content. */}
          <Animated.View
            exiting={contentExiting}
            collapsable={false}
            style={menuStyleSheet.contentWrapper}
            pointerEvents="box-none"
          >
            <MotionContent
              ref={ref}
              placement={placement}
              align={align}
              avoidCollisions={avoidCollisions}
              offset={offset}
              alignOffset={alignOffset}
              insets={insets}
              collapsable={false}
              pointerEvents={isReady ? undefined : 'none'}
              className={contentClassName}
              style={style}
              motionLayer={motionLayer}
              {...props}
              {...toDataAttributes({
                ready: isReady,
                subMenuOpen: isSubMenuOpen,
              })}
            >
              {backgroundElement}
              {children}
              {subMenuBackdrop}
            </MotionContent>
          </Animated.View>
        </MenuContentContext>
      );
    }

    // Fallback path: a custom entering preset was provided, which must fire
    // on mount, so a hidden probe measures the content before the visible node
    // mounts and plays it. The preset lives on the wrapper, so it never shares
    // the content's transform (the scale behind a sub-menu).
    return (
      <MenuContentContext value={{ placement }}>
        {isReady && (
          <Animated.View
            entering={entering}
            exiting={contentExiting}
            collapsable={false}
            style={menuStyleSheet.contentWrapper}
            pointerEvents="box-none"
          >
            <MotionContent
              ref={ref}
              placement={placement}
              align={align}
              avoidCollisions={avoidCollisions}
              offset={offset}
              alignOffset={alignOffset}
              insets={insets}
              className={contentClassName}
              style={style}
              motionLayer={motionLayer}
              {...props}
              {...toDataAttributes({
                ready: true,
                subMenuOpen: isSubMenuOpen,
              })}
            >
              {backgroundElement}
              {children}
              {subMenuBackdrop}
            </MotionContent>
          </Animated.View>
        )}
        <AnimatedContent
          placement={placement}
          accessible={false}
          accessibilityElementsHidden={true}
          importantForAccessibility="no"
          pointerEvents="none"
          collapsable={false}
          align={align}
          avoidCollisions={avoidCollisions}
          offset={offset}
          alignOffset={alignOffset}
          insets={insets}
          className={cn(contentClassName, 'absolute opacity-0')}
          style={[menuStyleSheet.borderCurve, style]}
          {...props}
        >
          {children}
        </AnimatedContent>
      </MenuContentContext>
    );
  }
);

// --------------------------------------------------

const MenuContentBottomSheet = forwardRef<
  BottomSheetRef,
  MenuContentBottomSheetProps
>(
  (
    {
      children,
      presentation: _presentation,
      contentContainerClassName: contentContainerClassNameProp,
      ...props
    },
    ref
  ) => {
    const { isOpen, onOpenChange } = useMenu();

    const contentContainerClassName = menuClassNames.contentBottomSheet({
      className: contentContainerClassNameProp,
    });

    return (
      <PopupSheetContent
        ref={ref}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        contentContainerClassName={contentContainerClassName}
        {...props}
      >
        {children}
      </PopupSheetContent>
    );
  }
);

// --------------------------------------------------

const MenuContent = forwardRef<
  MenuPrimitivesTypes.ContentRef | BottomSheetRef,
  MenuContentProps
>((props, ref) => {
  const { presentation: contextPresentation } = useMenu();

  if (__DEV__) {
    if (props.presentation !== contextPresentation) {
      throw new Error(
        `Menu.Content presentation prop ("${props.presentation}") does not match Menu.Root presentation prop ("${contextPresentation}"). They must be the same.`
      );
    }
  }

  if (props.presentation === 'bottom-sheet') {
    return (
      <MenuContentBottomSheet
        ref={ref as React.Ref<BottomSheetRef>}
        {...(props as MenuContentBottomSheetProps)}
      />
    );
  }

  return (
    <MenuContentPopover
      ref={ref as React.Ref<MenuPrimitivesTypes.ContentRef>}
      {...(props as MenuContentPopoverProps)}
    />
  );
});

// --------------------------------------------------

const MenuClose = forwardRef<PressableRef, MenuCloseProps>((props, ref) => {
  const { onPress: onPressProp, ...restProps } = props;
  const { onOpenChange } = useMenu();

  const onPress = (ev: GestureResponderEvent) => {
    onOpenChange(false);
    if (typeof onPressProp === 'function') {
      onPressProp(ev);
    }
  };

  return <CloseButton ref={ref} onPress={onPress} {...restProps} />;
});

// --------------------------------------------------

const MenuLabel = forwardRef<TextRef, MenuLabelProps>(
  ({ className, children, ...props }, ref) => {
    const labelClassName = menuClassNames.label({ className });

    return (
      <MenuPrimitives.Label ref={ref} className={labelClassName} {...props}>
        {children}
      </MenuPrimitives.Label>
    );
  }
);

// --------------------------------------------------

const MenuGroup = forwardRef<MenuPrimitivesTypes.GroupRef, MenuGroupProps>(
  ({ className, children, ...props }, ref) => {
    const groupClassName = menuClassNames.group({ className });

    return (
      <MenuPrimitives.Group ref={ref} className={groupClassName} {...props}>
        {children}
      </MenuPrimitives.Group>
    );
  }
);

// --------------------------------------------------

const MenuItemComponent = forwardRef<
  MenuPrimitivesTypes.ItemRef,
  MenuItemProps
>(
  (
    {
      children,
      className,
      style,
      isDisabled = false,
      variant = 'default',
      animation,
      onPressIn,
      onPressOut,
      ...props
    },
    ref
  ) => {
    const { isSubMenuOpen } = useMenu();
    const subMenuContext = useSubMenu();
    const isInsideSubMenu = subMenuContext !== undefined;

    const isOutsideSubMenuOnOpen = isSubMenuOpen && !isInsideSubMenu;

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    // Items inside a sub-menu don't scale: the sub-menu is already lifted
    const itemClassName = menuClassNames.item({
      variant,
      hasPressScale: !isInsideSubMenu,
      isOutsideSubMenuOnOpen,
      className,
    });

    const transition = useMotionTransition({
      animation,
      defaults: ITEM_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ base: menuStyleSheet.borderCurve, transition }),
      [transition]
    );

    // The group's `isDisabled`, `disabledKeys` and `selectedKeys` count too
    const { isDisabled: isItemDisabled, isSelected } =
      MenuPrimitives.useItemState({
        id: props.id,
        isDisabled,
        isSelected: props.isSelected,
      });

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          pressed: isPressed,
          selected: isSelected,
          disabled: isItemDisabled,
        }),
      [isPressed, isSelected, isItemDisabled]
    );

    const resolvedChildren =
      typeof children === 'function'
        ? children({
            isSelected,
            isDisabled: isItemDisabled,
            isPressed,
            variant,
          })
        : children;

    const stringifiedChildren =
      typeof children !== 'function' ? childrenToString(children) : null;

    const content = stringifiedChildren ? (
      <MenuItemTitle>{stringifiedChildren}</MenuItemTitle>
    ) : (
      resolvedChildren
    );

    return (
      <ItemDataContext.Provider value={dataAttributes}>
        <MotionItem
          ref={ref}
          className={itemClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
          isDisabled={isDisabled}
          variant={variant}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...props}
          {...dataAttributes}
        >
          {content}
        </MotionItem>
      </ItemDataContext.Provider>
    );
  }
);

// --------------------------------------------------

const MenuItemTitle = forwardRef<TextRef, MenuItemTitleProps>(
  ({ className, children, ...props }, ref) => {
    const { variant } = useMenuItem();
    const dataAttributes = useContext(ItemDataContext);
    const itemTitleClassName = menuClassNames.itemTitle({ className, variant });

    return (
      <HeroText
        ref={ref}
        accessibilityRole="text"
        className={itemTitleClassName}
        {...props}
        {...dataAttributes}
      >
        {children}
      </HeroText>
    );
  }
);

// --------------------------------------------------

const MenuItemDescription = forwardRef<TextRef, MenuItemDescriptionProps>(
  ({ className, children, ...props }, ref) => {
    const dataAttributes = useContext(ItemDataContext);
    const itemDescriptionClassName = menuClassNames.itemDescription({
      className,
    });

    return (
      <HeroText
        ref={ref}
        accessibilityRole="summary"
        className={itemDescriptionClassName}
        {...props}
        {...dataAttributes}
      >
        {children}
      </HeroText>
    );
  }
);

// --------------------------------------------------

const MenuItemIndicator = forwardRef<
  MenuPrimitivesTypes.ItemIndicatorRef,
  MenuItemIndicatorProps
>(
  (
    {
      className,
      children,
      variant = 'checkmark',
      iconProps,
      forceMount = true,
      ...props
    },
    ref
  ) => {
    const { isSelected } = useMenuItem();
    const dataAttributes = useContext(ItemDataContext);

    const itemIndicatorClassName = menuClassNames.itemIndicator({ className });

    // The icon's color comes from a class, matched against the item's state
    const iconColorProps = {
      size: iconProps?.size,
      className: iconProps?.className,
      color: iconProps?.color,
      colorClassName: menuClassNames.itemIndicatorIcon({
        className: iconProps?.colorClassName,
      }),
      ...dataAttributes,
    };

    const defaultContent =
      variant === 'dot' ? (
        <StyledIndicatorDot defaultSize={8} {...iconColorProps} />
      ) : (
        <StyledCheckIcon defaultSize={16} {...iconColorProps} />
      );

    return (
      <MenuPrimitives.ItemIndicator
        ref={ref}
        className={itemIndicatorClassName}
        forceMount={forceMount}
        {...props}
        {...dataAttributes}
      >
        {isSelected && (children ?? defaultContent)}
      </MenuPrimitives.ItemIndicator>
    );
  }
);

// --------------------------------------------------

MenuRoot.displayName = DISPLAY_NAME.ROOT;
MenuTrigger.displayName = DISPLAY_NAME.TRIGGER;
MenuPortal.displayName = DISPLAY_NAME.PORTAL;
MenuOverlay.displayName = DISPLAY_NAME.OVERLAY;
MenuContent.displayName = DISPLAY_NAME.CONTENT;
MenuContentBackground.displayName = DISPLAY_NAME.CONTENT_BACKGROUND;
MenuClose.displayName = DISPLAY_NAME.CLOSE;
MenuGroup.displayName = DISPLAY_NAME.GROUP;
MenuLabel.displayName = DISPLAY_NAME.LABEL;
MenuItemComponent.displayName = DISPLAY_NAME.ITEM;
MenuItemTitle.displayName = DISPLAY_NAME.ITEM_TITLE;
MenuItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
MenuItemIndicator.displayName = DISPLAY_NAME.ITEM_INDICATOR;

/**
 * Compound Menu component with sub-components
 *
 * @component Menu - Main container that manages open/close state, positioning,
 * and provides context to child components.
 *
 * @component Menu.Trigger - Clickable element that toggles the menu visibility.
 *
 * @component Menu.Portal - Renders menu content in a portal layer above other content.
 *
 * @component Menu.Overlay - Optional background overlay to capture outside clicks.
 *
 * @component Menu.Content - Container for menu content with two presentation modes:
 * default floating popover with positioning and collision detection, or bottom sheet modal.
 *
 * @component Menu.ContentBackground - Absolute-fill background container behind
 * the menu content. With no children, the active library theme decides the content
 * (glass theme renders a blur layer). Accepts children to host custom content such
 * as gradients with the container's positioning and clipping applied. Replaceable
 * via the `background` prop on Menu.Content.
 *
 * @component Menu.Close - Close button for the menu.
 *
 * @component Menu.Group - Groups menu items with optional selection state (none, single, multiple).
 *
 * @component Menu.Label - Non-interactive section heading text within the menu.
 *
 * @component Menu.Item - Pressable menu item. Standalone or within a Group for selection.
 *
 * @component Menu.ItemTitle - Primary label text for a menu item.
 *
 * @component Menu.ItemDescription - Secondary description text for a menu item.
 *
 * @component Menu.ItemIndicator - Visual selection indicator (e.g. checkmark) for a menu item.
 */
const Menu = Object.assign(MenuRoot, {
  Trigger: MenuTrigger,
  Portal: MenuPortal,
  Overlay: MenuOverlay,
  Content: MenuContent,
  ContentBackground: MenuContentBackground,
  Close: MenuClose,
  Group: MenuGroup,
  Label: MenuLabel,
  Item: MenuItemComponent,
  ItemTitle: MenuItemTitle,
  ItemDescription: MenuItemDescription,
  ItemIndicator: MenuItemIndicator,
});

export { useMenu, useMenuAnimation, useMenuItem };
export default Menu;
