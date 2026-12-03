import type { ReactElement, ReactNode } from 'react';
import type { ToastBaseConfig } from '../../components/toast/toast.base-types';

/** Global toast configuration, for `ToastProvider` `defaultProps` */
export interface ToastGlobalConfig extends ToastBaseConfig {}

/** Distance from each screen edge to the toasts */
export interface ToastInsets {
  /** @default safe area top (+12 on Android) */
  top?: number;
  /** @default safe area bottom + 6 (iOS) or + 12 (Android) */
  bottom?: number;
  /** @default safe area left + 12 */
  left?: number;
  /** @default safe area right + 12 */
  right?: number;
}

export interface ToastProviderProps {
  /** React Native only (FullWindowOverlay): NitroUI toasts always render in their own layer. */
  disableFullWindowOverlay?: boolean;
  /** React Native only: accepted for API parity. */
  unstable_accessibilityContainerViewIsModal?: boolean;
  /** Defaults for every toast */
  defaultProps?: ToastGlobalConfig;
  insets?: ToastInsets;
  /** Toasts drawn at once; the ones behind fade out. @default 3 */
  maxVisibleToasts?: number;
  /** The most toasts kept; showing another hides the oldest. @default unlimited */
  maxToasts?: number;
  /** Wraps each toast's content (e.g. extra providers) */
  contentWrapper?: (children: ReactNode) => ReactElement;
  children?: ReactNode;
}

/** Props a toast `component` receives */
export interface ToastComponentProps {
  id: string;
  /** The toast's position in the stack (0 = oldest) */
  index: number;
  /** Toasts in the stack */
  total: number;
  /** Natural heights by toast id. The stack runs natively, so this stays empty. */
  heights: Readonly<Record<string, number>>;
  maxVisibleToasts?: number;
  show: (options: string | ToastShowOptions) => string;
  hide: (ids?: string | string[] | 'all') => void;
}

export interface ToastShowConfig extends ToastBaseConfig {
  /** Milliseconds before it hides itself, or `'persistent'`. @default 4000 */
  duration?: number | 'persistent';
  /** Showing a toast with the id of one already shown does nothing and returns that id. */
  id?: string;
  label?: string;
  description?: string;
  actionLabel?: string;
  onActionPress?: (helpers: {
    show: (options: string | ToastShowOptions) => string;
    hide: (ids?: string | string[] | 'all') => void;
  }) => void;
  icon?: ReactNode;
  onShow?: () => void;
  onHide?: () => void;
}

export interface ToastShowOptionsWithComponent {
  id?: string;
  component: (props: ToastComponentProps) => ReactElement;
  duration?: number | 'persistent';
  onShow?: () => void;
  onHide?: () => void;
}

export type ToastShowOptions = ToastShowOptionsWithComponent | (ToastShowConfig & { component?: never });

/** A queued toast */
export interface ToastItem {
  id: string;
  component: (props: ToastComponentProps) => ReactElement;
  duration?: number | 'persistent';
  onShow?: () => void;
  onHide?: () => void;
  /** String and config toasts keep the index they were shown with. */
  isIndexIndependent?: boolean;
}

export interface ToastManager {
  /** Shows a toast and returns its id */
  show: (options: string | ToastShowOptions) => string;
  /** No argument: the front toast; `'all'`; an id; or several ids */
  hide: (ids?: string | string[] | 'all') => void;
}

export interface ToasterContextValue {
  toast: ToastManager;
  /** Whether any toast is shown. Reading it re-renders the component when it changes. */
  isToastVisible: boolean;
}
