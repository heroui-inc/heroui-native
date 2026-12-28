import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { AppState, Pressable, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { DefaultToast } from '../../components/toast/toast';
import { EXPANDED_PILE_SIZE } from '../../components/toast/toast.constants';
import { cn } from '../../helpers/external/utils';
import { effect, useSignal } from '../../helpers/internal/store';
import { InsetsContainer } from './insets-container';
import { ToastConfigContext } from './toast-config.context';
import { ToastItemRenderer } from './toast-item-renderer';
import type { ToastItemContextValue } from './toast-item.context';
import { runToastPromise, type ToastPromiseControls } from './toast-promise';
import {
  DEFAULT_TOAST_DURATION,
  ToastStore,
  type ToastStacks,
  type ToastStoreEntry,
  type ToastWiggleEvent,
} from './toast-store';
import { getToastContent, resolveToastUpdate } from './toast-update';
import type {
  ToastComponentProps,
  ToastDefaultClassNames,
  ToasterContextValue,
  ToastExpansionControls,
  ToastGlobalConfig,
  ToastPromiseOptions,
  ToastProviderProps,
  ToastShowConfig,
  ToastShowOptions,
  ToastShowOptionsWithComponent,
  ToastUpdateOptions,
} from './types';

/**
 * How long the overlay stays mounted after the last toast is hidden, so the
 * exit animation can finish and a burst of toasts does not recreate the
 * native overlay window for every toast.
 */
const OVERLAY_UNMOUNT_DELAY = 1000;

/**
 * Context for the toast manager. Its value never changes after mount, so
 * calling `toast.show()` / `toast.hide()` never re-renders `useToast()`
 * consumers through it.
 */
const ToasterContext = createContext<{
  toast: ToasterContextValue['toast'];
  store: ToastStore;
} | null>(null);

// --------------------------------------------------

/**
 * Merges global config with local config, ensuring local config takes precedence
 * Only includes defined values from localConfig to avoid overriding global config with undefined
 */
function mergeToastConfig(
  globalConfig: ToastGlobalConfig | undefined,
  localConfig: Partial<ToastGlobalConfig>
): Partial<ToastGlobalConfig> {
  const result: Partial<ToastGlobalConfig> = { ...globalConfig };

  // Only override with defined values from localConfig
  if (localConfig.variant !== undefined) {
    result.variant = localConfig.variant;
  }
  if (localConfig.placement !== undefined) {
    result.placement = localConfig.placement;
  }
  if (localConfig.isSwipeable !== undefined) {
    result.isSwipeable = localConfig.isSwipeable;
  }
  if (localConfig.swipeDirection !== undefined) {
    result.swipeDirection = localConfig.swipeDirection;
  }
  if (localConfig.animation !== undefined) {
    result.animation = localConfig.animation;
  }

  return result;
}

/**
 * Creates a component function for simple string toast
 */
/**
 * The classes of a default toast: the provider's, with the toast's own added
 * slot by slot
 */
function mergeToastClassNames(
  globalClassNames: ToastDefaultClassNames | undefined,
  localClassNames: ToastDefaultClassNames | undefined
): ToastDefaultClassNames | undefined {
  if (!globalClassNames || !localClassNames) {
    return localClassNames ?? globalClassNames;
  }
  const merged: ToastDefaultClassNames = { ...globalClassNames };
  for (const key of Object.keys(localClassNames) as Array<
    keyof ToastDefaultClassNames
  >) {
    merged[key] = cn(globalClassNames[key], localClassNames[key]);
  }
  return merged;
}

function createStringToastComponent(
  label: string,
  globalConfig: ToastGlobalConfig | undefined
): (props: ToastComponentProps) => React.ReactElement {
  return (props: ToastComponentProps) => {
    const mergedConfig = mergeToastConfig(globalConfig, {
      variant: 'default',
    });
    return (
      <DefaultToast
        {...props}
        label={label}
        classNames={globalConfig?.classNames}
        variant={mergedConfig.variant}
        placement={mergedConfig.placement}
        isSwipeable={mergedConfig.isSwipeable}
        swipeDirection={mergedConfig.swipeDirection}
        animation={mergedConfig.animation}
      />
    );
  };
}

/**
 * Creates a component function for config-based toast
 */
function createConfigToastComponent(
  config: ToastShowConfig,
  globalConfig: ToastGlobalConfig | undefined
): (props: ToastComponentProps) => React.ReactElement {
  return (props: ToastComponentProps) => {
    const mergedConfig = mergeToastConfig(globalConfig, {
      variant: config.variant,
      placement: config.placement,
      isSwipeable: config.isSwipeable,
      swipeDirection: config.swipeDirection,
      animation: config.animation,
    });
    return (
      <DefaultToast
        {...props}
        variant={mergedConfig.variant}
        placement={mergedConfig.placement}
        isSwipeable={mergedConfig.isSwipeable}
        swipeDirection={mergedConfig.swipeDirection}
        animation={mergedConfig.animation}
        label={config.label}
        description={config.description}
        actionLabel={config.actionLabel}
        onActionPress={config.onActionPress}
        icon={config.icon}
        isLoading={config.isLoading}
        hasProgress={config.hasProgress}
        classNames={mergeToastClassNames(
          globalConfig?.classNames,
          config.classNames
        )}
      />
    );
  };
}

/**
 * Normalizes the three `toast.show()` call forms into a store entry
 * 1. Simple string: toast.show('This is toast')
 * 2. Config object: toast.show({ label, variant, ... })
 * 3. Custom component: toast.show({ component: (props) => <Toast>...</Toast> })
 */
function toStoreEntry(
  options: string | ToastShowOptions,
  globalConfig: ToastGlobalConfig | undefined
): ToastStoreEntry {
  if (typeof options === 'string') {
    return {
      component: createStringToastComponent(options, globalConfig),
      duration: DEFAULT_TOAST_DURATION,
      placement: globalConfig?.placement,
      isIndexIndependent: true,
      // A string toast always uses the default variant
      config: { label: options, variant: 'default' },
    };
  }

  if (!('component' in options) || options.component === undefined) {
    const config = options as ToastShowConfig;
    const content = getToastContent(config) ?? {};
    return {
      id: config.id,
      component: createConfigToastComponent(content, globalConfig),
      duration: config.duration ?? DEFAULT_TOAST_DURATION,
      placement: config.placement ?? globalConfig?.placement,
      onShow: config.onShow,
      onHide: config.onHide,
      isIndexIndependent: true,
      config: content,
    };
  }

  const withComponent = options as ToastShowOptionsWithComponent;
  return {
    id: withComponent.id,
    component: withComponent.component,
    duration: withComponent.duration ?? DEFAULT_TOAST_DURATION,
    // The placement the `Toast` falls back to; it reports its own when it
    // is given a different one
    placement: globalConfig?.placement,
    onShow: withComponent.onShow,
    onHide: withComponent.onHide,
  };
}

// --------------------------------------------------

/**
 * Toast provider component
 * Wraps your app to enable toast functionality
 *
 * State lives in a `ToastStore` (one per provider), built on the internal
 * signal store and read with `useSignal`. The stack layout (count, positions, front toast)
 * is mirrored into a shared value so every stack animation runs on the UI
 * thread: showing or hiding a toast mounts or unmounts only that toast.
 */
export function ToastProvider({
  defaultProps,
  insets,
  maxVisibleToasts = 3,
  maxToasts,
  isExpandable = true,
  contentWrapper,
  children,
  fullWindow = true,
}: ToastProviderProps) {
  const [store] = useState(() => new ToastStore());

  /**
   * Assigned during render (idempotent) so a `show()` from a child's mount
   * effect already respects the limit
   */
  store.setMaxToasts(maxToasts);

  // Timers only run while the provider is mounted. `mount` undoes
  // `dispose`, for effects that React runs again (StrictMode, Activity).
  useEffect(() => {
    store.mount();
    return store.dispose;
  }, [store]);

  useEffect(() => {
    store.setExpandable(isExpandable);
  }, [store, isExpandable]);

  /**
   * No toast is dismissed automatically while the app is not active
   * (in the background, or inactive on iOS, e.g. under the app switcher):
   * its timers stop and continue when the app is active again.
   */
  useEffect(() => {
    store.setSuspended(AppState.currentState !== 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      store.setSuspended(state !== 'active');
    });
    return () => subscription.remove();
  }, [store]);

  const toasts = useSignal(store.toasts);

  const isExpanded = useSignal(store.isExpanded);

  /**
   * Memoize global config to prevent unnecessary re-renders
   */
  const globalConfig = useMemo<ToastGlobalConfig | undefined>(
    () => defaultProps,
    [defaultProps]
  );

  const globalConfigRef = useRef(globalConfig);
  globalConfigRef.current = globalConfig;

  /**
   * Natural (unconstrained) height of every toast, keyed by toast ID
   */
  const heights = useSharedValue<Record<string, number>>({});

  /**
   * Number of toasts; kept for `ToastComponentProps.total`
   */
  const total = useSharedValue<number>(0);

  /**
   * Stack layout (one stack per placement) read by the animated styles on
   * the UI thread
   */
  const stack = useSharedValue<ToastStacks>(store.stack.get());

  /**
   * ID of the front toast that is being dragged, or `null`. The toast right
   * behind it shows its content during the drag, so it is readable as the
   * front one is swiped away. Reset when that toast is no longer in front,
   * e.g. after a swipe dismissal removed it.
   */
  const frontDrag = useSharedValue<string | null>(null);

  /**
   * Pushes every list change to the UI thread as one scheduled task, sent
   * inside the write that changed the list (so before React re-renders): the
   * stack layout, the count, the end of any front-toast drag, and the heights
   * of removed toasts (dropped in the same pass). A toast that mounts before
   * the task has run reads the same layout from the store (`stack.get`).
   */
  useLayoutEffect(
    () =>
      effect([store.stack], (nextStack) => {
        // The stack is copied to the UI thread once per change
        scheduleOnUI((uiStack: ToastStacks) => {
          'worklet';
          stack.set(uiStack);
          const draggedId = frontDrag.get();
          if (
            draggedId !== null &&
            uiStack.top.frontId !== draggedId &&
            uiStack.bottom.frontId !== draggedId
          ) {
            frontDrag.set(null);
          }
          total.set(uiStack.top.total + uiStack.bottom.total);
          const topPositions = uiStack.top.positions;
          const bottomPositions = uiStack.bottom.positions;
          heights.modify((value) => {
            'worklet';
            let next: Record<string, number> | undefined;
            for (const id in value) {
              if (
                topPositions[id] === undefined &&
                bottomPositions[id] === undefined
              ) {
                if (!next) next = { ...value };
                delete next[id];
              }
            }
            return (next ?? value) as typeof value;
          }, false);
        }, nextStack);
      }),
    [store, stack, total, heights, frontDrag]
  );

  /**
   * The latest wiggle request, mirrored to the UI thread. The toast it
   * names plays its wiggle animation without a React re-render.
   */
  const wiggleEvent = useSharedValue<ToastWiggleEvent>(store.wiggled.get());

  useLayoutEffect(
    () =>
      effect([store.wiggled], (event) => {
        wiggleEvent.set(event);
      }),
    [store, wiggleEvent]
  );

  /**
   * Expanded state of the stack, mirrored to the UI thread. Every toast
   * lays itself out from it there, without a React re-render.
   */
  const expandedValue = useSharedValue(store.isExpanded.get() ? 1 : 0);

  useLayoutEffect(
    () =>
      effect([store.isExpanded], (nextIsExpanded) => {
        expandedValue.set(nextIsExpanded ? 1 : 0);
      }),
    [store, expandedValue]
  );

  const expansion = useMemo<ToastExpansionControls | undefined>(
    () =>
      isExpandable
        ? {
            value: expandedValue,
            get: store.isExpanded.get,
            set: store.setExpanded,
            toggle: store.toggleExpanded,
          }
        : undefined,
    [isExpandable, expandedValue, store]
  );

  const expand = useCallback(() => store.setExpanded(true), [store]);

  const collapse = useCallback(() => store.setExpanded(false), [store]);

  const show = useCallback(
    (options: string | ToastShowOptions): string =>
      store.add(toStoreEntry(options, globalConfigRef.current)),
    [store]
  );

  /**
   * Only an ID, a list of IDs or `'all'` selects toasts. Anything else
   * hides the front toast, as no argument does: `onPress={toast.hide}`
   * passes a press event, and `ids.forEach(toast.hide)` an index, which must
   * not reach the store as the hide reason.
   */
  const hide = useCallback(
    (ids?: string | string[] | 'all') =>
      store.remove(
        typeof ids === 'string' || Array.isArray(ids) ? ids : undefined
      ),
    [store]
  );

  const wiggle = store.wiggle;

  const update = useCallback(
    (id: string, options: string | ToastUpdateOptions): boolean =>
      store.update(id, (item) => {
        const { changes, config } = resolveToastUpdate(item, options);
        if (!config) return changes;
        // Content changed: rebuild the default toast from the merged content
        return {
          ...changes,
          config,
          component: createConfigToastComponent(
            config,
            globalConfigRef.current
          ),
          placement: config.placement ?? globalConfigRef.current?.placement,
          isIndexIndependent: true,
        };
      }),
    [store]
  );

  /**
   * The latest `toast.promise()` call per toast ID
   */
  const promiseOwnersRef = useRef<ToastPromiseControls['owners']>(new Map());

  const promise = useCallback(
    <T,>(
      input: Promise<T> | (() => Promise<T>),
      options: ToastPromiseOptions<T>
    ): string =>
      runToastPromise(
        {
          show,
          hide,
          getKey: store.getKey,
          owners: promiseOwnersRef.current,
          // Replaces the toast as a whole: unlike `update`, the previous
          // content is not merged in
          replace: (id, content, callbacks) =>
            store.update(id, () => {
              const entry = toStoreEntry(content, globalConfigRef.current);
              return {
                component: entry.component,
                duration: entry.duration,
                config: entry.config,
                placement: entry.placement,
                isIndexIndependent: entry.isIndexIndependent ?? false,
                ...callbacks,
              };
            }),
        },
        input,
        options
      ),
    [store, show, hide]
  );

  const contextValue = useMemo(
    () => ({
      toast: { show, hide, update, wiggle, promise, expand, collapse },
      store,
    }),
    [show, hide, update, wiggle, promise, expand, collapse, store]
  );

  const timers = useMemo<ToastItemContextValue['timers']>(
    () => ({
      pause: store.pauseTimer,
      resume: store.resumeTimer,
      watch: store.watchTimer,
    }),
    [store]
  );

  /**
   * The overlay mounts with the first toast and unmounts a moment after the
   * last one, once its exit animation has played.
   */
  const hasToasts = toasts.length > 0;
  const [isOverlayMounted, setIsOverlayMounted] = useState(hasToasts);
  if (hasToasts && !isOverlayMounted) {
    setIsOverlayMounted(true);
  }

  useEffect(() => {
    if (hasToasts || !isOverlayMounted) return;
    const timeout = setTimeout(
      () => setIsOverlayMounted(false),
      OVERLAY_UNMOUNT_DELAY
    );
    return () => clearTimeout(timeout);
  }, [hasToasts, isOverlayMounted]);

  /**
   * Toasts stack per placement. Of each stack only the visible toasts, the
   * ones that show as a pile behind the last row while the stack is
   * expanded, and one more that fades out behind them are mounted. Toasts
   * further back are fully transparent; they stay in the store with their
   * auto-dismiss timers and mount again (without an entering animation)
   * once toasts in front of them are dismissed.
   */
  const stacks = useSignal(store.stack);

  return (
    <ToastConfigContext.Provider value={globalConfig}>
      <ToasterContext.Provider value={contextValue}>
        {children}
        {isOverlayMounted && (
          <InsetsContainer
            insets={insets}
            contentWrapper={contentWrapper}
            fullWindow={fullWindow}
            backdrop={
              // While the stack is expanded, a tap outside the toasts
              // collapses it instead of reaching the app
              isExpanded ? (
                <Pressable
                  className="absolute inset-0"
                  role="button"
                  aria-label="Collapse"
                  onPress={collapse}
                />
              ) : null
            }
          >
            <View className="flex-1 pointer-events-box-none">
              {toasts.map((toastItem, index) => {
                const group = stacks[toastItem.placement ?? 'top'];
                const position = group.positions[toastItem.id] ?? 0;
                const firstVisiblePosition = group.total - maxVisibleToasts;
                if (position < firstVisiblePosition - EXPANDED_PILE_SIZE - 1) {
                  return null;
                }
                return (
                  <ToastItemRenderer
                    key={toastItem.key}
                    toastItem={toastItem}
                    show={show}
                    hide={hide}
                    index={index}
                    total={total}
                    heights={heights}
                    stack={stack}
                    getStack={store.stack.get}
                    frontDrag={frontDrag}
                    timers={timers}
                    wiggle={wiggleEvent}
                    expansion={expansion}
                    dismiss={store.remove}
                    setPlacement={store.setPlacement}
                    maxVisibleToasts={maxVisibleToasts}
                    isBehindStack={position < firstVisiblePosition}
                    isStacked={
                      // Without readable content: behind the front toast,
                      // or in the pile behind the rows of an expanded stack
                      isExpanded
                        ? position < firstVisiblePosition
                        : group.frontId !== toastItem.id
                    }
                  />
                );
              })}
            </View>
          </InsetsContainer>
        )}
      </ToasterContext.Provider>
    </ToastConfigContext.Provider>
  );
}

/**
 * Hook to access toast functionality
 *
 * @returns Object containing toast manager and visibility state
 *
 * @example
 * ```tsx
 * const { toast, isToastVisible } = useToast();
 *
 * // Show a toast
 * toast.show({ component: (props) => <Toast {...props}>Hello</Toast> });
 *
 * // Hide a toast
 * toast.hide('my-toast');
 *
 * // Check if any toast is visible
 * if (isToastVisible) {
 *   console.log('A toast is currently displayed');
 * }
 * ```
 */
export function useToast(): ToasterContextValue {
  const context = useContext(ToasterContext);

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider provider');
  }

  const { toast, store } = context;

  const [, forceRender] = useReducer((count: number) => count + 1, 0);

  /**
   * Whether this component read `isToastVisible`, and the value it read.
   * Only components that read it re-render when it changes, so components
   * that only call `toast.show()` / `toast.hide()` never re-render when the
   * first toast appears or the last one leaves.
   */
  const isVisibilityReadRef = useRef(false);
  const renderedVisibilityRef = useRef(false);

  useEffect(() => {
    // `isVisible` only notifies when the value flips
    const onChange = () => {
      if (
        isVisibilityReadRef.current &&
        store.isVisible.get() !== renderedVisibilityRef.current
      ) {
        forceRender();
      }
    };
    const unsubscribe = store.isVisible.subscribe(onChange);
    // Catch a change that happened between render and subscription
    onChange();
    return unsubscribe;
  }, [store]);

  return {
    toast,
    // A getter, so reading the value subscribes this component to its changes
    get isToastVisible() {
      const value = store.isVisible.get();
      isVisibilityReadRef.current = true;
      renderedVisibilityRef.current = value;
      return value;
    },
  };
}
