import {
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import {
  PopupAnchoredContent,
  PopupPortal,
  usePopupState,
} from '../../helpers/internal/popup';
import { useSignal } from '../../helpers/internal/store';
import type {
  PressableRef,
  RenderablePressableProps,
  ViewRef,
} from '../../helpers/internal/types';
import {
  createContext,
  toDataAttributes,
  type DataAttributes,
} from '../../helpers/internal/utils';
import * as PopupPrimitives from '../../primitives/popup';
import * as Render from '../../primitives/render';
import { MenuScrollArea } from '../menu/menu';
import { DEFAULT_INSETS } from '../menu/menu.constants';
import {
  CARD_HEADER_OFFSET,
  CONTENT_ENTER,
  CONTENT_EXIT,
  DEFAULT_INDICATOR_ICON_SIZE,
  DISPLAY_NAME,
  ROWS_MOTION,
  TRIGGER_INDICATOR_MOTION,
  TRIGGER_MOTION,
} from './sub-menu.constants';
import { subMenuClassNames, subMenuStyleSheet } from './sub-menu.styles';
import type {
  SubMenuBackgroundProps,
  SubMenuContentProps,
  SubMenuRootProps,
  SubMenuRootRef,
  SubMenuTriggerIndicatorProps,
  SubMenuTriggerProps,
} from './sub-menu.types';

// --------------------------------------------------

/**
 * These parts resolve `className` before Reanimated sees the style, so a
 * change of class between states (`data-open`, `data-pressed`) runs as a
 * CSS transition.
 */
const MotionRow = createMotionComponent(RowHost);

const MotionTriggerIndicator = createMotionComponent(View);

/** A row: a pressable, or the element given to `render` */
function RowHost(
  props: RenderablePressableProps & { ref?: Ref<PressableRef> }
) {
  const Component = props.render ? Render.Pressable : Pressable;
  return <Component {...props} />;
}

/**
 * The state of the sub-menu this component is in: `isOpen`, `open()`,
 * `close()`, `toggle()`.
 */
const useSubMenu = usePopupState;

/** The chevron takes its color from a class (`colorClassName`) */
const StyledChevronRightIcon = withUniwind(ChevronRightIcon);

type RowDataAttributes = DataAttributes<{
  open: boolean;
  pressed: boolean;
  disabled: boolean;
}>;

/** A row's state as data attributes, shared with its indicator */
const [RowDataProvider, useRowData] = createContext<RowDataAttributes>({
  name: 'SubMenuRowDataContext',
  strict: false,
});

/** The trigger's children, which the card repeats as its header */
const [SubMenuHeaderProvider, useSubMenuHeader] = createContext<{
  header: ReactNode;
  setHeader: (header: ReactNode) => void;
}>({
  name: 'SubMenuHeaderContext',
});

// --------------------------------------------------

function SubMenuRoot({
  ref,
  children,
  animation,
  ...props
}: SubMenuRootProps & { ref?: Ref<SubMenuRootRef> }) {
  // The menu (or the sub-menu card) this sub-menu sits in
  const parent = PopupPrimitives.usePopupStore();

  if (__DEV__) {
    if (parent.config.get().presentation !== 'popover') {
      throw new Error(
        'SubMenu works in the popover presentation only: its card opens over the menu card. Set presentation="popover" on Menu.'
      );
    }
  }

  const animationSettingsContext = useAnimationSettings();
  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  // Memoized: a new value would re-render every part that reads it
  const animationSettingsContextValue = useMemo(
    () => ({ ...animationSettingsContext, isAllAnimationsDisabled }),
    [animationSettingsContext, isAllAnimationsDisabled]
  );

  const [header, setHeader] = useState<ReactNode>(null);
  const headerContextValue = useMemo(() => ({ header, setHeader }), [header]);

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <SubMenuHeaderProvider value={headerContextValue}>
        <PopupPrimitives.Root
          ref={ref}
          presentation="popover"
          // A press beside every card closes the whole menu; a press on a
          // card further down goes back to it
          outsideClosesRoot
          {...props}
        >
          {children}
        </PopupPrimitives.Root>
      </SubMenuHeaderProvider>
    </AnimationSettingsProvider>
  );
}

// --------------------------------------------------

/**
 * Absolute-fill background container rendered behind the sub-menu card.
 * With no `children`, the active library theme decides the layer: `glass`
 * renders a `GlassView` blur; other themes render nothing. Pass `children`
 * to host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
function SubMenuBackground({
  ref,
  className,
  ...props
}: SubMenuBackgroundProps & { ref?: Ref<ViewRef> }) {
  const backgroundClassName = subMenuClassNames.background({ className });

  return (
    <ThemeBackground ref={ref} className={backgroundClassName} {...props} />
  );
}

// --------------------------------------------------

function SubMenuTrigger({
  ref,
  children,
  className,
  style,
  animation,
  textValue,
  isDisabled,
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: SubMenuTriggerProps) {
  const { setHeader } = useSubMenuHeader();

  // The row is the anchor of the card
  const trigger = PopupPrimitives.usePopupTrigger({
    ref: ref as Ref<PopupPrimitives.PopupTriggerRef> | undefined,
    onPress,
    isDisabled,
  });

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({
    onPressIn,
    onPressOut,
  });

  // The card shows the same row as its header
  useLayoutEffect(() => {
    setHeader(children);
  }, [setHeader, children]);

  const dataAttributes = useMemo(
    () =>
      toDataAttributes({
        open: trigger.isOpen,
        pressed: isPressed,
        disabled: trigger.isDisabled,
      }),
    [trigger.isOpen, isPressed, trigger.isDisabled]
  );

  const triggerClassName = subMenuClassNames.trigger({ className });

  const transition = useMotionTransition({
    animation,
    defaults: TRIGGER_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ base: subMenuStyleSheet.borderCurve, transition }),
    [transition]
  );

  return (
    <RowDataProvider value={dataAttributes}>
      <MotionRow
        {...trigger.props}
        role="menuitem"
        aria-valuetext={textValue}
        className={triggerClassName}
        style={resolvePressableStyle(style, isPressed)}
        motionLayer={motionLayer}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        {...props}
        {...dataAttributes}
      >
        {children}
      </MotionRow>
    </RowDataProvider>
  );
}

// --------------------------------------------------

function SubMenuTriggerIndicator({
  ref,
  children,
  className,
  iconProps,
  animation,
  style,
  ...restProps
}: SubMenuTriggerIndicatorProps & { ref?: Ref<ViewRef> }) {
  const { isOpen, isDisabled } = useSubMenu();

  // The row's state; outside a row, the sub-menu's own
  const rowData = useRowData();
  const dataAttributes =
    rowData ??
    toDataAttributes({ open: isOpen, pressed: false, disabled: isDisabled });

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  // Only the default chevron turns: custom children (an icon that swaps
  // between states) are left alone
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
}

// --------------------------------------------------

/**
 * The card's first row: the trigger row again, shown as open. A press on
 * it goes back to the menu behind.
 */
function SubMenuHeader({ children }: { children: ReactNode }) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({});

  // The row starts as the trigger row looked (closed) and opens with the
  // card, so its chevron turns as the card grows out of the row
  const isOpen = phase === 'open';
  const dataAttributes = useMemo(
    () =>
      toDataAttributes({ open: isOpen, pressed: isPressed, disabled: false }),
    [isOpen, isPressed]
  );

  const transition = useMotionTransition({
    animation: undefined,
    defaults: TRIGGER_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ base: subMenuStyleSheet.borderCurve, transition }),
    [transition]
  );

  return (
    <RowDataProvider value={dataAttributes}>
      <MotionRow
        role="button"
        accessibilityState={{ expanded: true }}
        className={subMenuClassNames.header()}
        motionLayer={motionLayer}
        onPress={store.close}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        {...dataAttributes}
      >
        {children}
      </MotionRow>
    </RowDataProvider>
  );
}

// --------------------------------------------------

const MotionRows = createMotionComponent(View);

/**
 * The card's rows below its first row. They fade in as the card opens, on
 * the surface the card has by then, and stay shown while it closes: the
 * card's own fade takes them along.
 */
function SubMenuRows({
  isAnimated,
  children,
}: {
  isAnimated: boolean;
  children: ReactNode;
}) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const transition = useMotionTransition({
    animation: isAnimated ? undefined : false,
    defaults: ROWS_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  return (
    <MotionRows
      className={subMenuClassNames.rows()}
      motionLayer={motionLayer}
      {...toDataAttributes({ open: phase === 'open' || phase === 'closing' })}
    >
      {children}
    </MotionRows>
  );
}

// --------------------------------------------------

function SubMenuContent({
  ref,
  children,
  className,
  animation,
  background,
  header: headerProp,
  isScrollable = true,
  dismissLabel,
  ...props
}: SubMenuContentProps) {
  const store = PopupPrimitives.usePopupStore();
  const parent = store.parent ?? store;
  const parentRect = useSignal(parent.contentRect);
  const safeAreaInsets = useSafeAreaInsets();
  const { header } = useSubMenuHeader();

  const insets = useMemo(
    () => ({
      top: DEFAULT_INSETS.top + safeAreaInsets.top,
      bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
      left: DEFAULT_INSETS.left + safeAreaInsets.left,
      right: DEFAULT_INSETS.right + safeAreaInsets.right,
    }),
    [safeAreaInsets]
  );

  const portalClassName = subMenuClassNames.portal();
  const contentClassName = subMenuClassNames.content({ className });

  /**
   * Background layer rendered behind the card. `undefined` falls back to
   * the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <SubMenuBackground /> : background;

  const headerContent = headerProp === undefined ? header : headerProp;

  return (
    <PopupPortal className={portalClassName} dismissLabel={dismissLabel}>
      <PopupAnchoredContent
        ref={ref}
        role="menu"
        overlap
        // The card takes the width and the horizontal position of the card
        // it opens from, and sits with its header over the trigger row
        offset={-CARD_HEADER_OFFSET}
        overlapX={parentRect?.x}
        width={parentRect?.width ?? 'content-fit'}
        insets={insets}
        className={contentClassName}
        animation={animation}
        base={subMenuStyleSheet.borderCurve}
        enterDefaults={CONTENT_ENTER}
        exitDefaults={CONTENT_EXIT}
        dimWhenNested
        {...props}
      >
        {backgroundElement}
        {headerContent === null ? null : (
          <SubMenuHeader>{headerContent}</SubMenuHeader>
        )}
        <SubMenuRows isAnimated={animation !== false}>
          <MenuScrollArea isScrollable={isScrollable}>
            {children}
          </MenuScrollArea>
        </SubMenuRows>
      </PopupAnchoredContent>
    </PopupPortal>
  );
}

// --------------------------------------------------

SubMenuRoot.displayName = DISPLAY_NAME.ROOT;
SubMenuBackground.displayName = DISPLAY_NAME.BACKGROUND;
SubMenuTrigger.displayName = DISPLAY_NAME.TRIGGER;
SubMenuTriggerIndicator.displayName = DISPLAY_NAME.TRIGGER_INDICATOR;
SubMenuContent.displayName = DISPLAY_NAME.CONTENT;

// --------------------------------------------------

/**
 * Compound SubMenu component with sub-components. A sub-menu opens as a
 * card on top of the menu: the menu behind steps back (smaller, dimmed),
 * and a sub-menu inside the card opens another card the same way, to any
 * depth.
 *
 * @component SubMenu - Root: the sub-menu's open state, and
 * `animation="disable-all"`.
 *
 * @component SubMenu.Trigger - Menu row that opens the card. It carries
 * `data-open`, `data-pressed` and `data-disabled`; its indicator carries
 * them too.
 *
 * @component SubMenu.TriggerIndicator - Indicator (default: a chevron that
 * turns when the card opens). Place inside SubMenu.Trigger.
 *
 * @component SubMenu.Content - The card. Its first row repeats the trigger
 * and goes back when pressed; a press on the menu behind goes back too,
 * and a press beside every card closes the menu.
 *
 * @component SubMenu.Background - Absolute-fill background container
 * behind the card, with the layer chosen by the library theme by default.
 * Replaceable via the `background` prop on SubMenu.Content.
 */
const SubMenu = Object.assign(SubMenuRoot, {
  Background: SubMenuBackground,
  Trigger: SubMenuTrigger,
  TriggerIndicator: SubMenuTriggerIndicator,
  Content: SubMenuContent,
});

export { useSubMenu };
export default SubMenu;
