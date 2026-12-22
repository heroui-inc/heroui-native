import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimationCurve, Image, View, type ViewRef } from 'nitro-ui-renderer';
import { Portal, usePortalBackHandler } from 'heroui-nitro-teleport';
import { useCSSVariable } from 'uniwind';
import chevronRight from '../../assets/chevron-right.svg';
import { useThemeShadow, toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { Render, usePress } from '../../primitives';
import { useMenu } from '../menu/menu.context';
import { usePopoverContent } from '../popover/popover';
import type { PopoverRect } from '../popover/popover.types';
import {
  DEFAULT_INDICATOR_ICON_SIZE,
  DEFAULT_ROTATION,
  DISPLAY_NAME,
  ENTER_DURATION,
  EXIT_DURATION,
  INDICATOR_SPRING_CONFIG,
  PANEL_OUTSET,
  PANEL_PADDING_HORIZONTAL,
  PANEL_PADDING_TOP,
} from './sub-menu.constants';
import { SubMenuContext, useSubMenu } from './sub-menu.context';
import { subMenuClassNames } from './sub-menu.styles';
import type {
  SubMenuContentProps,
  SubMenuRootProps,
  SubMenuTriggerIndicatorProps,
  SubMenuTriggerProps,
} from './sub-menu.types';

// --------------------------------------------------

/**
 * A menu row that opens more items. heroui-native grows the row in place over the items below;
 * NitroUI has no z-order, so the open sub-menu is drawn again as a panel in the root portal, over
 * the row and the rest of the menu. Pressing the menu around it closes the sub-menu; pressing
 * outside the menu closes the menu.
 */
function SubMenuRoot({
  children,
  isOpen: controlledIsOpen,
  isDefaultOpen = false,
  onOpenChange,
  isDisabled = false,
  animation,
  render,
  ...rest
}: SubMenuRootProps) {
  const id = useId();
  const menu = useMenu();
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(isDefaultOpen);
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const row = useRef<ViewRef>(null);
  const [rowRect, setRowRect] = useState<PopoverRect | null>(null);

  const setOpen = (next: boolean) => {
    if (next && row.current) {
      const { x, y, width, height } = row.current.getFrameInWindow();
      setRowRect({ x, y, width, height });
    }
    setUncontrolledIsOpen(next);
    onOpenChange?.(next);
  };

  // Tell the menu which sub-menu is open, and close when another one opens or the menu closes.
  const { openSubMenu, closeSubMenu, openSubMenuId } = menu;
  useEffect(() => {
    if (isOpen) openSubMenu(id);
    else closeSubMenu(id);
  }, [isOpen, id, openSubMenu, closeSubMenu]);
  useEffect(() => () => closeSubMenu(id), [id, closeSubMenu]);
  useEffect(() => {
    if (isOpen && ((openSubMenuId !== null && openSubMenuId !== id) || !menu.isOpen)) setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSubMenuId, menu.isOpen]);

  // Present from opening until the panel has faded out.
  const [isPresent, setPresent] = useState(isOpen);
  if (isOpen && !isPresent) setPresent(true);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const context = { id, isOpen, onOpenChange: setOpen, isDisabled, isInPanel: false };

  return (
    <SubMenuContext.Provider value={context}>
      <Render.View ref={row} render={render} renderState={{ isOpen, isDisabled }} {...rest}>
        {children}
      </Render.View>
      {isPresent && rowRect && (
        <Portal hostName="root">
          <SubMenuPanel
            rowRect={rowRect}
            isAnimated={animation !== false && animation !== 'disabled'}
            onExitComplete={() => {
              if (!isOpenRef.current) setPresent(false);
            }}
          >
            <SubMenuContext.Provider value={{ ...context, isInPanel: true }}>{children}</SubMenuContext.Provider>
          </SubMenuPanel>
        </Portal>
      )}
    </SubMenuContext.Provider>
  );
}

function SubMenuPanel({
  children,
  rowRect,
  isAnimated,
  onExitComplete,
}: {
  children: React.ReactNode;
  rowRect: PopoverRect;
  isAnimated: boolean;
  onExitComplete: () => void;
}) {
  const { isOpen, onOpenChange } = useSubMenu();
  const menu = useMenu();
  const menuRect = usePopoverContent()?.contentRect;
  const panel = useRef<ViewRef>(null);

  const overlayShadow = useThemeShadow('overlay');

  usePortalBackHandler(() => {
    if (!isOpen) return false;
    onOpenChange(false);
    return true;
  });

  useLayoutEffect(() => {
    const view = panel.current;
    if (!view) return;
    if (!isAnimated) {
      if (!isOpen) onExitComplete();
      return;
    }
    if (isOpen) {
      view.opacity = 0;
      view.animate(ENTER_DURATION, AnimationCurve.EaseOut, () => (view.opacity = 1)).startAnimation();
      return;
    }
    const exit = view.animate(EXIT_DURATION, AnimationCurve.EaseIn, () => (view.opacity = 0));
    exit.addCompletion(onExitComplete);
    exit.startAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const closeMenu = usePress({ onPress: () => menu.onOpenChange(false), scale: false });
  const closeSubMenu = usePress({ onPress: () => onOpenChange(false), scale: false });

  return (
    <>
      {/* Outside the menu: closes the menu. */}
      <View
        layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        gestureRecognizers={isOpen ? closeMenu : undefined}
      />
      {/* On the menu around the panel: closes the sub-menu. */}
      {menuRect && (
        <View
          layout={{ position: 'absolute', left: menuRect.x, top: menuRect.y, width: menuRect.width, height: menuRect.height }}
          gestureRecognizers={isOpen ? closeSubMenu : undefined}
        />
      )}
      <View
        ref={panel}
        className={subMenuClassNames.panel()}
        style={{ cornerCurve: 'continuous', boxShadow: overlayShadow }}
        layout={{
          position: 'absolute',
          left: rowRect.x - PANEL_OUTSET,
          top: rowRect.y - PANEL_OUTSET,
          width: rowRect.width + PANEL_OUTSET * 2,
          paddingTop: PANEL_PADDING_TOP,
          paddingLeft: PANEL_PADDING_HORIZONTAL,
          paddingRight: PANEL_PADDING_HORIZONTAL,
        }}
        isUserInteractionEnabled={isOpen}
      >
        {children}
      </View>
    </>
  );
}

// --------------------------------------------------

/** Toggles the sub-menu. Styled as a menu item row. */
function SubMenuTrigger({
  ref,
  children,
  className,
  style,
  isDisabled: isDisabledProp = false,
  textValue: _textValue,
  onPress,
  render,
  ...rest
}: SubMenuTriggerProps) {
  const { id, isOpen, onOpenChange, isDisabled: isSubMenuDisabled, isInPanel } = useSubMenu();
  const { openSubMenuId } = useMenu();
  const isOtherSubMenuOpen = openSubMenuId !== null && openSubMenuId !== id;
  const isDisabled = isDisabledProp || isSubMenuDisabled;

  return (
    <Render.Pressable
      ref={ref}
      render={render}
      renderState={{ isOpen, isDisabled }}
      className={subMenuClassNames.trigger({ isDisabled, isOtherSubMenuOpen, className })}
      style={{ cornerCurve: 'continuous', ...style }}
      isDisabled={isDisabled || isOtherSubMenuOpen || (isOpen && !isInPanel)}
      pressScale={false}
      onPress={() => {
        onOpenChange(!isOpen);
        onPress?.();
      }}
      {...rest}
    >
      {typeof children === 'function' ? null : children}
    </Render.Pressable>
  );
}

/** A chevron that turns 90° while the sub-menu is open. */
function SubMenuTriggerIndicator({ ref, children, className, iconProps, animation, ...rest }: SubMenuTriggerIndicatorProps) {
  const { isOpen, isInPanel } = useSubMenu();
  const indicator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(indicator, ref);
  const muted = useCSSVariable('--color-muted');

  const isAnimated = animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation.rotation : undefined;
  const [closed, open] = config?.value ?? DEFAULT_ROTATION;
  const spring = toNativeSpring({ ...INDICATOR_SPRING_CONFIG, ...config?.springConfig });
  const rotation = isOpen ? open : closed;

  // The panel's copy mounts open: it starts closed and turns, so the chevron reads as one.
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const view = indicator.current;
    if (!view || children) return;
    if (!isPlaced.current) {
      isPlaced.current = true;
      view.setRotation(isInPanel && isAnimated ? closed : rotation);
      if (!isInPanel || !isAnimated) return;
    }
    if (!isAnimated) {
      view.setRotation(rotation);
      return;
    }
    view.animateSpring(spring.duration, spring.dampingRatio, () => view.setRotation(rotation)).startAnimation();
  }, [rotation, isAnimated, isInPanel, closed, children, spring.duration, spring.dampingRatio]);

  const size = iconProps?.size ?? DEFAULT_INDICATOR_ICON_SIZE;
  const tintColor = iconProps?.color ?? (typeof muted === 'string' ? muted : undefined);

  return (
    <View ref={mergedRef} className={subMenuClassNames.triggerIndicator({ className })} {...rest}>
      {children ?? (
        <Image image={chevronRight} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />
      )}
    </View>
  );
}

/** The sub-menu's items, shown in the open panel under the trigger. */
function SubMenuContent({ className, children, render, ...rest }: SubMenuContentProps) {
  const { isOpen, isInPanel } = useSubMenu();
  if (!isInPanel) return null;
  return (
    <Render.View render={render} renderState={{ isOpen }} className={subMenuClassNames.content({ className })} {...rest}>
      {children}
    </Render.View>
  );
}

// --------------------------------------------------

SubMenuRoot.displayName = DISPLAY_NAME.ROOT;
SubMenuTrigger.displayName = DISPLAY_NAME.TRIGGER;
SubMenuTriggerIndicator.displayName = DISPLAY_NAME.TRIGGER_INDICATOR;
SubMenuContent.displayName = DISPLAY_NAME.CONTENT;

/**
 * Compound SubMenu component, used inside Menu.Content.
 *
 * @component SubMenu - Open state (`isOpen` / `isDefaultOpen` / `onOpenChange`); one open per menu.
 * @component SubMenu.Trigger - The row that toggles the sub-menu.
 * @component SubMenu.TriggerIndicator - A chevron that turns while open.
 * @component SubMenu.Content - The items, shown under the trigger while open.
 */
const SubMenu = Object.assign(SubMenuRoot, {
  Trigger: SubMenuTrigger,
  TriggerIndicator: SubMenuTriggerIndicator,
  Content: SubMenuContent,
});

export { useSubMenu };
export default SubMenu;
