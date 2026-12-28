import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  AnimationCurve,
  View,
  useRootContext,
  useSafeAreaInsets,
  type ViewRef,
} from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { Portal, usePortalBackHandler } from 'heroui-nitro-teleport';
import { useCSSVariable } from 'uniwind';
import { HeroText } from '../../helpers/internal/components';
import { useThemeShadow, useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import { CloseButton } from '../close-button';
import {
  CONTENT_HIDDEN_SCALE,
  DEFAULT_ALIGN_OFFSET,
  DEFAULT_INSET,
  DEFAULT_OFFSET,
  DISPLAY_NAME,
  ENTER_DURATION,
  EXIT_DURATION,
  MAX_TRANSLATE_DISTANCE,
} from './popover.constants';
import { popoverClassNames } from './popover.styles';
import type {
  PopoverArrowProps,
  PopoverCloseProps,
  PopoverContentContextValue,
  PopoverContentProps,
  PopoverContextValue,
  PopoverDescriptionProps,
  PopoverOverlayProps,
  PopoverPortalProps,
  PopoverRect,
  PopoverRootProps,
  PopoverTitleProps,
  PopoverTriggerProps,
} from './popover.types';
import { getContentPosition, getEnterTranslation, getMaxContentHeight } from './popover.utils';

const PopoverContext = createContext<PopoverContextValue | undefined>(undefined);

/** The enclosing Popover's state. Throws outside one. */
export function usePopover() {
  const context = useContext(PopoverContext);
  if (!context) throw new Error('Popover compound components must be rendered inside Popover');
  return context;
}

const PopoverContentContext = createContext<PopoverContentContextValue | undefined>(undefined);

/** The enclosing Popover.Content's placement and window rect (null until placed), if any. */
export function usePopoverContent() {
  return useContext(PopoverContentContext);
}

type ClassNameFn = (props: { className?: string }) => string;

/**
 * The base classes of the portal, overlay and content. Menu reuses the popover parts with its
 * own `menu__*` classes by providing this.
 */
export const PopupClassNamesContext = createContext<{
  portal: ClassNameFn;
  overlay: ClassNameFn;
  content: ClassNameFn;
}>(popoverClassNames);

// --------------------------------------------------

function PopoverRoot({ children, isOpen: controlledIsOpen, isDefaultOpen = false, onOpenChange }: PopoverRootProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(isDefaultOpen);
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const trigger = useRef<ViewRef>(null);
  const [triggerRect, setTriggerRect] = useState<PopoverRect | null>(null);

  // Present from opening until the content has animated out.
  const [isPresent, setPresent] = useState(isOpen);
  if (isOpen && !isPresent) setPresent(true);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const measureTrigger = () => {
    const view = trigger.current;
    if (!view) return;
    const { x, y, width, height } = view.getFrameInWindow();
    setTriggerRect({ x, y, width, height });
  };

  // Opened from outside (controlled or `isDefaultOpen`): measure the trigger once it is laid out.
  useLayoutEffect(() => {
    if (!isOpen || triggerRect) return undefined;
    let frame = 0;
    const tryMeasure = () => {
      if (trigger.current && trigger.current.getFrame().width > 0) measureTrigger();
      else frame = requestAnimationFrame(tryMeasure);
    };
    tryMeasure();
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, triggerRect]);

  return (
    <PopoverContext.Provider
      value={{
        isOpen,
        isPresent,
        onOpenChange: (next) => {
          if (next) measureTrigger();
          else setTriggerRect(null);
          setUncontrolledIsOpen(next);
          onOpenChange?.(next);
        },
        onExitComplete: () => {
          if (!isOpenRef.current) setPresent(false);
        },
        triggerRect,
        measureTrigger,
        trigger,
      }}
    >
      {children}
    </PopoverContext.Provider>
  );
}

// --------------------------------------------------

/** Opens the popover; the content is placed next to it. `render` puts the press on your element. */
function PopoverTrigger({ ref, render, isDisabled = false, ...rest }: PopoverTriggerProps) {
  const { isOpen, onOpenChange, trigger } = usePopover();
  const mergedRef = useMergedRef(trigger, ref);
  return (
    <Render.Pressable
      render={render}
      renderState={{ isOpen, isDisabled }}
      pressScale={false}
      {...rest}
      ref={mergedRef}
      isDisabled={isDisabled}
      onPress={() => onOpenChange(true)}
    />
  );
}

// --------------------------------------------------

/**
 * Renders the popover in a portal host, by default the full-window `root` one. It stays until
 * the content has animated out. Android Back closes the popover.
 */
function PopoverPortal({ children, className, style, layout, hostName = 'root' }: PopoverPortalProps) {
  const { isPresent } = usePopover();
  const classNames = useContext(PopupClassNamesContext);
  if (!isPresent) return null;
  return (
    <Portal hostName={hostName} className={classNames.portal({ className })} style={style} layout={layout}>
      <PopoverBackHandler />
      {children}
    </Portal>
  );
}

function PopoverBackHandler() {
  const { onOpenChange } = usePopover();
  usePortalBackHandler(() => {
    onOpenChange(false);
    return true;
  });
  return null;
}

// --------------------------------------------------

/** A full-window layer behind the content (transparent by default) that closes the popover. */
function PopoverOverlay({ render, className, closeOnPress = true, ...rest }: PopoverOverlayProps) {
  const { isOpen, onOpenChange } = usePopover();
  const ref = useRef<ViewRef>(null);
  const classNames = useContext(PopupClassNamesContext);

  useLayoutEffect(() => {
    const view = ref.current;
    if (!view) return;
    view.opacity = 0;
    view.animate(ENTER_DURATION, AnimationCurve.EaseOut, () => (view.opacity = 1)).startAnimation();
  }, []);
  useLayoutEffect(() => {
    const view = ref.current;
    if (isOpen || !view) return;
    view.animate(EXIT_DURATION, AnimationCurve.EaseIn, () => (view.opacity = 0)).startAnimation();
  }, [isOpen]);

  return (
    <Render.Pressable
      ref={ref}
      render={render}
      renderState={{ isOpen }}
      className={classNames.overlay({ className })}
      pressScale={false}
      isDisabled={!closeOnPress || !isOpen}
      onPress={() => onOpenChange(false)}
      {...rest}
    />
  );
}

// --------------------------------------------------

/**
 * The floating panel. It mounts hidden, is measured, placed next to the trigger with
 * heroui-native's collision rules, then fades, scales and slides in from the trigger.
 */
function PopoverContent({
  ref,
  children,
  placement = 'bottom',
  align = 'center',
  avoidCollisions = true,
  offset = DEFAULT_OFFSET,
  alignOffset = DEFAULT_ALIGN_OFFSET,
  width = 'content-fit',
  animation,
  render,
  className,
  style,
  layout,
  ...rest
}: PopoverContentProps) {
  const { isOpen, onExitComplete, triggerRect } = usePopover();
  const renderer = useContext(RendererContext);
  const controller = useRootContext();
  const safeArea = useSafeAreaInsets();
  const content = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(content, ref);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const classNames = useContext(PopupClassNamesContext);
  const overlayShadow = useThemeShadow('overlay');

  const isAnimated = animation !== false && animation !== 'disabled';

  // NitroUI has no onLayout: read the size after every layout pass.
  useLayoutEffect(() => {
    if (renderer === undefined) return undefined;
    const measure = () => {
      const view = content.current;
      if (!view) return;
      const frame = view.getFrame();
      if (frame.width === 0 || frame.height === 0) return;
      setSize((previous) =>
        previous && previous.width === frame.width && previous.height === frame.height
          ? previous
          : { width: frame.width, height: frame.height }
      );
    };
    measure();
    return renderer.addLayoutListener(measure);
  }, [renderer]);

  const window = controller.view.getFrame();
  const insets = {
    top: DEFAULT_INSET + safeArea.top,
    bottom: DEFAULT_INSET + safeArea.bottom,
    left: DEFAULT_INSET + safeArea.left,
    right: DEFAULT_INSET + safeArea.right,
  };
  const maxWidth = window.width - insets.left - insets.right;
  const fixedWidth =
    width === 'trigger' ? triggerRect?.width : width === 'full' ? maxWidth : typeof width === 'number' ? width : undefined;

  const position =
    size && triggerRect
      ? getContentPosition({
          placement,
          align,
          avoidCollisions,
          offset,
          alignOffset,
          trigger: triggerRect,
          content: size,
          window,
          insets,
        })
      : null;
  const isPlaced = position !== null;
  const maxHeight = triggerRect
    ? getMaxContentHeight({ placement, avoidCollisions, offset, trigger: triggerRect, window, insets })
    : undefined;

  // Hidden until placed, then in from the trigger's side.
  // The side actually used: it flips when only the opposite side has room.
  const resolvedPlacement = position?.placement ?? placement;
  const translation = getEnterTranslation(resolvedPlacement, offset, MAX_TRANSLATE_DISTANCE);
  useLayoutEffect(() => {
    const view = content.current;
    if (!view) return;
    if (!isPlaced) {
      view.opacity = 0;
      return;
    }
    if (!isAnimated) {
      view.opacity = 1;
      return;
    }
    view.setTranslation(translation.x, translation.y, 0);
    view.setScale(CONTENT_HIDDEN_SCALE, CONTENT_HIDDEN_SCALE, 1);
    view
      .animate(ENTER_DURATION, AnimationCurve.EaseOut, () => {
        view.opacity = 1;
        view.setTranslation(0, 0, 0);
        view.setScale(1, 1, 1);
      })
      .startAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaced]);

  useLayoutEffect(() => {
    const view = content.current;
    if (isOpen || !view) return;
    if (!isAnimated) {
      onExitComplete();
      return;
    }
    const exit = view.animate(EXIT_DURATION, AnimationCurve.EaseIn, () => {
      view.opacity = 0;
      view.setTranslation(translation.x, translation.y, 0);
    });
    exit.addCompletion(onExitComplete);
    exit.startAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const contentRect = position && size ? { x: position.left, y: position.top, ...size } : null;

  return (
    <PopoverContentContext.Provider value={{ placement: resolvedPlacement, contentRect }}>
      <Render.View
        ref={mergedRef}
        render={render}
        renderState={{ isOpen }}
        className={classNames.content({ className })}
        style={{ cornerCurve: 'continuous', boxShadow: overlayShadow, ...style }}
        layout={{
          maxWidth,
          ...layout,
          maxHeight: layout?.maxHeight ?? maxHeight,
          position: 'absolute',
          // Off screen until measured and placed.
          left: position?.left ?? 0,
          top: position?.top ?? window.height,
          ...(fixedWidth !== undefined ? { width: fixedWidth } : {}),
        }}
        isUserInteractionEnabled={isPlaced && isOpen}
        {...rest}
      >
        {children}
      </Render.View>
    </PopoverContentContext.Provider>
  );
}

// --------------------------------------------------

/**
 * Points at the trigger from the content's edge. heroui-native draws an SVG path; here it is a
 * rotated square clipped to the half outside the content, so fill and border match the panel.
 */
function PopoverArrow({
  className,
  style,
  width = 20,
  fill,
  stroke,
  strokeWidth = 1,
  placement: placementProp,
  ...rest
}: PopoverArrowProps) {
  const { triggerRect } = usePopover();
  const contentContext = useContext(PopoverContentContext);
  const overlay = useCSSVariable('--color-overlay');
  if (!contentContext || !triggerRect || !contentContext.contentRect) return null;

  const { contentRect } = contentContext;
  const placement = placementProp ?? contentContext.placement;
  const height = width / 2;
  const side = width / Math.SQRT2;
  const isVertical = placement === 'top' || placement === 'bottom';
  // Centered on the trigger, kept 12 pt from the content's corners.
  const along = isVertical
    ? Math.min(Math.max(12, triggerRect.x + triggerRect.width / 2 - contentRect.x - width / 2), contentRect.width - width - 12)
    : Math.min(Math.max(12, triggerRect.y + triggerRect.height / 2 - contentRect.y - width / 2), contentRect.height - width - 12);
  // Overlap the content's edge by the stroke so the arrow covers its border there.
  const outside = -height + strokeWidth;

  const wrapper =
    placement === 'bottom'
      ? { top: outside, left: along, width, height }
      : placement === 'top'
        ? { bottom: outside, left: along, width, height }
        : placement === 'right'
          ? { left: outside, top: along, width: height, height: width }
          : { right: outside, top: along, width: height, height: width };
  // The square's center sits on the wrapper's edge that touches the content.
  const square =
    placement === 'bottom'
      ? { left: (width - side) / 2, top: height - side / 2 }
      : placement === 'top'
        ? { left: (width - side) / 2, top: -side / 2 }
        : placement === 'right'
          ? { left: height - side / 2, top: (width - side) / 2 }
          : { left: -side / 2, top: (width - side) / 2 };

  return (
    <View
      className={popoverClassNames.arrow({ className })}
      layout={{ position: 'absolute', overflow: 'hidden', ...wrapper }}
      isUserInteractionEnabled={false}
      {...rest}
    >
      <View
        style={{
          rotate: 45,
          background: fill ?? (typeof overlay === 'string' ? overlay : undefined),
          borderColor: stroke,
          ...style,
        }}
        layout={{ position: 'absolute', width: side, height: side, borderWidth: stroke ? strokeWidth : 0, ...square }}
      />
    </View>
  );
}

// --------------------------------------------------

function PopoverClose({ onPress, ...rest }: PopoverCloseProps) {
  const { onOpenChange } = usePopover();
  return (
    <CloseButton
      onPress={() => {
        onOpenChange(false);
        onPress?.();
      }}
      {...rest}
    />
  );
}

function PopoverTitle({ className, ...rest }: PopoverTitleProps) {
  return <HeroText className={popoverClassNames.label({ className })} {...rest} />;
}

function PopoverDescription({ className, ...rest }: PopoverDescriptionProps) {
  return <HeroText className={popoverClassNames.description({ className })} {...rest} />;
}

// --------------------------------------------------

PopoverRoot.displayName = DISPLAY_NAME.ROOT;
PopoverTrigger.displayName = DISPLAY_NAME.TRIGGER;
PopoverPortal.displayName = DISPLAY_NAME.PORTAL;
PopoverOverlay.displayName = DISPLAY_NAME.OVERLAY;
PopoverContent.displayName = DISPLAY_NAME.CONTENT;
PopoverArrow.displayName = DISPLAY_NAME.ARROW;
PopoverClose.displayName = DISPLAY_NAME.CLOSE;
PopoverTitle.displayName = DISPLAY_NAME.TITLE;
PopoverDescription.displayName = DISPLAY_NAME.DESCRIPTION;

/**
 * Compound Popover component, heroui-native's floating popover on a native full-window layer.
 *
 * @component Popover - Open state (`isOpen` / `isDefaultOpen` / `onOpenChange`).
 * @component Popover.Trigger - Opens the popover; `render` puts the press on your element (e.g. a Button).
 * @component Popover.Portal - The full-window layer above the app.
 * @component Popover.Overlay - A transparent layer behind the content that closes the popover.
 * @component Popover.Content - The panel, placed next to the trigger (`placement`, `align`, `width`…).
 * @component Popover.Arrow - Points at the trigger.
 * @component Popover.Close - A CloseButton that closes the popover.
 * @component Popover.Title - The title.
 * @component Popover.Description - The description.
 */
const Popover = Object.assign(PopoverRoot, {
  Trigger: PopoverTrigger,
  Portal: PopoverPortal,
  Overlay: PopoverOverlay,
  Content: PopoverContent,
  Arrow: PopoverArrow,
  Close: PopoverClose,
  Title: PopoverTitle,
  Description: PopoverDescription,
});

export default Popover;
