import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import { useIsRTL } from '../../helpers/internal/hooks/use-is-rtl';
import {
  computed,
  effect,
  signal,
  useControllableSignal,
  useSignal,
  type ReadonlySignal,
} from '../../helpers/internal/store';
import type { PressableRef, ViewRef } from '../../helpers/internal/types';
import { Portal as PrimitivePortal } from '../portal';
import {
  getPortalHostNode,
  OverlayContextReset,
  usePortalTargetName,
} from '../portal/portal';
import * as Render from '../render';
import { popupKeyboardFrame, retainPopupKeyboard } from './popup.keyboard';
import { pushPopupLayer, type PopupDismissReason } from './popup.layers';
import {
  computePopupPosition,
  getPopupBoundary,
  type PopupPosition,
  type PopupRect,
  type PopupSize,
} from './popup.position';
import type {
  PopupCloseProps,
  PopupConfig,
  PopupContentProps,
  PopupLayerProps,
  PopupMethods,
  PopupNode,
  PopupPhase,
  PopupPoint,
  PopupPortalProps,
  PopupPositionerOptions,
  PopupRootOptions,
  PopupRootProps,
  PopupRootRef,
  PopupStore,
  PopupTriggerProps,
  PopupTriggerRef,
} from './popup.types';

// --------------------------------------------------
// Context
// --------------------------------------------------

const PopupContext = createContext<PopupStore | null>(null);

/**
 * The popup whose content this component renders in. A popup created
 * there (a Select in a Dialog, a sub-menu card) is nested in it.
 */
const PopupParentContext = createContext<PopupStore | null>(null);

/**
 * The name of the host the popup's layer is teleported into, or `null`
 * when the layer renders where it is written (a full-window overlay)
 */
const PopupHostContext = createContext<string | null>(null);

export const PopupProvider = PopupContext.Provider;

export function usePopupStore(): PopupStore {
  const store = useContext(PopupContext);
  if (!store) {
    throw new Error(
      'Popup parts cannot be rendered outside their root component'
    );
  }
  return store;
}

/** Whether the popup is open, for a part that shows it */
export function usePopupIsOpen(store: PopupStore): boolean {
  return useSignal(store.isOpen);
}

/** Whether the root disables its triggers */
export function usePopupIsDisabled(store: PopupStore): boolean {
  return useSignal(store.config, selectIsDisabled);
}

function selectIsDisabled(config: PopupConfig) {
  return config.isDisabled;
}

/**
 * Tells the popup how long a part's exit runs. The content stays mounted
 * for the longest one. The returned function removes the entry.
 */
export function registerPopupExit(
  store: PopupStore,
  duration: number
): () => void {
  const key = {};
  store.exits.set(key, duration);
  updateExitDuration(store);
  return () => {
    store.exits.delete(key);
    updateExitDuration(store);
  };
}

function updateExitDuration(store: PopupStore) {
  let longest = 0;
  store.exits.forEach((duration) => {
    longest = Math.max(longest, duration);
  });
  store.exitDuration.current = longest;
}

// --------------------------------------------------
// Measuring
// --------------------------------------------------

/**
 * A node's rectangle in the window, read synchronously (New Architecture,
 * and DOM nodes on web). It includes transforms.
 */
function readRect(node: PopupNode | null): PopupRect | null {
  if (!node) {
    return null;
  }
  if (typeof node.getBoundingClientRect === 'function') {
    const rect = node.getBoundingClientRect();
    return {
      x: rect.x ?? rect.left ?? 0,
      y: rect.y ?? rect.top ?? 0,
      width: rect.width,
      height: rect.height,
    };
  }
  let result: PopupRect | null = null;
  node.measureInWindow?.((x, y, width, height) => {
    result = { x, y, width, height };
  });
  return result;
}

/** A node's layout size, without transforms */
function readSize(node: PopupNode | null): PopupSize | null {
  if (!node) {
    return null;
  }
  if (
    typeof node.offsetWidth === 'number' &&
    typeof node.offsetHeight === 'number'
  ) {
    return { width: node.offsetWidth, height: node.offsetHeight };
  }
  const rect = readRect(node);
  return rect ? { width: rect.width, height: rect.height } : null;
}

/**
 * The anchor's rectangle without its own scale: a trigger that scales down
 * while its popup is open measures smaller, but its center stays and its
 * layout size is known.
 */
function readAnchorRect(node: PopupNode | null): PopupRect | null {
  const rect = readRect(node);
  const size = readSize(node);
  if (!rect || !size) {
    return rect;
  }
  return {
    x: rect.x + rect.width / 2 - size.width / 2,
    y: rect.y + rect.height / 2 - size.height / 2,
    width: size.width,
    height: size.height,
  };
}

/**
 * Where a node is laid out inside `ancestor`, without any transform: the
 * sum of the layout offsets on the way up. `null` when the platform does
 * not report them or `ancestor` is not on that way.
 */
function readLayoutOrigin(
  node: PopupNode | null,
  ancestor: PopupNode | null
): { x: number; y: number } | null {
  let x = 0;
  let y = 0;
  let current: PopupNode | null | undefined = node;
  // A popup's wrapper is a few views below its layer at most
  for (let depth = 0; current && depth < 16; depth++) {
    if (current === ancestor) {
      return { x, y };
    }
    if (
      typeof current.offsetLeft !== 'number' ||
      typeof current.offsetTop !== 'number'
    ) {
      return null;
    }
    x += current.offsetLeft;
    y += current.offsetTop;
    current = current.offsetParent;
  }
  return null;
}

let hasWarnedAboutAnchor = false;

/**
 * How long a controlled parent has to answer a close request before the
 * popup counts as still open, in milliseconds
 */
export const POPUP_CLOSE_ANSWER_TIME = 100;

function isClose(a: number | undefined, b: number | undefined) {
  if (a === undefined || b === undefined) {
    return a === b;
  }
  return Math.abs(a - b) < 0.5;
}

function isSameRect(a: PopupRect | null, b: PopupRect | null) {
  if (a === null || b === null) {
    return a === b;
  }
  return (
    isClose(a.x, b.x) &&
    isClose(a.y, b.y) &&
    isClose(a.width, b.width) &&
    isClose(a.height, b.height)
  );
}

function isSamePosition(a: PopupPosition | null, b: PopupPosition | null) {
  if (a === null || b === null) {
    return a === b;
  }
  return (
    a.side === b.side &&
    a.align === b.align &&
    isClose(a.x, b.x) &&
    isClose(a.y, b.y) &&
    isClose(a.maxWidth, b.maxWidth) &&
    isClose(a.maxHeight, b.maxHeight) &&
    isClose(a.originX, b.originX) &&
    isClose(a.originY, b.originY) &&
    isClose(a.arrowOffset, b.arrowOffset)
  );
}

function containsPoint(rect: PopupRect | null, point: PopupPoint) {
  return (
    rect !== null &&
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function focusForScreenReader(node: unknown) {
  if (!node || Platform.OS === 'web') {
    return;
  }
  try {
    AccessibilityInfo.sendAccessibilityEvent(node as never, 'focus');
  } catch (_error) {
    // The node is gone: nothing to focus
  }
}

// --------------------------------------------------
// Root
// --------------------------------------------------

/**
 * Creates the store of one popup and runs its phases:
 *
 * ```
 * closed ─open─▶ opening ─placed─▶ open ─close─▶ closing ─exit time─▶ closed
 *                   ▲                                │
 *                   └──────────── reopen ────────────┘
 * ```
 *
 * A close can be reversed: reopening while `closing` goes back to `open`.
 */
export function usePopupRoot(options: PopupRootOptions): PopupStore {
  const {
    isOpen: isOpenProp,
    isDefaultOpen,
    onOpenChange,
    isDisabled = false,
    isDismissable = true,
    presentation = 'popover',
    outsideClosesRoot = false,
  } = options;

  const nativeID = useId();
  const parent = useContext(PopupParentContext);

  const { store: isOpenStore, setValue } = useControllableSignal<boolean>({
    prop: isOpenProp,
    defaultProp: isDefaultOpen,
    onChange: onOpenChange,
  });

  const config = useMemo<PopupConfig>(
    () => ({ presentation, isDisabled, isDismissable, outsideClosesRoot }),
    [presentation, isDisabled, isDismissable, outsideClosesRoot]
  );

  const store = useState<PopupStore & { skipExit: boolean }>(() => {
    const isOpen: ReadonlySignal<boolean> = computed(
      [isOpenStore],
      (value) => value === true
    );
    const configSignal = signal(config);

    const self: PopupStore & { skipExit: boolean } = {
      nativeID,
      isOpen,
      phase: signal<PopupPhase>('closed'),
      position: signal<PopupPosition | null>(null),
      anchorRect: signal<PopupRect | null>(null),
      contentRect: signal<PopupRect | null>(null),
      nestedDepth: signal(0),
      config: configSignal,
      parent,
      root: undefined as unknown as PopupStore,
      anchorRef: { current: null },
      layerRef: { current: null },
      exitDuration: { current: 0 },
      exits: new Map(),
      skipExit: false,
      open: () => setValue(true),
      close: () => setValue(false),
      toggle: () => setValue((latest) => !latest),
      closeImmediately: () => {
        self.skipExit = true;
        setValue(false);
        // A controlled parent may refuse the close. The popup is then
        // still open after the time React takes to answer, and its next
        // close has its exit again
        setTimeout(() => {
          if (self.isOpen.get()) {
            self.skipExit = false;
          }
        }, POPUP_CLOSE_ANSWER_TIME);
      },
      dismiss: (reason: PopupDismissReason, point?: PopupPoint) => {
        const current = configSignal.get();
        if (!current.isDismissable) {
          return;
        }
        if (reason === 'outside' && current.outsideClosesRoot) {
          // A press on a card further down the stack goes back to that
          // card; a press beside every card closes the whole stack, which
          // ends at its root (the menu the cards were opened from)
          let child: PopupStore = self;
          for (let node = self.parent; node; node = node.parent) {
            if (point && containsPoint(node.contentRect.get(), point)) {
              child.close();
              return;
            }
            child = node;
            if (node === self.root) {
              break;
            }
          }
          // The stack's root decides whether an outside press closes it
          if (self.root.config.get().isDismissable) {
            self.root.close();
          }
          return;
        }
        setValue(false);
      },
      markPlaced: () => {
        if (self.phase.get() === 'opening') {
          self.phase.set('open');
        }
      },
    };
    // A card of a stack (a sub-menu card) belongs to the popup the stack
    // was opened from. Any other popup is its own root, also when it sits
    // inside the content of another popup: a menu in a dialog is not part
    // of the dialog
    self.root = parent && outsideClosesRoot ? parent.root : self;
    return self;
  })[0];

  useLayoutEffect(() => {
    store.config.set(config);
  }, [store, config]);

  // The keyboard's frame is known before the popup opens
  useEffect(() => retainPopupKeyboard(), []);

  // Phases, the layer stack and the parents' depth follow `isOpen`. The
  // layer also follows the presentation, which can change while open
  useLayoutEffect(() => {
    let exitTimer: ReturnType<typeof setTimeout> | undefined;

    const mode = computed([store.config], (current) => current.presentation);

    const toClosed = () => {
      exitTimer = undefined;
      store.skipExit = false;
      store.phase.set('closed');
      store.position.set(null);
      store.anchorRect.set(null);
      store.contentRect.set(null);
      // Screen readers go back to what opened the popup, once its content
      // is gone: while it is still there it holds their focus
      focusForScreenReader(store.anchorRef.current);
    };

    const dispose = effect([store.isOpen, mode], (isOpen, currentMode) => {
      if (!isOpen) {
        const phase = store.phase.get();
        if (phase === 'closed') {
          return undefined;
        }
        if (phase === 'closing') {
          // An exit with no timer: React destroyed this effect during the
          // exit and created it again (a Suspense boundary or an Activity
          // that hid the tree, Fast Refresh). Nothing would finish it
          if (exitTimer === undefined) {
            toClosed();
          }
          return undefined;
        }
        const duration = store.skipExit ? 0 : store.exitDuration.current;
        if (duration > 0) {
          store.phase.set('closing');
          exitTimer = setTimeout(toClosed, duration);
        } else {
          toClosed();
        }
        return undefined;
      }

      if (exitTimer !== undefined) {
        clearTimeout(exitTimer);
        exitTimer = undefined;
      }
      store.skipExit = false;
      const phase = store.phase.get();
      if (phase === 'closed') {
        store.phase.set('opening');
      } else if (phase === 'closing') {
        // A reopen during the exit reverses it, when the content is still
        // where it was placed
        const isPlaced =
          currentMode !== 'popover' || store.position.get() !== null;
        store.phase.set(isPlaced ? 'open' : 'opening');
      }
      // `opening` and `open` stand: the effect ran again for a popup that
      // was already shown (Strict Mode, a boundary that hid and showed the
      // tree, a presentation that changed while open)

      // A sheet is presented and dismissed natively
      const removeLayer =
        currentMode === 'bottom-sheet'
          ? undefined
          : pushPopupLayer({ dismiss: store.dismiss });

      return () => {
        removeLayer?.();
      };
    });

    /**
     * The popups this one was opened from learn that it is on top when it
     * starts to show, not when it is asked to open: the content is measured
     * and placed in between, and a card behind that stepped back before the
     * card on top appeared would move a frame early. Leaving `open` (the
     * exit starts) undoes it in the same commit.
     */
    const disposeNested = effect([store.phase], (phase) => {
      if (phase !== 'open') {
        return undefined;
      }
      for (let node = store.parent; node; node = node.parent) {
        node.nestedDepth.set(node.nestedDepth.get() + 1);
      }
      return () => {
        for (let node = store.parent; node; node = node.parent) {
          node.nestedDepth.set(Math.max(0, node.nestedDepth.get() - 1));
        }
      };
    });

    return () => {
      dispose();
      disposeNested();
      if (exitTimer !== undefined) {
        clearTimeout(exitTimer);
      }
    };
  }, [store]);

  // A popup does not outlive the one it was opened from
  useEffect(() => {
    const parentStore = store.parent;
    if (!parentStore) {
      return undefined;
    }
    return effect([parentStore.isOpen], (isParentOpen) => {
      if (!isParentOpen && store.isOpen.get()) {
        store.close();
      }
    });
  }, [store]);

  return store;
}

/**
 * Adds the popup's methods (`open`, `close`, `toggle`, `isOpen`) to the
 * root's ref. They go onto the native view itself, so `measure` and the
 * rest of the view keep working. Returns the ref to attach to the view.
 */
export function usePopupRootRef<T extends object = object>(
  ref: React.Ref<PopupRootRef & T> | undefined,
  store: PopupStore,
  /**
   * Methods a component adds to its root's ref (a Select's `getValue` and
   * `subscribe`). Keep the object stable: a new one sets the ref again.
   */
  extraMethods?: T
) {
  const nodeRef = useRef<ViewRef | null>(null);

  useImperativeHandle(ref, () => {
    const methods: PopupMethods = {
      open: store.open,
      close: store.close,
      toggle: store.toggle,
      isOpen: () => store.isOpen.get(),
    };
    const node = nodeRef.current;
    return Object.assign(node ?? {}, methods, extraMethods) as PopupRootRef & T;
  }, [store, extraMethods]);

  return nodeRef;
}

function Root({
  ref,
  isOpen,
  isDefaultOpen,
  onOpenChange,
  isDisabled,
  isDismissable,
  presentation,
  outsideClosesRoot,
  ...viewProps
}: PopupRootProps & { ref?: React.Ref<PopupRootRef> }) {
  const store = usePopupRoot({
    isOpen,
    isDefaultOpen,
    onOpenChange,
    isDisabled,
    isDismissable,
    presentation,
    outsideClosesRoot,
  });

  const nodeRef = usePopupRootRef(ref, store);

  const Component = viewProps.render ? Render.View : View;

  return (
    <PopupContext.Provider value={store}>
      <Component ref={nodeRef} {...viewProps} />
    </PopupContext.Provider>
  );
}

// --------------------------------------------------
// Trigger
// --------------------------------------------------

/**
 * The trigger's state and props for the pressable that opens the popup. It
 * registers the pressable as the popup's anchor.
 */
export function usePopupTrigger({
  ref,
  onPress: onPressProp,
  isDisabled,
}: Pick<PopupTriggerProps, 'ref' | 'onPress' | 'isDisabled'>) {
  const store = usePopupStore();
  const isOpen = useSignal(store.isOpen);
  const isRootDisabled = useSignal(store.config, (config) => config.isDisabled);

  // The root disables every trigger; a trigger can only add to it
  const isDisabledValue = Boolean(isDisabled || isRootDisabled);

  const nodeRef = useRef<PressableRef | null>(null);
  const setNode = useCallback(
    (node: PressableRef | null) => {
      nodeRef.current = node;
      store.anchorRef.current = node as PopupNode | null;
    },
    [store]
  );

  useImperativeHandle(ref, () => {
    const methods = { open: store.open, close: store.close };
    const node = nodeRef.current;
    return (node ? Object.assign(node, methods) : methods) as PopupTriggerRef;
  }, [store]);

  const onPress = useCallback(
    (event: GestureResponderEvent) => {
      store.toggle();
      onPressProp?.(event);
    },
    [store, onPressProp]
  );

  return {
    isOpen,
    isDisabled: isDisabledValue,
    props: {
      'ref': setNode,
      'role': 'button' as const,
      'aria-expanded': isOpen,
      'aria-disabled': isDisabledValue,
      'accessibilityState': { expanded: isOpen, disabled: isDisabledValue },
      'disabled': isDisabledValue,
      onPress,
    },
  };
}

function Trigger({ ref, onPress, isDisabled, ...props }: PopupTriggerProps) {
  const trigger = usePopupTrigger({ ref, onPress, isDisabled });
  const Component = props.render ? Render.Pressable : Pressable;

  return <Component {...trigger.props} {...props} />;
}

// --------------------------------------------------
// Portal and layer
// --------------------------------------------------

/**
 * Renders the popup's layer through the portal while the popup is not
 * closed. The React tree stays here, so this component's context (and any
 * provider above it) reaches the content.
 */
function Portal({ forceMount, hostName, inPlace, children }: PopupPortalProps) {
  const store = usePopupStore();
  const phase = useSignal(store.phase);
  const presentation = useSignal(store.config, (config) => config.presentation);
  const targetName = usePortalTargetName(hostName);

  // A bottom sheet presents natively above everything and already has this
  // component's context, so it needs no portal: render it in place, without
  // the call site's list and scroll-view context.
  if (presentation === 'bottom-sheet') {
    return <OverlayContextReset>{children}</OverlayContextReset>;
  }

  if (!forceMount && phase === 'closed') {
    return null;
  }

  return (
    <PrimitivePortal
      hostName={hostName}
      inPlace={inPlace}
      name={`${store.nativeID}_portal`}
    >
      <PopupHostContext.Provider value={inPlace ? null : targetName}>
        {children}
      </PopupHostContext.Provider>
    </PrimitivePortal>
  );
}

/**
 * The surface a popup lives on: it fills its host, measures as the popup's
 * coordinate space and closes the popup when pressed outside the content.
 *
 * While the popup closes, the layer takes no touches, so a press that
 * follows a close reaches the app at once.
 */
function Layer({
  ref,
  style,
  children,
  dismissLabel = 'Dismiss',
  ...viewProps
}: PopupLayerProps) {
  const store = usePopupStore();
  const phase = useSignal(store.phase);
  const isDismissable = useSignal(
    store.config,
    (config) => config.isDismissable
  );

  const setNode = useCallback(
    (node: ViewRef | null) => {
      store.layerRef.current = node as PopupNode | null;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as { current: ViewRef | null }).current = node;
      }
    },
    [store, ref]
  );

  const isInteractive = phase === 'opening' || phase === 'open';

  return (
    <View
      ref={setNode}
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={isInteractive ? 'box-none' : 'none'}
      // A popup that is closed or closing (kept mounted by `forceMount`,
      // or during its exit) is not there for screen readers either
      accessibilityElementsHidden={!isInteractive}
      importantForAccessibility={isInteractive ? 'auto' : 'no-hide-descendants'}
      {...viewProps}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={(event) =>
          store.dismiss('outside', {
            x: event.nativeEvent.locationX,
            y: event.nativeEvent.locationY,
          })
        }
        accessible={isDismissable && isInteractive}
        role={isDismissable && isInteractive ? 'button' : undefined}
        aria-label={isDismissable && isInteractive ? dismissLabel : undefined}
      />
      {children}
    </View>
  );
}

// --------------------------------------------------
// Positioner
// --------------------------------------------------

interface PositionerState {
  translateX: number;
  translateY: number;
}

/**
 * Places anchored content. It measures the anchor, the layer and the
 * content in a layout effect (synchronously on the New Architecture, so
 * the content is placed before it is painted), runs the positioner and
 * returns the style of the wrapper that holds the content.
 *
 * The wrapper is moved with a transform from wherever it was laid out, so
 * the layer's own padding and the layout direction do not matter.
 */
export function usePopupPositioner({
  placement = 'bottom',
  align = 'start',
  offset = 0,
  alignOffset = 0,
  avoidCollisions = true,
  insets,
  width = 'content-fit',
  overlap = false,
  overlapX,
  minMainSize,
  disablePositioningStyle = false,
}: PopupPositionerOptions) {
  const store = usePopupStore();
  const hostName = useContext(PopupHostContext);
  const isRTL = useIsRTL();
  const windowDimensions = useWindowDimensions();
  const keyboard = useSignal(popupKeyboardFrame);
  const phase = useSignal(store.phase);
  const position = useSignal(store.position);
  const anchorWidth = useSignal(
    store.anchorRect,
    (rect) => rect?.width ?? null
  );

  const wrapperRef = useRef<ViewRef | null>(null);
  const [state, setState] = useState<PositionerState | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [layoutVersion, setLayoutVersion] = useState(0);

  /** The content's size when nothing limits it */
  const naturalSizeRef = useRef<PopupSize | null>(null);

  /**
   * Where the wrapper is laid out, in layer coordinates, read while it has
   * no transform. Once it moves, its measured rectangle follows the
   * transition of that move, so it cannot be read again.
   */
  const wrapperOriginRef = useRef<{ x: number; y: number } | null>(null);

  const insetTop = insets?.top ?? 0;
  const insetBottom = insets?.bottom ?? 0;
  const insetLeft = insets?.left ?? 0;
  const insetRight = insets?.right ?? 0;

  const isMounted = phase !== 'closed';

  // A new window size (a rotation) moves everything: place from scratch
  const windowKey = `${windowDimensions.width}x${windowDimensions.height}`;
  const windowKeyRef = useRef(windowKey);
  useLayoutEffect(() => {
    if (windowKeyRef.current !== windowKey) {
      windowKeyRef.current = windowKey;
      wrapperOriginRef.current = null;
      naturalSizeRef.current = null;
      store.anchorRect.set(null);
      setState(null);
    }
  }, [store, windowKey]);

  useLayoutEffect(() => {
    if (!isMounted) {
      naturalSizeRef.current = null;
      wrapperOriginRef.current = null;
      if (stateRef.current !== null) {
        setState(null);
      }
      return;
    }
    if (disablePositioningStyle) {
      return;
    }

    /**
     * The layer fills the host it is teleported into, so the host's
     * rectangle is the layer's. The host is measured, not the layer: what a
     * portal teleports is measured where it was written until the native
     * side reports the move, which comes after this first layout. Inside a
     * native modal the layer would measure at the portal's call site, and
     * the content would open away from its trigger by that much.
     */
    const host = hostName === null ? null : getPortalHostNode(hostName);
    /**
     * The layer's own rectangle, in the same space as the wrapper's: both
     * are measured at the call site, or both in the host. It is `null` on
     * the first pass, which runs before the layer's ref is set (a parent's
     * ref comes after its children's layout effects): the wrapper's origin
     * cannot be told yet, and a place worked out without it would be
     * corrected one pass later, as a visible slide. `onLayout` runs the
     * next pass.
     */
    const ownLayer = readRect(store.layerRef.current);
    const layer = readRect(host as PopupNode | null) ?? ownLayer;
    const wrapper = wrapperRef.current as PopupNode | null;
    const wrapperRect = readRect(wrapper);
    const measured = readSize(wrapper);
    if (!layer || !ownLayer || !wrapperRect || !measured) {
      return;
    }

    /**
     * With nothing to measure (no trigger rendered, or an element given to
     * `render` that does not pass its ref on) the content would never be
     * placed, and so never shown, under a layer that takes every press.
     * It opens at the center of its layer instead.
     */
    let anchorInWindow = readAnchorRect(store.anchorRef.current);
    if (!anchorInWindow) {
      if (__DEV__ && !hasWarnedAboutAnchor) {
        hasWarnedAboutAnchor = true;
        console.warn(
          '[HeroUI Native] A popup in the popover presentation has no trigger to open next to, so it opens at the center of the screen. Render its Trigger, or make sure the element given to `render` passes `ref` on to a native view.'
        );
      }
      anchorInWindow = {
        x: layer.x + layer.width / 2,
        y: layer.y + layer.height / 2,
        width: 0,
        height: 0,
      };
    }

    const previousAnchor = store.anchorRect.get();

    /**
     * A card that overlaps its anchor (a sub-menu card over its trigger
     * row) is placed where the row was when the card opened: the row then
     * moves with the menu stepping back, and the card must not follow it.
     */
    const anchor: PopupRect =
      overlap && previousAnchor
        ? previousAnchor
        : {
            x: anchorInWindow.x - layer.x,
            y: anchorInWindow.y - layer.y,
            width: anchorInWindow.width,
            height: anchorInWindow.height,
          };

    // `width="trigger"` needs the anchor's width before the content can be
    // measured: store it and measure in the commit it causes
    if (!isSameRect(previousAnchor, anchor)) {
      store.anchorRect.set(anchor);
      if (
        width === 'trigger' &&
        !isClose(previousAnchor?.width, anchor.width)
      ) {
        return;
      }
    }

    // A size at its limit says nothing about the content's own size: keep
    // the larger one seen, so the placement does not flip back and forth
    const current = store.position.get();
    const natural = naturalSizeRef.current;
    const isHeightLimited =
      current?.maxHeight !== undefined &&
      measured.height >= current.maxHeight - 0.5;
    const isWidthLimited =
      current?.maxWidth !== undefined &&
      measured.width >= current.maxWidth - 0.5;
    const content: PopupSize = {
      width:
        isWidthLimited && natural
          ? Math.max(natural.width, measured.width)
          : measured.width,
      height:
        isHeightLimited && natural
          ? Math.max(natural.height, measured.height)
          : measured.height,
    };
    naturalSizeRef.current = content;

    const next = computePopupPosition({
      anchor,
      content,
      boundary: getPopupBoundary({
        layer,
        insets: {
          top: insetTop,
          bottom: insetBottom,
          left: insetLeft,
          right: insetRight,
        },
        keyboardTop:
          keyboard.top === undefined ? undefined : keyboard.top - layer.y,
      }),
      side: placement,
      align,
      offset,
      alignOffset,
      avoidCollisions,
      isRTL,
      minMainSize,
      overlap,
      overlapX,
    });

    if (!isSamePosition(current, next)) {
      store.position.set(next);
    }

    const contentRect: PopupRect = {
      x: next.x,
      y: next.y,
      width: Math.min(measured.width, next.maxWidth ?? measured.width),
      height: Math.min(measured.height, next.maxHeight ?? measured.height),
    };
    if (!isSameRect(store.contentRect.get(), contentRect)) {
      store.contentRect.set(contentRect);
    }

    const applied = stateRef.current;
    /**
     * Where the wrapper is laid out. Its layout offsets leave transforms
     * out, so they are read on every pass: in a right-to-left layout the
     * wrapper is laid out from the right edge, and its origin moves when
     * its width changes. Where the platform does not report offsets, the
     * origin is read once from the measured rectangle, before the wrapper
     * moves (a rectangle measured later follows the transition of the move).
     */
    const layoutOrigin = readLayoutOrigin(wrapper, store.layerRef.current);
    if (layoutOrigin) {
      wrapperOriginRef.current = layoutOrigin;
    } else if (!applied || !wrapperOriginRef.current) {
      wrapperOriginRef.current = {
        x: wrapperRect.x - ownLayer.x - (applied?.translateX ?? 0),
        y: wrapperRect.y - ownLayer.y - (applied?.translateY ?? 0),
      };
    }
    const translateX = next.x - wrapperOriginRef.current.x;
    const translateY = next.y - wrapperOriginRef.current.y;
    if (
      !applied ||
      !isClose(applied.translateX, translateX) ||
      !isClose(applied.translateY, translateY)
    ) {
      setState({ translateX, translateY });
    }
  }, [
    store,
    hostName,
    isMounted,
    disablePositioningStyle,
    placement,
    align,
    offset,
    alignOffset,
    avoidCollisions,
    insetTop,
    insetBottom,
    insetLeft,
    insetRight,
    width,
    overlap,
    overlapX,
    minMainSize,
    isRTL,
    keyboard,
    windowDimensions.width,
    windowDimensions.height,
    anchorWidth,
    layoutVersion,
    position,
    state,
  ]);

  // Placed and committed: the content may show
  const isPlaced =
    disablePositioningStyle || (state !== null && position !== null);
  useEffect(() => {
    if (isPlaced && phase === 'opening') {
      store.markPlaced();
    }
  }, [store, isPlaced, phase]);

  const onLayout = useCallback((_event: LayoutChangeEvent) => {
    setLayoutVersion((version) => version + 1);
  }, []);

  const style = useMemo<ViewStyle>(() => {
    if (disablePositioningStyle) {
      return {};
    }
    const widthStyle: { width?: number | `${number}%` } = {};
    if (width === 'trigger' && anchorWidth !== null) {
      widthStyle.width = anchorWidth;
    } else if (width === 'full') {
      widthStyle.width = '100%';
    } else if (typeof width === 'number') {
      widthStyle.width = width;
    }
    if (!state || !position) {
      return { position: 'absolute', opacity: 0, ...widthStyle };
    }
    return {
      position: 'absolute',
      ...widthStyle,
      maxWidth: position.maxWidth,
      maxHeight: position.maxHeight,
      transform: [
        { translateX: state.translateX },
        { translateY: state.translateY },
      ],
    };
  }, [disablePositioningStyle, width, anchorWidth, state, position]);

  return {
    /** Attach to the wrapper around the content */
    ref: wrapperRef,
    onLayout,
    style,
    position,
    isPlaced,
    /** How long a move caused by the keyboard should take */
    moveDuration: keyboard.duration,
  };
}

// --------------------------------------------------
// Content
// --------------------------------------------------

/**
 * The popup's content element. Popups created inside it are nested in this
 * one, and the accessibility escape gesture closes it. When it opens,
 * screen readers move into it.
 */
function Content({ ref, children, ...props }: PopupContentProps) {
  const store = usePopupStore();
  const phase = useSignal(store.phase);

  const nodeRef = useRef<ViewRef | null>(null);
  const setNode = useCallback(
    (node: ViewRef | null) => {
      nodeRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as { current: ViewRef | null }).current = node;
      }
    },
    [ref]
  );

  const isOpen = phase === 'open';
  useEffect(() => {
    if (isOpen) {
      focusForScreenReader(nodeRef.current);
    }
  }, [isOpen]);

  const onAccessibilityEscape = useCallback(() => {
    store.dismiss('escape');
  }, [store]);

  const Component = props.render ? Render.View : View;

  return (
    <PopupParentContext.Provider value={store}>
      <Component
        ref={setNode}
        nativeID={store.nativeID}
        // Modal for screen readers while it is shown, not during its exit
        aria-modal={phase === 'opening' || phase === 'open'}
        onAccessibilityEscape={onAccessibilityEscape}
        {...props}
      >
        {children}
      </Component>
    </PopupParentContext.Provider>
  );
}

// --------------------------------------------------
// Close
// --------------------------------------------------

function Close({
  ref,
  onPress: onPressProp,
  disabled,
  ...props
}: PopupCloseProps) {
  const store = usePopupStore();

  function onPress(event: GestureResponderEvent) {
    if (disabled) return;
    store.close();
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <Component
      ref={ref}
      aria-disabled={disabled ?? undefined}
      role="button"
      onPress={onPress}
      disabled={disabled ?? undefined}
      {...props}
    />
  );
}

// --------------------------------------------------

Root.displayName = 'HeroUINative.Primitive.Popup.Root';
Trigger.displayName = 'HeroUINative.Primitive.Popup.Trigger';
Layer.displayName = 'HeroUINative.Primitive.Popup.Layer';
Content.displayName = 'HeroUINative.Primitive.Popup.Content';
Close.displayName = 'HeroUINative.Primitive.Popup.Close';

export { Close, Content, Layer, Portal, Root, Trigger };
