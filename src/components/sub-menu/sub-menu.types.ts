import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionPressableStyle,
  MotionRootAnimation,
  MotionStyle,
} from '../../helpers/internal/motion';
import type * as SubMenuPrimitivesTypes from '../../primitives/sub-menu/sub-menu.types';

/**
 * Props for the SubMenu.Background sub-component.
 * Absolute-fill container behind the open sub-menu surface. It paints the
 * sub-menu surface coat (`--color-overlay`) and, when no `children` are
 * given, the active library theme decides the layer above it (e.g. a
 * frosted-glass blur layer when the theme is `glass`).
 */
export type SubMenuBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * What the root animates with tuned timing as it expands over the menu: its
 * height and the margins and padding it gains while open. Every other
 * visual property (its outline and shadow) animates on the base timing.
 */
export type SubMenuRootChannel =
  | 'height'
  | 'marginTop'
  | 'marginBottom'
  | 'marginLeft'
  | 'marginRight'
  | 'paddingLeft'
  | 'paddingRight'
  | 'paddingTop';

/**
 * Motion of the sub-menu root: its expansion over the menu when it opens
 * and its collapse back to the trigger row.
 * - `undefined`: default motion: a 355 ms spring with a hint of bounce
 * - `false`: it opens and closes at once
 * - `'disable-all'`: no motion for the sub-menu and its parts
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the expansion and every other animated property, plus
 *   per-property timings
 *
 * The open look (the margins over the menu edges, the padding around the
 * content) is a `data-[open=true]` class on the root, see `className`.
 *
 * @default { height, margins, padding: { duration: 355, bounce: 0.06 } }
 *
 * @example
 * <SubMenu animation={{ duration: 300, bounce: 0.2 }} />
 */
export type SubMenuRootAnimation = MotionRootAnimation<{
  /** SubMenu: the expansion to the content height; the margins and paddings around it move with it */
  height?: Motion | boolean;
}>;

export interface SubMenuRootProps
  extends Omit<SubMenuPrimitivesTypes.RootProps, 'style'> {
  /** The sub-menu content (trigger, content, and other menu items) */
  children?: ReactNode;
  /**
   * Classes for the expanding container. It carries `data-open`; its open
   * look (margins over the menu edges, padding around the content, outline
   * and shadow) is a `data-open` rule, so `data-[open=true]:*` classes
   * restyle it and animate.
   */
  className?: string;
  /** Raw override: wins over className and the container's own motion */
  style?: MotionStyle;
  /**
   * Background layer rendered behind the open sub-menu surface. It carries
   * the sub-menu surface itself, so the collapsed trigger row keeps the menu
   * surface it sits on.
   * - `undefined` (default): renders `SubMenu.Background` while the sub-menu
   *   is open (faded out on close), whose content above the surface coat is
   *   decided by the active library theme
   * - custom node: replaces the default layer entirely, mount and exit
   *   transition included (wrap content in `SubMenu.Background` to keep the
   *   absolute-fill, surface coat, and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
  /** How the sub-menu expands and collapses, see {@link SubMenuRootAnimation} */
  animation?: SubMenuRootAnimation;
}

/**
 * Motion of the trigger between states.
 * - `undefined`: default motion: its dim while another sub-menu is open,
 *   and any state class you add, animate on the base timing (200 ms,
 *   `ease-out`)
 * - `false`: the trigger changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @example
 * <SubMenu.Trigger animation={{ opacity: { duration: 120 } }} />
 */
export type SubMenuTriggerAnimation = MotionAnimation;

/**
 * Props for the SubMenu Trigger component.
 * Renders as a styled menu item with a chevron indicator.
 */
export interface SubMenuTriggerProps
  extends Omit<SubMenuPrimitivesTypes.TriggerProps, 'style'> {
  /**
   * Classes for the trigger. It carries `data-open`, `data-pressed` and
   * `data-disabled` (its own `isDisabled` or the sub-menu's); its indicator
   * carries them too. The disabled look is a `data-disabled` rule.
   *
   * @example
   * <SubMenu.Trigger className="rounded-2xl data-[pressed=true]:bg-default" />
   */
  className?: string;
  /**
   * Raw override: wins over className and the trigger's own motion. A
   * function of the pressed state is supported.
   */
  style?: MotionPressableStyle;
  /** How the trigger moves between states, see {@link SubMenuTriggerAnimation} */
  animation?: SubMenuTriggerAnimation;
  /** The trigger content (title, icons, etc.) */
  children?: ReactNode;
}

/**
 * Icon configuration for the SubMenu trigger indicator
 */
export interface SubMenuTriggerIndicatorIconProps {
  /**
   * Size of the icon
   * @default 16
   */
  size?: number;
  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-foreground`). The icon carries its trigger's `data-open`,
   * `data-pressed` and `data-disabled`, so a state class works too:
   * `data-[open=true]:accent-foreground`.
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * What the trigger indicator animates with tuned timing: the default
 * chevron's turn (`transform`).
 */
export type SubMenuTriggerIndicatorChannel = 'transform';

/**
 * Motion of the trigger indicator: the default chevron's turn when the
 * sub-menu opens and closes (`data-open`), and every other change you style
 * on it.
 * - `undefined`: default motion: a spring of 395 ms with a little damping
 * - `false`: the indicator changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { transform: { duration: 395, bounce: -0.1 } }
 */
export type SubMenuTriggerIndicatorAnimation = MotionAnimation<{
  /** SubMenu.TriggerIndicator: the chevron turn */
  transform?: Motion | false;
}>;

/**
 * Props for the SubMenu.TriggerIndicator component.
 * Renders an animated indicator (default: chevron-right icon)
 * that rotates when the submenu opens/closes.
 */
export interface SubMenuTriggerIndicatorProps extends Omit<ViewProps, 'style'> {
  /**
   * Custom indicator content. When provided, replaces the default chevron
   * icon; it doesn't turn unless a class of its own does.
   */
  children?: ReactNode;
  /**
   * Classes for the indicator. It carries its trigger's `data-open`,
   * `data-pressed` and `data-disabled`; the default chevron turns with
   * `data-[open=true]:rotate-90`, so a rotate class replaces it.
   */
  className?: string;
  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;
  /**
   * Icon configuration for the default chevron
   */
  iconProps?: SubMenuTriggerIndicatorIconProps;
  /** How the indicator moves, see {@link SubMenuTriggerIndicatorAnimation} */
  animation?: SubMenuTriggerIndicatorAnimation;
}

/**
 * Props for the SubMenu Content component.
 * Renders inline content when the submenu is open.
 */
export interface SubMenuContentProps
  extends Omit<SubMenuPrimitivesTypes.ContentProps, 'forceMount' | 'style'> {
  /**
   * Classes for the content. It carries `data-open`; it fades in and out on
   * it, so a `data-[open=*]:*` class restyles either look.
   */
  className?: string;
  /** Raw override: wins over className and the content's own motion */
  style?: MotionPressableStyle;
  /** How the content fades, see {@link SubMenuContentAnimation} */
  animation?: SubMenuContentAnimation;
  /** The submenu items */
  children?: ReactNode;
}

/**
 * What the content animates with tuned timing: its fade (`opacity`).
 */
export type SubMenuContentChannel = 'opacity';

/**
 * Motion of the content: its fade as the sub-menu opens and closes.
 * - `undefined`: default motion: 150 ms
 * - `false`: it shows and hides at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { opacity: { duration: 150 } }
 */
export type SubMenuContentAnimation = MotionAnimation<{
  /** SubMenu.Content: the rows fading in and out */
  opacity?: Motion | false;
}>;

/**
 * Context value for the sub-menu's measurements: the heights the root
 * expands to.
 */
export interface SubMenuMeasurementsContextValue {
  /** Measured height of the trigger element (pixels), `0` until laid out */
  triggerHeight: number;
  /** Measured height of the content element (pixels), `0` until laid out */
  contentHeight: number;
  /** Stores the trigger's measured height */
  setTriggerHeight: (height: number) => void;
  /** Stores the content's measured height */
  setContentHeight: (height: number) => void;
}

export type {
  ISubMenuContext,
  ContentRef as SubMenuContentRef,
  RootRef as SubMenuRootRef,
  TriggerRef as SubMenuTriggerRef,
} from '../../primitives/sub-menu/sub-menu.types';
