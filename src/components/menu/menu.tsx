import {
  createContext,
  forwardRef,
  useContext,
  useMemo,
  type ReactNode,
  type Ref,
} from 'react';
import type { GestureResponderEvent, ViewStyle } from 'react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import {
  CheckIcon,
  HeroText,
  ThemeBackground,
} from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import {
  omitPositionerProps,
  PopupAnchoredContent,
  PopupDialogContent,
  PopupOverlay,
  PopupPortal,
  PopupRootProviders,
  PopupTrigger,
  usePopupState,
  usePopupSwipeValues,
} from '../../helpers/internal/popup';
import { useSignal } from '../../helpers/internal/store';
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
import type { PopupPositionerOptions } from '../../primitives/popup';
import * as PopupPrimitives from '../../primitives/popup';
import { CloseButton } from '../close-button';
import {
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
  MenuContentDialogProps,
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
  MenuRootRef,
  MenuTriggerProps,
} from './menu.types';

/** The content's own props, without the groups of the other presentations */
type MenuContentCardProps = Omit<
  MenuContentProps,
  'dialogProps' | 'bottomSheetProps' | 'presentation'
> & { ref?: Ref<ViewRef> };

/**
 * Items resolve `className` before Reanimated sees the style, so a change
 * of class between states (`data-pressed`) runs as a CSS transition.
 */
const MotionItem = createMotionComponent(MenuPrimitives.Item);

/**
 * The state of the menu this component is in: `isOpen`, `open()`,
 * `close()`, `toggle()`, and the side its content ended on.
 */
const useMenu = usePopupState;

/**
 * The swipe of the menu's content in the dialog presentation, as shared
 * values (`progress`, `isDragging`)
 */
const useMenuAnimation = usePopupSwipeValues;

const useMenuItem = MenuPrimitives.useItemContext;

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

function MenuRoot({
  ref,
  children,
  animation,
  ...props
}: MenuRootProps & { ref?: Ref<MenuRootRef> }) {
  return (
    <PopupRootProviders animation={animation}>
      <PopupPrimitives.Root ref={ref} {...props}>
        {children}
      </PopupPrimitives.Root>
    </PopupRootProviders>
  );
}

// --------------------------------------------------

function MenuTrigger({ className, ...props }: MenuTriggerProps) {
  const triggerClassName = menuClassNames.trigger({
    isStandalone: !props.render,
    className,
  });

  return <PopupTrigger className={triggerClassName} {...props} />;
}

// --------------------------------------------------

function MenuPortal({ className, ...props }: MenuPortalProps) {
  const store = PopupPrimitives.usePopupStore();
  const presentation = useSignal(store.config, (config) => config.presentation);

  const portalClassName = menuClassNames.portal({
    isDialog: presentation === 'dialog',
    className,
  });

  return <PopupPortal className={portalClassName} {...props} />;
}

// --------------------------------------------------

function MenuOverlay({ className, ...props }: MenuOverlayProps) {
  const overlayClassName = menuClassNames.overlay({ className });

  return <PopupOverlay className={overlayClassName} {...props} />;
}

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

/**
 * The list area of a menu card. When the card is limited to the room on
 * screen, the items scroll inside it; a press on an item while the
 * keyboard is up selects it.
 */
export function MenuScrollArea({
  isScrollable,
  children,
}: {
  isScrollable: boolean;
  children: React.ReactNode;
}) {
  if (!isScrollable) {
    return <>{children}</>;
  }

  return (
    <ScrollView
      alwaysBounceVertical={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

// --------------------------------------------------

function MenuContentPopover({
  ref,
  placement = 'bottom',
  align = 'center',
  offset = DEFAULT_OFFSET,
  alignOffset = DEFAULT_ALIGN_OFFSET,
  insets: insetsProp,
  className,
  children,
  background,
  isScrollable = true,
  ...props
}: MenuContentCardProps) {
  const safeAreaInsets = useSafeAreaInsets();

  const insets = useMemo(
    () =>
      insetsProp ?? {
        top: DEFAULT_INSETS.top + safeAreaInsets.top,
        bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
        left: DEFAULT_INSETS.left + safeAreaInsets.left,
        right: DEFAULT_INSETS.right + safeAreaInsets.right,
      },
    [insetsProp, safeAreaInsets]
  );

  const contentClassName = menuClassNames.content({ className });

  /**
   * Background layer rendered behind the menu content. `undefined` falls
   * back to the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <MenuContentBackground /> : background;

  return (
    <PopupAnchoredContent
      ref={ref}
      role="menu"
      placement={placement}
      align={align}
      offset={offset}
      alignOffset={alignOffset}
      insets={insets}
      className={contentClassName}
      base={menuStyleSheet.borderCurve}
      dimWhenNested
      {...props}
    >
      {backgroundElement}
      <MenuScrollArea isScrollable={isScrollable}>{children}</MenuScrollArea>
    </PopupAnchoredContent>
  );
}

// --------------------------------------------------

function MenuContentDialog({
  className,
  children,
  background,
  isScrollable = true,
  ...props
}: Omit<MenuContentCardProps, keyof PopupPositionerOptions> &
  MenuContentDialogProps) {
  const contentClassName = menuClassNames.content({ className });

  const backgroundElement =
    background === undefined ? <MenuContentBackground /> : background;

  return (
    <PopupDialogContent
      role="menu"
      className={contentClassName}
      base={menuStyleSheet.borderCurve}
      {...props}
    >
      {backgroundElement}
      <MenuScrollArea isScrollable={isScrollable}>{children}</MenuScrollArea>
    </PopupDialogContent>
  );
}

// --------------------------------------------------

function MenuContentBottomSheet({
  children,
  contentContainerClassName: contentContainerClassNameProp,
  ...props
}: MenuContentBottomSheetProps & { children?: ReactNode }) {
  const { isOpen, onOpenChange } = useMenu();

  const contentContainerClassName = menuClassNames.contentBottomSheet({
    className: contentContainerClassNameProp,
  });

  return (
    <PopupSheetContent
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      contentContainerClassName={contentContainerClassName}
      {...props}
    >
      {children}
    </PopupSheetContent>
  );
}

// --------------------------------------------------

/**
 * The content, as the presentation set on `Menu` shows it. Its own props
 * are those of the popover presentation; `dialogProps` and `bottomSheetProps`
 * hold what only the other two take.
 */
function MenuContent({
  dialogProps,
  bottomSheetProps,
  presentation: _presentation,
  ...props
}: MenuContentProps & { ref?: Ref<ViewRef> }) {
  const store = PopupPrimitives.usePopupStore();
  const presentation = useSignal(store.config, (config) => config.presentation);

  if (presentation === 'bottom-sheet') {
    return (
      <MenuContentBottomSheet {...bottomSheetProps}>
        {props.children}
      </MenuContentBottomSheet>
    );
  }

  if (presentation === 'dialog') {
    return (
      <MenuContentDialog {...omitPositionerProps(props)} {...dialogProps} />
    );
  }

  return <MenuContentPopover {...props} />;
}

// --------------------------------------------------

function MenuClose({
  ref,
  onPress: onPressProp,
  ...props
}: MenuCloseProps & { ref?: Ref<PressableRef> }) {
  const store = PopupPrimitives.usePopupStore();

  const onPress = (event: GestureResponderEvent) => {
    // From a sub-menu card too, the whole menu closes
    store.root.close();
    if (typeof onPressProp === 'function') {
      onPressProp(event);
    }
  };

  return <CloseButton ref={ref} onPress={onPress} {...props} />;
}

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
    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const itemClassName = menuClassNames.item({
      variant,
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
 * @component Menu.Overlay - Optional backdrop, visual only: the menu closes on an
 * outside press with or without it.
 *
 * @component Menu.Content - The menu card, in one of three presentations: anchored to
 * the trigger (kept on screen and above the keyboard), a centered dialog, or a bottom sheet.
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
