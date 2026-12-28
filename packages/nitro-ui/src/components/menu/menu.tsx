import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { AnimationCurve, Image, View, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import check from '../../assets/check.svg';
import { HeroText } from '../../helpers/internal/components';
import { useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import Popover, { PopupClassNamesContext } from '../popover/popover';
import { SubMenuContext } from '../sub-menu/sub-menu.context';
import {
  CONTENT_SUB_MENU_SCALE,
  DISPLAY_NAME,
  ITEM_PRESS_DURATION,
  ITEM_PRESSED_SCALE,
} from './menu.constants';
import { MenuContext, MenuGroupContext, MenuItemContext, useMenu, useMenuItem } from './menu.context';
import { menuClassNames } from './menu.styles';
import type {
  MenuCloseProps,
  MenuContentProps,
  MenuGroupProps,
  MenuItemDescriptionProps,
  MenuItemIndicatorProps,
  MenuItemProps,
  MenuItemTitleProps,
  MenuKey,
  MenuLabelProps,
  MenuOverlayProps,
  MenuPortalProps,
  MenuRootProps,
  MenuTriggerProps,
} from './menu.types';

// --------------------------------------------------

/** A Popover with `menu__*` classes, plus which sub-menu (if any) is open. */
function MenuRoot({ children, ...rest }: MenuRootProps) {
  const [openSubMenuId, setOpenSubMenuId] = useState<string | null>(null);
  return (
    <Popover {...rest}>
      <PopupClassNamesContext.Provider value={menuClassNames}>
        <MenuContext.Provider
          value={{
            openSubMenuId,
            openSubMenu: setOpenSubMenuId,
            closeSubMenu: (id) => setOpenSubMenuId((previous) => (previous === id ? null : previous)),
          }}
        >
          {children}
        </MenuContext.Provider>
      </PopupClassNamesContext.Provider>
    </Popover>
  );
}

function MenuTrigger(props: MenuTriggerProps) {
  return <Popover.Trigger {...props} />;
}

function MenuPortal(props: MenuPortalProps) {
  return <Popover.Portal {...props} />;
}

function MenuOverlay(props: MenuOverlayProps) {
  return <Popover.Overlay {...props} />;
}

function MenuClose(props: MenuCloseProps) {
  return <Popover.Close {...props} />;
}

// --------------------------------------------------

/**
 * The floating panel (Popover.Content). While a sub-menu is open it drops its shadow and
 * shrinks a little behind it.
 */
function MenuContent({ ref, style, ...rest }: MenuContentProps) {
  const { openSubMenuId } = useMenu();
  const isSubMenuOpen = openSubMenuId !== null;
  const content = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(content, ref);

  const hasRendered = useRef(false);
  useLayoutEffect(() => {
    const view = content.current;
    if (!hasRendered.current || !view) {
      hasRendered.current = true;
      return;
    }
    const scale = isSubMenuOpen ? CONTENT_SUB_MENU_SCALE : 1;
    view.animateSpring(0.4, 1, () => view.setScale(scale, scale, 1)).startAnimation();
  }, [isSubMenuOpen]);

  return <Popover.Content ref={mergedRef} style={isSubMenuOpen ? { boxShadow: undefined, ...style } : style} {...rest} />;
}

// --------------------------------------------------

function MenuLabel({ className, ...rest }: MenuLabelProps) {
  return <HeroText className={menuClassNames.label({ className })} {...rest} />;
}

/** Gives its items a selection mode (`none`, `single`, `multiple`) and shared selection state. */
function MenuGroup({
  children,
  selectionMode = 'none',
  selectedKeys: selectedKeysProp,
  defaultSelectedKeys,
  onSelectionChange,
  disabledKeys,
  isDisabled = false,
  shouldCloseOnSelect,
  disallowEmptySelection = false,
  render,
  ...rest
}: MenuGroupProps) {
  const [uncontrolledKeys, setUncontrolledKeys] = useState(() => new Set<MenuKey>(defaultSelectedKeys ?? []));
  const selectedKeys = selectedKeysProp !== undefined ? new Set(selectedKeysProp) : uncontrolledKeys;

  return (
    <MenuGroupContext.Provider
      value={{
        selectionMode,
        selectedKeys,
        onSelectionChange: (keys) => {
          setUncontrolledKeys(keys);
          onSelectionChange?.(keys);
        },
        disabledKeys: new Set(disabledKeys ?? []),
        isDisabled,
        shouldCloseOnSelect,
        disallowEmptySelection,
      }}
    >
      <Render.View render={render} renderState={{ isDisabled }} {...rest}>
        {children}
      </Render.View>
    </MenuGroupContext.Provider>
  );
}

// --------------------------------------------------

/**
 * A pressable row. Inside a Group it selects by `id`; on its own `isSelected` /
 * `onSelectedChange` make it checkable. Pressing closes the menu unless told otherwise.
 */
function MenuItem({
  ref,
  children,
  className,
  style,
  id,
  isDisabled: isDisabledProp = false,
  shouldCloseOnSelect,
  isSelected: isSelectedProp,
  onSelectedChange,
  onPress,
  variant = 'default',
  animation,
  render,
  ...rest
}: MenuItemProps) {
  const { onOpenChange, openSubMenuId } = useMenu();
  const group = useContext(MenuGroupContext);
  const isInsideSubMenu = useContext(SubMenuContext) !== undefined;
  const highlight = useRef<ViewRef>(null);

  if (group && id === undefined) throw new Error('Menu.Item requires an `id` prop when used inside Menu.Group');

  const isDisabled = group
    ? group.isDisabled || isDisabledProp || (id !== undefined && group.disabledKeys.has(id))
    : isDisabledProp;
  const isSelected = group ? id !== undefined && group.selectedKeys.has(id) : (isSelectedProp ?? false);
  const closesOnSelect = shouldCloseOnSelect ?? group?.shouldCloseOnSelect ?? group?.selectionMode !== 'multiple';
  // Items behind an open sub-menu fade out and stop taking presses.
  const isOutsideSubMenuOnOpen = openSubMenuId !== null && !isInsideSubMenu;
  const isAnimated = animation !== false && animation !== 'disabled';

  const fadeHighlight = (opacity: number) => {
    const view = highlight.current;
    if (!view) return;
    view.animate(ITEM_PRESS_DURATION, AnimationCurve.EaseOut, () => (view.opacity = opacity)).startAnimation();
  };

  const handlePress = () => {
    if (group && id !== undefined) {
      if (group.selectionMode === 'single') {
        if (!(isSelected && group.disallowEmptySelection)) {
          group.onSelectionChange(isSelected ? new Set() : new Set([id]));
        }
      } else if (group.selectionMode === 'multiple') {
        const keys = new Set(group.selectedKeys);
        if (isSelected) keys.delete(id);
        else keys.add(id);
        group.onSelectionChange(keys);
      }
    } else {
      onSelectedChange?.(!isSelected);
    }
    onPress?.();
    if (closesOnSelect) onOpenChange(false);
  };

  const content =
    typeof children === 'function' ? (
      children({ isSelected, isDisabled, variant })
    ) : typeof children === 'string' ? (
      <MenuItemTitle>{children}</MenuItemTitle>
    ) : (
      children
    );

  return (
    <MenuItemContext.Provider value={{ id, isSelected, isDisabled, variant }}>
      <Render.Pressable
        ref={ref}
        render={render}
        renderState={{ isSelected, isDisabled }}
        className={menuClassNames.item({ isDisabled, isOutsideSubMenuOnOpen, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        isDisabled={isDisabled || isOutsideSubMenuOnOpen}
        // Items inside a sub-menu only highlight, like heroui-native.
        pressScale={isAnimated && !isInsideSubMenu ? ITEM_PRESSED_SCALE : false}
        onPressIn={() => fadeHighlight(1)}
        onPressOut={() => fadeHighlight(0)}
        onPress={handlePress}
        {...rest}
      >
        <View
          ref={highlight}
          className={menuClassNames.itemHighlight({ variant })}
          style={{ opacity: 0, cornerCurve: 'continuous' }}
          isUserInteractionEnabled={false}
        />
        {content}
      </Render.Pressable>
    </MenuItemContext.Provider>
  );
}

function MenuItemTitle({ className, ...rest }: MenuItemTitleProps) {
  const { variant } = useMenuItem();
  return <HeroText className={menuClassNames.itemTitle({ variant, className })} {...rest} />;
}

function MenuItemDescription({ className, ...rest }: MenuItemDescriptionProps) {
  return <HeroText className={menuClassNames.itemDescription({ className })} {...rest} />;
}

/** A checkmark (or dot) shown while the item is selected. */
function MenuItemIndicator({
  className,
  children,
  variant = 'checkmark',
  iconProps,
  forceMount = true,
  ...rest
}: MenuItemIndicatorProps) {
  const { isSelected } = useMenuItem();
  const muted = useCSSVariable('--color-muted');
  if (!forceMount && !isSelected) return null;

  const size = iconProps?.size ?? (variant === 'dot' ? 8 : 16);
  const color = iconProps?.color ?? (typeof muted === 'string' ? muted : undefined);
  const icon =
    variant === 'dot' ? (
      <View layout={{ width: size, height: size }} style={{ cornerRadius: size / 2, background: color }} />
    ) : (
      <Image image={check} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor: color }} />
    );

  return (
    <View className={menuClassNames.itemIndicator({ className })} {...rest}>
      {isSelected && (children ?? icon)}
    </View>
  );
}

// --------------------------------------------------

MenuRoot.displayName = DISPLAY_NAME.ROOT;
MenuTrigger.displayName = DISPLAY_NAME.TRIGGER;
MenuPortal.displayName = DISPLAY_NAME.PORTAL;
MenuOverlay.displayName = DISPLAY_NAME.OVERLAY;
MenuContent.displayName = DISPLAY_NAME.CONTENT;
MenuClose.displayName = DISPLAY_NAME.CLOSE;
MenuLabel.displayName = DISPLAY_NAME.LABEL;
MenuGroup.displayName = DISPLAY_NAME.GROUP;
MenuItem.displayName = DISPLAY_NAME.ITEM;
MenuItemTitle.displayName = DISPLAY_NAME.ITEM_TITLE;
MenuItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
MenuItemIndicator.displayName = DISPLAY_NAME.ITEM_INDICATOR;

/**
 * Compound Menu component: a Popover of pressable, optionally selectable items.
 *
 * @component Menu - Open state (`isOpen` / `isDefaultOpen` / `onOpenChange`).
 * @component Menu.Trigger - Opens the menu; `render` puts the press on your element (e.g. a Button).
 * @component Menu.Portal - The full-window layer above the app. Android Back closes the menu.
 * @component Menu.Overlay - A transparent layer behind the content that closes the menu.
 * @component Menu.Content - The panel, placed next to the trigger (`placement`, `align`, `width`…).
 * @component Menu.Close - A CloseButton that closes the menu.
 * @component Menu.Label - A section heading.
 * @component Menu.Group - Selection for its items (`none`, `single`, `multiple`).
 * @component Menu.Item - A pressable row; closes the menu when pressed unless told otherwise.
 * @component Menu.ItemTitle - The item's label.
 * @component Menu.ItemDescription - Secondary text under the title.
 * @component Menu.ItemIndicator - A checkmark or dot shown while the item is selected.
 */
const Menu = Object.assign(MenuRoot, {
  Trigger: MenuTrigger,
  Portal: MenuPortal,
  Overlay: MenuOverlay,
  Content: MenuContent,
  Close: MenuClose,
  Label: MenuLabel,
  Group: MenuGroup,
  Item: MenuItem,
  ItemTitle: MenuItemTitle,
  ItemDescription: MenuItemDescription,
  ItemIndicator: MenuItemIndicator,
});

export { useMenu, useMenuItem };
export default Menu;
