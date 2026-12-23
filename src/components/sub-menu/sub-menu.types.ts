import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
import type {
  PopupPresenceAnimation,
  PopupState,
} from '../../helpers/internal/popup';
import type {
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  PopupRootProps,
  PopupRootRef,
  PopupTriggerRef,
} from '../../primitives/popup';

/**
 * SubMenu Background component props
 */
export type SubMenuBackgroundProps = ViewProps & {
  /**
   * Additional CSS classes for the background
   */
  className?: string;
};

/**
 * SubMenu Root component props. A sub-menu is a popup of its own: its
 * content opens as a card on top of the menu it belongs to.
 */
export interface SubMenuRootProps
  extends Omit<
    PopupRootProps,
    'presentation' | 'outsideClosesRoot' | 'isDismissable'
  > {
  children?: ReactNode;
  /**
   * `'disable-all'` turns motion off for the sub-menu and every part
   * inside it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Motion of the trigger row's own state changes (its pressed look)
 */
export type SubMenuTriggerAnimation = MotionAnimation;

/**
 * SubMenu Trigger component props. The trigger is a menu row that opens
 * the sub-menu's card; the card repeats it as its header. It carries
 * `data-open`, `data-pressed` and `data-disabled`.
 */
export interface SubMenuTriggerProps
  extends Omit<RenderablePressableProps, 'disabled' | 'style'> {
  /**
   * Text of the row, for screen readers
   */
  textValue?: string;
  /**
   * Whether the trigger is disabled
   * @default false
   */
  isDisabled?: boolean;
  /** Ref to the row; it also has `open()` and `close()` */
  ref?: React.Ref<SubMenuTriggerRef>;
  /** Additional CSS classes for the row */
  className?: string;
  /** Style of the row: an object, or a function of the pressed state */
  style?: MotionPressableStyle;
  /** Motion of the row's own state changes */
  animation?: SubMenuTriggerAnimation;
  children?: ReactNode;
}

/**
 * Icon props of the trigger indicator's default chevron
 */
export interface SubMenuTriggerIndicatorIconProps {
  /**
   * Size of the icon. Wins over a `size-*` class in `className`
   * @default 16
   */
  size?: number;
  /**
   * Color of the icon. Wins over `colorClassName`
   */
  color?: string;
  /**
   * Class that sets the icon's color: an `accent-*` class becomes the
   * color
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes of the icon: `size-*` sizes it
   */
  className?: string;
}

/** What the trigger indicator animates with tuned timing */
export type SubMenuTriggerIndicatorChannel = 'transform';

/**
 * Motion of the trigger indicator: the chevron's turn.
 * @default { transform: { duration: 395, bounce: -0.1 } }
 */
export type SubMenuTriggerIndicatorAnimation = MotionAnimation<{
  transform?: Motion | false;
}>;

/**
 * SubMenu TriggerIndicator component props
 */
export interface SubMenuTriggerIndicatorProps extends Omit<ViewProps, 'style'> {
  /**
   * Custom indicator, in place of the default chevron
   */
  children?: ReactNode;
  className?: string;
  style?: MotionStyle;
  iconProps?: SubMenuTriggerIndicatorIconProps;
  animation?: SubMenuTriggerIndicatorAnimation;
}

/**
 * Motion of the sub-menu card, see {@link PopupPresenceAnimation}
 */
export type SubMenuContentAnimation = PopupPresenceAnimation;

/**
 * SubMenu Content component props: the card that opens over the menu.
 */
export interface SubMenuContentProps
  extends Omit<RenderableViewProps, 'style'> {
  ref?: React.Ref<ViewRef>;
  /** Additional CSS classes for the card */
  className?: string;
  /** Style of the card */
  style?: MotionStyle;
  /**
   * Motion of the card's entrance and exit. The card carries `data-open`:
   * `data-[open=false]:` classes are its hidden look.
   */
  animation?: SubMenuContentAnimation;
  /**
   * Background layer rendered behind the card. Defaults to
   * `<SubMenu.Background />`, which follows the library theme; `null`
   * removes it.
   */
  background?: ReactNode;
  /**
   * The card's first row, which goes back to the menu behind when pressed.
   * Defaults to the children of `SubMenu.Trigger`; `null` removes it.
   */
  header?: ReactNode;
  /**
   * Whether the items scroll inside the card when it is limited to the
   * room on screen
   * @default true
   */
  isScrollable?: boolean;
  /**
   * What screen readers call the area around the card that closes the
   * menu
   * @default 'Dismiss'
   */
  dismissLabel?: string;
  children?: ReactNode;
}

/**
 * Return type for the useSubMenu hook
 */
export type UseSubMenuReturn = PopupState;

/**
 * Ref of `SubMenu`: its view, with `open()`, `close()`, `toggle()` and
 * `isOpen()` to control the sub-menu's card from outside its tree
 */
export type SubMenuRootRef = PopupRootRef;
export type SubMenuTriggerRef = PopupTriggerRef;
export type SubMenuContentRef = ViewRef;
