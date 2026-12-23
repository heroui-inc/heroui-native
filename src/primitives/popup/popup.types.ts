import type { ReactNode } from 'react';
import type { ReadonlySignal, Signal } from '../../helpers/internal/store';
import type {
  Insets,
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';
import type { PopupDismissReason } from './popup.layers';
import type {
  PopupAlign,
  PopupPosition,
  PopupRect,
  PopupSide,
} from './popup.position';

/**
 * How the content is shown:
 * - `popover`: a card anchored to the trigger
 * - `dialog`: a card centered on the screen
 * - `bottom-sheet`: a native sheet
 */
export type PopupPresentation = 'popover' | 'dialog' | 'bottom-sheet';

/**
 * Where a popup is between closed and open:
 * - `closed`: the content is not mounted
 * - `opening`: mounted with its hidden look, being measured and placed
 * - `open`: placed, with its open look
 * - `closing`: back to its hidden look, until the exit has run
 */
export type PopupPhase = 'closed' | 'opening' | 'open' | 'closing';

/** A native view (or DOM node on web) that can be measured */
export interface PopupNode {
  getBoundingClientRect?: () => {
    x?: number;
    y?: number;
    left?: number;
    top?: number;
    width: number;
    height: number;
  };
  offsetWidth?: number;
  offsetHeight?: number;
  /** Where the node is laid out in `offsetParent`, without transforms */
  offsetLeft?: number;
  offsetTop?: number;
  offsetParent?: PopupNode | null;
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => void;
}

export interface PopupPoint {
  x: number;
  y: number;
}

/** Settings of a popup that its parts read */
export interface PopupConfig {
  presentation: PopupPresentation;
  isDisabled: boolean;
  isDismissable: boolean;
  /**
   * An outside press closes the outermost popup of the stack instead of
   * this one (a sub-menu card: a press beside every card closes the menu)
   */
  outsideClosesRoot: boolean;
}

/** State of one popup, shared by its parts. The object never changes. */
export interface PopupStore {
  nativeID: string;
  isOpen: ReadonlySignal<boolean>;
  phase: Signal<PopupPhase>;
  /** Where the anchored content is; `null` until it is placed */
  position: Signal<PopupPosition | null>;
  /** The anchor, in the layer's coordinates, as last measured */
  anchorRect: Signal<PopupRect | null>;
  /** The placed content, in the layer's coordinates */
  contentRect: Signal<PopupRect | null>;
  /** How many popups opened from this one's content are open */
  nestedDepth: Signal<number>;
  config: Signal<PopupConfig>;
  /** The popup this one was opened from, when it sits in another's content */
  parent: PopupStore | null;
  /**
   * The popup a stack of cards was opened from: for a sub-menu card its
   * menu, for any other popup the popup itself, also when it sits inside
   * the content of another popup (a menu in a dialog)
   */
  root: PopupStore;
  anchorRef: { current: PopupNode | null };
  layerRef: { current: PopupNode | null };
  /**
   * How long the exit takes, in milliseconds: the content stays mounted
   * for it. `0` unmounts at once. The longest of {@link exits}.
   */
  exitDuration: { current: number };
  /** Exit time of each part that animates, see `registerPopupExit` */
  exits: Map<object, number>;
  open: () => void;
  close: () => void;
  toggle: () => void;
  /** Closes without an exit: the content already left the screen (a swipe) */
  closeImmediately: () => void;
  /**
   * A close the user asked for outside the popup's own controls. `point`
   * is where an outside press landed, in the layer's coordinates.
   */
  dismiss: (reason: PopupDismissReason, point?: PopupPoint) => void;
  /** The content is placed: `opening` becomes `open` */
  markPlaced: () => void;
}

export interface PopupRootOptions {
  /** Whether the popup is open, when controlled */
  isOpen?: boolean;
  /** Whether the popup is open at first, when uncontrolled */
  isDefaultOpen?: boolean;
  /** Called when the popup asks to open or close */
  onOpenChange?: (isOpen: boolean) => void;
  /** Whether the triggers of this popup are disabled */
  isDisabled?: boolean;
  /**
   * Whether an outside press, the Android back button and the accessibility
   * escape gesture close the popup. In the dialog presentation it also
   * decides whether the content can be swiped away. A bottom sheet is
   * dismissed natively and does not follow it.
   * @default true
   */
  isDismissable?: boolean;
  /** @default 'popover' */
  presentation?: PopupPresentation;
  /** See {@link PopupConfig.outsideClosesRoot} */
  outsideClosesRoot?: boolean;
}

export type PopupRootProps = RenderableViewProps & PopupRootOptions;

export type PopupTriggerProps = Omit<RenderablePressableProps, 'disabled'> & {
  isDisabled?: boolean;
  ref?: React.Ref<PopupTriggerRef>;
};

/**
 * What a popup's root adds to its ref: control of the popup from outside
 * its tree, without holding its open state.
 */
export interface PopupMethods {
  /** Opens the popup */
  open: () => void;
  /** Closes the popup */
  close: () => void;
  /** Opens the popup when it is closed, closes it when it is open */
  toggle: () => void;
  /** Whether the popup is open now. It reads the state; it does not subscribe */
  isOpen: () => boolean;
}

/** Ref of a popup's root: its view, with {@link PopupMethods} */
export type PopupRootRef = ViewRef & PopupMethods;

export type PopupTriggerRef = PressableRef & {
  /**
   * @deprecated Use the root's ref: `ref.current?.open()` on `Popover`,
   * `Menu`, `Select` or `Dialog`.
   */
  open: () => void;
  /**
   * @deprecated Use the root's ref: `ref.current?.close()` on `Popover`,
   * `Menu`, `Select` or `Dialog`.
   */
  close: () => void;
};

export interface PopupPortalProps {
  /** Keeps the content mounted while the popup is closed */
  forceMount?: true | undefined;
  /** Host to render into, see `Portal` */
  hostName?: string;
  /** @internal */
  inPlace?: boolean;
  children: ReactNode;
}

export type PopupLayerProps = Omit<RenderableViewProps, 'render'> & {
  /**
   * What screen readers call the area around the content that closes the
   * popup
   * @default 'Dismiss'
   */
  dismissLabel?: string;
  ref?: React.Ref<ViewRef>;
};

export type PopupContentSizing = 'trigger' | 'content-fit' | 'full' | number;

export interface PopupPositionerOptions {
  /**
   * The preferred side of the trigger. The content flips to the other side
   * when there is no room (see `avoidCollisions`).
   * @default 'bottom'
   */
  placement?: PopupSide;
  /**
   * Where the content sits along the trigger's edge. Each component sets
   * its own default.
   */
  align?: PopupAlign;
  /**
   * Distance from the trigger. Each component sets its own default.
   */
  offset?: number;
  /**
   * Distance along the trigger's edge
   * @default 0
   */
  alignOffset?: number;
  /**
   * Keeps the content on screen: it flips to the other side, shifts along
   * the edge and limits its size to the room that is left, above the
   * keyboard included.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * Space kept between the content and the screen's edges. Each component
   * defaults to a margin plus the safe area.
   */
  insets?: Insets;
  /**
   * Width of the content: its own (`'content-fit'`), the trigger's
   * (`'trigger'`), the screen's (`'full'`), or a number
   * @default 'content-fit'
   */
  width?: PopupContentSizing;
  /** See `PopupPositionInput.overlap` */
  overlap?: boolean;
  /** See `PopupPositionInput.overlapX` */
  overlapX?: number;
  /** See `PopupPositionInput.minMainSize` */
  minMainSize?: number;
  /** Leaves the placement to the app's own `style` */
  disablePositioningStyle?: boolean;
}

export type PopupContentProps = RenderableViewProps & {
  ref?: React.Ref<ViewRef>;
};

export type PopupCloseProps = RenderablePressableProps & {
  ref?: React.Ref<PressableRef>;
};

export type {
  PopupAlign,
  PopupDismissReason,
  PopupPosition,
  PopupRect,
  PopupSide,
};
