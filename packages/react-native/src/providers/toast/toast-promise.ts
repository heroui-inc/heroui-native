import { DEFAULT_TOAST_DURATION } from './toast-store';
import type {
  ToastPromiseOptions,
  ToastPromiseState,
  ToastShowOptions,
} from './types';

/**
 * A toast as `toast.promise()` shows it in one state: show options without
 * the ID and the callbacks, which belong to the promise toast as a whole
 */
export type ToastPromiseContent = Exclude<ToastShowOptions, string>;

/**
 * What `runToastPromise` needs from the provider
 */
export interface ToastPromiseControls {
  /** Shows a new toast; returns its ID */
  show: (options: ToastShowOptions) => string;
  /**
   * Replaces the whole content of a shown toast (nothing is merged) and
   * restarts its timer. Returns `false` when no toast with this ID is shown.
   */
  replace: (
    id: string,
    content: ToastPromiseContent,
    callbacks?: { onHide: ToastPromiseOptions['onHide'] }
  ) => boolean;
  /** Hides a toast */
  hide: (id: string) => void;
  /**
   * Key of the shown toast with this ID. A later toast that was given the
   * same ID has a different key.
   */
  getKey: (id: string) => string | undefined;
  /**
   * The latest `toast.promise()` call per toast ID. A promise only settles
   * its toast while it is still the latest one for that ID.
   */
  owners: Map<string, object>;
}

/**
 * Presentation options given once for all states of a promise toast
 */
function getSharedConfig(
  options: ToastPromiseOptions<any>
): Pick<
  ToastPromiseOptions,
  'placement' | 'isSwipeable' | 'swipeDirection' | 'animation'
> {
  const shared: Pick<
    ToastPromiseOptions,
    'placement' | 'isSwipeable' | 'swipeDirection' | 'animation'
  > = {};
  if (options.placement !== undefined) shared.placement = options.placement;
  if (options.isSwipeable !== undefined) {
    shared.isSwipeable = options.isSwipeable;
  }
  if (options.swipeDirection !== undefined) {
    shared.swipeDirection = options.swipeDirection;
  }
  if (options.animation !== undefined) shared.animation = options.animation;
  return shared;
}

/**
 * The toast shown while the promise is pending. It is always persistent:
 * the duration only starts counting once the promise has settled.
 */
export function getPromiseLoadingContent(
  options: ToastPromiseOptions<any>
): ToastPromiseContent {
  const { loading } = options;

  if (typeof loading === 'string') {
    return {
      ...getSharedConfig(options),
      label: loading,
      isLoading: true,
      duration: 'persistent',
    };
  }

  if (loading.component !== undefined) {
    return { component: loading.component, duration: 'persistent' };
  }

  return {
    ...getSharedConfig(options),
    isLoading: true,
    ...loading,
    duration: 'persistent',
  };
}

/**
 * The toast shown once the promise has settled, or `undefined` when the
 * options have nothing for that outcome (the toast is hidden then).
 *
 * A string or config without a variant gets the `success` variant when the
 * promise fulfilled and `danger` when it rejected. The duration is the
 * state's own, then the one given for the whole promise toast, then the
 * default.
 */
export function getPromiseSettledContent<T>(
  options: ToastPromiseOptions<T>,
  outcome: 'success' | 'error',
  value: unknown
): ToastPromiseContent | undefined {
  const source = options[outcome];
  const state: ToastPromiseState | undefined | null =
    typeof source === 'function'
      ? (source as (value: unknown) => ToastPromiseState)(value)
      : source;

  if (state === undefined || state === null) return undefined;

  const variant = outcome === 'success' ? 'success' : 'danger';
  const fallbackDuration = options.duration ?? DEFAULT_TOAST_DURATION;

  if (typeof state === 'string') {
    return {
      ...getSharedConfig(options),
      variant,
      label: state,
      duration: fallbackDuration,
    };
  }

  if (state.component !== undefined) {
    return {
      component: state.component,
      duration: state.duration ?? fallbackDuration,
    };
  }

  return {
    ...getSharedConfig(options),
    variant,
    ...state,
    duration: state.duration ?? fallbackDuration,
  };
}

/**
 * Shows a toast that follows a promise: the loading state while it is
 * pending, then the success or error state.
 *
 * - With the ID of a toast that is already shown, that toast is taken over
 *   and switched to the loading state.
 * - Each state replaces the previous one as a whole; nothing is merged.
 * - A toast that was hidden while the promise was pending stays hidden,
 *   also when its ID has been given to another toast since.
 * - When several promises are given the same ID, only the latest one
 *   settles the toast.
 *
 * @returns The ID of the toast
 */
export function runToastPromise<T>(
  controls: ToastPromiseControls,
  promise: Promise<T> | (() => Promise<T>),
  options: ToastPromiseOptions<T>
): string {
  const { show, replace, hide, getKey, owners } = controls;

  const loadingContent = getPromiseLoadingContent(options);

  let id: string;
  if (
    options.id !== undefined &&
    replace(options.id, loadingContent, { onHide: options.onHide })
  ) {
    id = options.id;
  } else {
    id = show({
      ...loadingContent,
      id: options.id,
      onShow: options.onShow,
      onHide: options.onHide,
    } as ToastShowOptions);
  }

  const owner = {};
  owners.set(id, owner);
  // The toast this promise drives. If it is hidden meanwhile and its ID is
  // given to another toast, that toast is not this promise's to change.
  const key = getKey(id);

  const settle = (outcome: 'success' | 'error', value: unknown) => {
    if (owners.get(id) !== owner) return;
    owners.delete(id);
    if (getKey(id) !== key) return;

    let content: ToastPromiseContent | undefined;
    try {
      content = getPromiseSettledContent(options, outcome, value);
    } catch (error) {
      // A `success` / `error` function that throws must not leave the
      // toast in the loading state forever
      hide(id);
      throw error;
    }

    if (content) {
      replace(id, content);
    } else {
      hide(id);
    }
  };

  let pending: Promise<T>;
  try {
    pending = Promise.resolve(
      typeof promise === 'function' ? promise() : promise
    );
  } catch (error) {
    // A function that throws before it returns a promise counts as a
    // rejection
    pending = Promise.reject(error);
  }

  pending.then(
    (value) => settle('success', value),
    (error) => settle('error', error)
  );

  return id;
}
