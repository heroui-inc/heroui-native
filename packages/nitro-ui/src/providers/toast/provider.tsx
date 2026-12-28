import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  RendererContext,
  RootLayoutContext,
  ViewControllerContext,
  useRootContext,
  useSafeAreaInsets,
  viewPropsSetters,
  type ReactRoot,
  type ViewProps,
} from 'nitro-ui-renderer';
import type { ViewController } from 'nitro-ui-renderer/hybrids';
import { Platform } from 'nitro-ui-core';
import { ToastItemView, ToastStackView, ToastStackViewHost } from 'heroui-nitro-toast';
import { DefaultToast } from '../../components/toast/toast';
import { ToastConfigContext } from './toast-config.context';
import { ToastItemContext } from './toast-item.context';
import { DEFAULT_TOAST_DURATION, ToastStore, type ToastEntry } from './toast-store';
import type {
  ToastComponentProps,
  ToasterContextValue,
  ToastGlobalConfig,
  ToastItem,
  ToastProviderProps,
  ToastShowConfig,
  ToastShowOptions,
  ToastShowOptionsWithComponent,
} from './types';

const ToasterContext = createContext<{ toast: ToasterContextValue['toast']; store: ToastStore } | null>(null);

/** The stack runs natively, so toast components get no heights. */
const NO_HEIGHTS: Readonly<Record<string, number>> = Object.freeze({});

/** Global config with the defined local values on top */
function mergeToastConfig(
  globalConfig: ToastGlobalConfig | undefined,
  localConfig: Partial<ToastGlobalConfig>
): Partial<ToastGlobalConfig> {
  const result: Partial<ToastGlobalConfig> = { ...globalConfig };
  if (localConfig.variant !== undefined) result.variant = localConfig.variant;
  if (localConfig.placement !== undefined) result.placement = localConfig.placement;
  if (localConfig.isSwipeable !== undefined) result.isSwipeable = localConfig.isSwipeable;
  if (localConfig.animation !== undefined) result.animation = localConfig.animation;
  return result;
}

function createStringToastComponent(label: string, globalConfig: ToastGlobalConfig | undefined) {
  return (props: ToastComponentProps) => {
    const config = mergeToastConfig(globalConfig, { variant: 'default' });
    return (
      <DefaultToast
        {...props}
        label={label}
        variant={config.variant}
        placement={config.placement}
        isSwipeable={config.isSwipeable}
        animation={config.animation}
      />
    );
  };
}

function createConfigToastComponent(config: ToastShowConfig, globalConfig: ToastGlobalConfig | undefined) {
  return (props: ToastComponentProps) => {
    const merged = mergeToastConfig(globalConfig, {
      variant: config.variant,
      placement: config.placement,
      isSwipeable: config.isSwipeable,
      animation: config.animation,
    });
    return (
      <DefaultToast
        {...props}
        variant={merged.variant}
        placement={merged.placement}
        isSwipeable={merged.isSwipeable}
        animation={merged.animation}
        label={config.label}
        description={config.description}
        actionLabel={config.actionLabel}
        onActionPress={config.onActionPress}
        icon={config.icon}
      />
    );
  };
}

/**
 * The three `toast.show()` forms as a queue entry:
 * 1. `toast.show('Saved')`
 * 2. `toast.show({ label, variant, ... })`
 * 3. `toast.show({ component: (props) => <Toast {...props}>...</Toast> })`
 */
function toItem(
  options: string | ToastShowOptions,
  globalConfig: ToastGlobalConfig | undefined
): Omit<ToastItem, 'id'> & { id?: string } {
  if (typeof options === 'string') {
    return {
      component: createStringToastComponent(options, globalConfig),
      duration: DEFAULT_TOAST_DURATION,
      isIndexIndependent: true,
    };
  }
  if (!('component' in options) || options.component === undefined) {
    const config = options as ToastShowConfig;
    return {
      id: config.id,
      component: createConfigToastComponent(config, globalConfig),
      duration: config.duration ?? DEFAULT_TOAST_DURATION,
      onShow: config.onShow,
      onHide: config.onHide,
      isIndexIndependent: true,
    };
  }
  const withComponent = options as ToastShowOptionsWithComponent;
  return {
    id: withComponent.id,
    component: withComponent.component,
    duration: withComponent.duration ?? DEFAULT_TOAST_DURATION,
    onShow: withComponent.onShow,
    onHide: withComponent.onHide,
  };
}

/** The native duration: milliseconds, or -1 to stay (`'persistent'`, `Infinity`, invalid numbers). */
function toNativeDuration(duration: ToastItem['duration']): number {
  return typeof duration === 'number' && !Number.isNaN(duration) && duration >= 0 && duration !== Infinity
    ? duration
    : -1;
}

/** The page's width, followed as it changes. */
function usePageWidth(controller: ViewController) {
  const store = useMemo(
    () => ({
      get: () => controller.view.getFrame().width,
      subscribe: (onChange: () => void) => controller.addOnSizeChangedListener(onChange).remove,
    }),
    [controller]
  );
  return useSyncExternalStore(store.subscribe, store.get);
}

// --------------------------------------------------

interface ToastItemHostProps {
  entry: ToastEntry;
  index: number;
  total: number;
  width: number;
  maxVisibleToasts: number;
  controller: ViewController;
  show: ToastComponentProps['show'];
  hide: ToastComponentProps['hide'];
  contentWrapper: ((children: ReactNode) => ReactElement) | undefined;
}

/** Renders one toast's content into its native item view (an independent React root). */
function ToastItemHost({
  entry,
  index,
  total,
  width,
  maxVisibleToasts,
  controller,
  show,
  hide,
  contentWrapper,
}: ToastItemHostProps) {
  const renderer = useContext(RendererContext);
  if (renderer === undefined) throw new Error('ToastProvider must be rendered inside a NitroUI root.');
  const { item, view } = entry;
  const root = useMemo<ReactRoot>(() => ({ rootView: view }), [view]);
  const requestLayout = useCallback(() => renderer.requestPortalLayout(root), [renderer, root]);
  const portalKey = useId();

  // The toast is as wide as the stack; its height comes from the content.
  const rootLayout = useRef<ViewProps['layout']>(undefined);
  useLayoutEffect(() => {
    const next = { width };
    viewPropsSetters.layout!(view, next, rootLayout.current);
    rootLayout.current = next;
    requestLayout();
  }, [view, width, requestLayout]);

  const [mountIndex] = useState(index);
  const contentIndex = item.isIndexIndependent ? mountIndex : index;
  const content = useMemo(
    () =>
      item.component({ id: item.id, index: contentIndex, total, heights: NO_HEIGHTS, maxVisibleToasts, show, hide }),
    [item, contentIndex, total, maxVisibleToasts, show, hide]
  );

  return renderer.createPortal(
    <RootLayoutContext.Provider value={requestLayout}>
      <ViewControllerContext.Provider value={controller}>
        <ToastItemContext.Provider value={view}>{contentWrapper ? contentWrapper(content) : content}</ToastItemContext.Provider>
      </ViewControllerContext.Provider>
    </RootLayoutContext.Provider>,
    root,
    portalKey
  );
}

// --------------------------------------------------

/**
 * Wraps your app to enable toasts, like heroui-native's `ToastProvider`. The queue, timers, stack
 * layout, motion and swipe run natively in a layer above everything (heroui-nitro-toast); each
 * toast's content renders here through its own React root.
 */
export function ToastProvider({
  defaultProps,
  insets,
  maxVisibleToasts = 3,
  maxToasts,
  contentWrapper,
  children,
}: ToastProviderProps) {
  const [store] = useState(() => new ToastStore());
  const [stack] = useState(() => new ToastStackView());
  const { entries, activeCount } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const globalConfigRef = useRef(defaultProps);
  globalConfigRef.current = defaultProps;
  const controller = useRootContext();
  const pageWidth = usePageWidth(controller);

  // The stack's events keep the store in step: removed toasts start leaving (`onHide`), exited ones unmount.
  useLayoutEffect(() => {
    stack.onToastRemoved = (id) => store.markLeaving(id)?.item.onHide?.();
    stack.onToastExited = (id) => store.removeLeaving(id);
    return () => {
      stack.onToastRemoved = undefined;
      stack.onToastExited = undefined;
      stack.hideAll();
    };
  }, [stack, store]);

  const safeArea = useSafeAreaInsets();
  const finalInsets = useMemo(
    () => ({
      top: insets?.top ?? safeArea.top + (Platform.OS === 'ios' ? 0 : 12),
      bottom: insets?.bottom ?? safeArea.bottom + (Platform.OS === 'ios' ? 6 : 12),
      left: insets?.left ?? safeArea.left + 12,
      right: insets?.right ?? safeArea.right + 12,
    }),
    [insets?.top, insets?.bottom, insets?.left, insets?.right, safeArea]
  );
  const width = Math.max(pageWidth - finalInsets.left - finalInsets.right, 0);
  const widthRef = useRef(width);
  widthRef.current = width;
  useLayoutEffect(() => {
    stack.insets = finalInsets;
  }, [stack, finalInsets]);
  useLayoutEffect(() => {
    stack.maxVisibleToasts = maxVisibleToasts;
    stack.maxToasts =
      typeof maxToasts === 'number' && Number.isFinite(maxToasts) && maxToasts >= 1 ? Math.floor(maxToasts) : undefined;
  }, [stack, maxVisibleToasts, maxToasts]);

  const show = useCallback(
    (options: string | ToastShowOptions): string => {
      const next = toItem(options, globalConfigRef.current);
      if (next.id !== undefined) {
        const existing = store.findActive(String(next.id));
        if (existing !== undefined) return existing;
      }
      const item: ToastItem = { ...next, id: next.id ?? store.nextId() };
      const view = new ToastItemView();
      // The width comes first: content laid out before it wraps every word, and the card would
      // start from that tall height.
      viewPropsSetters.layout!(view, { width: widthRef.current }, undefined);
      store.add({ item, view, isLeaving: false });
      // Toasts over `maxToasts` are hidden (their `onHide` runs) before this one's `onShow`.
      stack.show(view, item.id, toNativeDuration(item.duration));
      item.onShow?.();
      return item.id;
    },
    [store, stack]
  );

  const hide = useCallback(
    (ids?: string | string[] | 'all') => {
      if (ids === undefined) stack.hideFront();
      else if (ids === 'all') stack.hideAll();
      else stack.hide((Array.isArray(ids) ? ids : [ids]).map(String));
    },
    [stack]
  );

  const contextValue = useMemo(() => ({ toast: { show, hide }, store }), [show, hide, store]);

  let activeIndex = 0;
  return (
    <ToastConfigContext.Provider value={defaultProps}>
      <ToasterContext.Provider value={contextValue}>
        {children}
        <ToastStackViewHost stack={stack} layout={{ position: 'absolute', width: 0, height: 0 }} />
        {entries.map((entry) => (
          <ToastItemHost
            key={entry.item.id + (entry.isLeaving ? ':leaving' : '')}
            entry={entry}
            index={entry.isLeaving ? activeIndex : activeIndex++}
            total={activeCount}
            width={width}
            maxVisibleToasts={maxVisibleToasts}
            controller={controller}
            show={show}
            hide={hide}
            contentWrapper={contentWrapper}
          />
        ))}
      </ToasterContext.Provider>
    </ToastConfigContext.Provider>
  );
}

/**
 * The toast manager and whether a toast is shown, like heroui-native's `useToast`. Only
 * components that read `isToastVisible` re-render when it changes.
 */
export function useToast(): ToasterContextValue {
  const context = useContext(ToasterContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider provider');
  const { toast, store } = context;
  const [, forceRender] = useReducer((count: number) => count + 1, 0);
  const isVisibilityReadRef = useRef(false);
  const renderedVisibilityRef = useRef(false);

  useEffect(() => {
    const onChange = () => {
      if (isVisibilityReadRef.current && store.getSnapshot().activeCount > 0 !== renderedVisibilityRef.current) {
        forceRender();
      }
    };
    const unsubscribe = store.subscribe(onChange);
    onChange();
    return unsubscribe;
  }, [store]);

  return {
    toast,
    get isToastVisible() {
      const value = store.getSnapshot().activeCount > 0;
      isVisibilityReadRef.current = true;
      renderedVisibilityRef.current = value;
      return value;
    },
  };
}
