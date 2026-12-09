import type { ToastPlacement } from '../../components/toast/toast.base-types';
import {
  computed,
  signal,
  type ReadonlySignal,
} from '../../helpers/internal/store';
import type { ToastHideReason, ToastItem } from './types';

/**
 * Default time in milliseconds before a toast hides itself
 */
export const DEFAULT_TOAST_DURATION = 4000;

/**
 * Stack state the animated styles read on the UI thread. Written as one
 * object so the count, the per-toast positions and the front toast always
 * describe the same list.
 */
export interface ToastStackState {
  /**
   * Number of toasts in the stack, including queued ones behind it
   */
  total: number;
  /**
   * Index of every toast in the stack, keyed by toast ID
   */
  positions: Record<string, number>;
  /**
   * ID of the front (newest) toast, or `undefined` when the stack is empty
   */
  frontId: string | undefined;
}

/**
 * The latest request to wiggle a toast. `token` grows with every request,
 * so wiggling the same toast twice is seen as two requests.
 */
export interface ToastWiggleEvent {
  /** ID of the toast to wiggle; `undefined` before the first request */
  id: string | undefined;
  /** Number of the request, counted up from 1 */
  token: number;
}

/**
 * A toast item as accepted by `ToastStore.add`, before the store assigns
 * its ID, key and version
 */
export type ToastStoreEntry = Omit<ToastItem, 'id' | 'key' | 'version'> & {
  id?: string;
};

/**
 * Auto-dismiss timer of a toast, as reported to `watchTimer` listeners
 */
export interface ToastTimerState {
  /** Full duration of the toast in milliseconds */
  total: number;
  /** Time left in milliseconds, at the moment the state was read */
  remaining: number;
  /**
   * Whether the time is running down. `false` while the timer is stopped:
   * the toast is held or dragged, the stack is expanded or the app is in
   * the background.
   */
  isRunning: boolean;
}

type ToastTimerListener = (state: ToastTimerState | undefined) => void;

interface ToastTimer {
  timeout: ReturnType<typeof setTimeout> | undefined;
  /** Time left when the timer was last started or paused */
  remaining: number;
  /** When the running timer was started, for computing the time left */
  startedAt: number;
}

/**
 * The stacks of a provider: toasts at the top of the screen and toasts at
 * the bottom stack separately, each with its own front toast.
 */
export interface ToastStacks {
  top: ToastStackState;
  bottom: ToastStackState;
}

/**
 * Placement of a toast whose placement is not known yet
 */
const DEFAULT_PLACEMENT: ToastPlacement = 'top';

/**
 * Builds the stack layout of the toasts with one placement. Returns
 * `previous` when it already describes them, so a change that keeps the
 * toasts and their order (an update of one toast) does not reach the UI
 * thread.
 */
function toStackState(
  toasts: readonly ToastItem[],
  placement: ToastPlacement,
  previous: ToastStackState | undefined
): ToastStackState {
  const positions: Record<string, number> = {};
  let total = 0;
  let frontId: string | undefined;
  let isSame = previous !== undefined;
  for (const toast of toasts) {
    if ((toast.placement ?? DEFAULT_PLACEMENT) !== placement) continue;
    positions[toast.id] = total;
    if (isSame && previous!.positions[toast.id] !== total) isSame = false;
    frontId = toast.id;
    total += 1;
  }
  if (isSame && previous!.total === total) return previous!;
  return { total, positions, frontId };
}

/**
 * Builds the stacks of a toast list, keeping every stack (and the whole
 * object) that did not change
 */
function toStacks(
  toasts: readonly ToastItem[],
  previous: ToastStacks | undefined
): ToastStacks {
  const top = toStackState(toasts, 'top', previous?.top);
  const bottom = toStackState(toasts, 'bottom', previous?.bottom);
  if (previous && top === previous.top && bottom === previous.bottom) {
    return previous;
  }
  return { top, bottom };
}

/**
 * Runs every callback, also when one of them throws, and throws the first
 * error afterwards. A callback of one toast must not keep the callbacks of
 * the others from running.
 */
function runCallbacks(callbacks: readonly (() => void)[]): void {
  let firstError: unknown;
  let hasError = false;
  for (const callback of callbacks) {
    try {
      callback();
    } catch (error) {
      if (!hasError) {
        hasError = true;
        firstError = error;
      }
    }
  }
  if (hasError) throw firstError;
}

/**
 * Changes `ToastStore.update` applies to a shown toast: any field of the
 * item except its ID. A key that is present replaces the current value, also
 * when it is `undefined`.
 */
export type ToastStoreUpdate = Partial<
  Omit<ToastItem, 'id' | 'key' | 'version'>
>;

/**
 * Whether a duration schedules an auto-dismiss: a finite, non-negative
 * number. `'persistent'`, `Infinity` and invalid numbers keep the toast until
 * it is hidden manually.
 */
function hasAutoDismiss(duration: ToastItem['duration']): duration is number {
  return (
    typeof duration === 'number' &&
    !Number.isNaN(duration) &&
    duration >= 0 &&
    duration !== Infinity
  );
}

/**
 * Time after which a toast is dismissed automatically, or `undefined` when
 * it stays until it is hidden manually. A default toast in the loading
 * state (`config.isLoading`) is never dismissed automatically: its duration
 * starts counting when an update ends the loading state.
 */
function getAutoDismissDuration(item: ToastItem): number | undefined {
  if (item.config?.isLoading) return undefined;
  return hasAutoDismiss(item.duration) ? item.duration : undefined;
}

/**
 * Framework-agnostic toast state for one `ToastProvider`.
 *
 * Owns the toast list, the auto-dismiss timers and `onShow` / `onHide`
 * callbacks. The state is exposed as signals (`helpers/internal/store`):
 * React reads `toasts` with `useSignal`, the UI thread gets `stack`, and
 * `isVisible` only notifies when the first toast appears or the last one
 * leaves. All public methods are stable arrow functions, so they can be
 * handed to components without breaking memoization.
 */
export class ToastStore {
  private readonly list = signal<readonly ToastItem[]>([]);

  /**
   * Toasts in the order they were shown; the last one is the front toast.
   * A new array on every change.
   */
  readonly toasts: ReadonlySignal<readonly ToastItem[]> = this.list;

  private lastStacks: ToastStacks | undefined;

  /**
   * Stack layout of the current list, one stack per placement, for the
   * animated styles on the UI thread. Derived lazily; a new object whenever
   * a toast is added, removed or moved, the same object when a toast is
   * only updated.
   */
  readonly stack: ReadonlySignal<ToastStacks> = computed(
    [this.list],
    (toasts) => (this.lastStacks = toStacks(toasts, this.lastStacks))
  );

  /**
   * Whether any toast is shown. Subscribers are only notified when the
   * value flips.
   */
  readonly isVisible: ReadonlySignal<boolean> = computed(
    [this.list],
    (toasts) => toasts.length > 0
  );

  private readonly wiggleEvent = signal<ToastWiggleEvent>({
    id: undefined,
    token: 0,
  });

  /**
   * The latest wiggle request, for the animation on the UI thread
   */
  readonly wiggled: ReadonlySignal<ToastWiggleEvent> = this.wiggleEvent;

  private readonly expanded = signal(false);

  /**
   * Whether the stack is expanded: the toasts are laid out one after
   * another at their own height instead of stacked behind the front toast.
   * No toast is dismissed automatically while the stack is expanded.
   */
  readonly isExpanded: ReadonlySignal<boolean> = this.expanded;

  /**
   * Whether the stack can be expanded at all
   */
  private isExpandable = true;

  /**
   * Whether auto-dismiss is suspended because the app is not in the
   * foreground
   */
  private suspended = false;

  /**
   * Whether the owning provider is unmounted. No timer runs then.
   */
  private disposed = false;

  private readonly timers = new Map<string, ToastTimer>();

  /**
   * Listeners for the timer of a toast, keyed by toast ID
   */
  private readonly timerListeners = new Map<string, Set<ToastTimerListener>>();

  /**
   * Toasts whose auto-dismiss is paused (e.g. held or dragged). Kept apart
   * from the timers so a toast that gets its first timer while it is paused
   * (a persistent toast updated to a finite duration) stays paused.
   */
  private readonly paused = new Set<string>();

  private idCounter = 0;

  /**
   * Counts the toasts ever added, for their keys
   */
  private keyCounter = 0;

  /**
   * Upper bound on queued toasts; `undefined` keeps every toast
   */
  private maxToasts: number | undefined;

  // --------------------------------------------------
  // Configuration

  /**
   * Sets how many toasts the queue keeps. When a new toast would exceed it,
   * the oldest toasts are hidden as if `hide(id)` had been called for them.
   * Values that are not a positive finite number turn the limit off.
   * Applies from the next `add` onwards; already queued toasts are kept.
   */
  setMaxToasts = (maxToasts: number | undefined): void => {
    this.maxToasts =
      typeof maxToasts === 'number' &&
      Number.isFinite(maxToasts) &&
      maxToasts >= 1
        ? Math.floor(maxToasts)
        : undefined;
  };

  /**
   * Sets whether the stack can be expanded. Turning it off collapses an
   * expanded stack.
   */
  setExpandable = (isExpandable: boolean): void => {
    this.isExpandable = isExpandable;
    if (!isExpandable) this.setExpanded(false);
  };

  // --------------------------------------------------
  // Mutations

  /**
   * Adds a toast and starts its auto-dismiss timer (a toast in the loading
   * state gets none).
   *
   * When `entry.id` matches a toast that is already shown, nothing is
   * added: that toast wiggles (see `wiggle`) and its ID is returned.
   *
   * When a `maxToasts` limit is set and the new toast exceeds it, the oldest
   * toasts are removed in the same write (so the stack never renders over
   * the limit) and their `onHide` callbacks run before the new `onShow`.
   *
   * @returns The ID of the shown (or already shown) toast
   */
  add = (entry: ToastStoreEntry): string => {
    if (entry.id !== undefined) {
      const existing = this.list
        .get()
        .find((toast) => String(toast.id) === String(entry.id));
      if (existing) {
        this.wiggle(existing.id);
        return existing.id;
      }
    }

    const id = entry.id ?? `toast-${Date.now()}-${this.idCounter++}`;
    // The key is new for every toast, also when an ID is used again: a toast
    // shown again from the `onHide` of its predecessor must mount fresh
    const item: ToastItem = {
      ...entry,
      id,
      key: `${id}:${this.keyCounter++}`,
      version: 0,
    };

    const next = [...this.list.get(), item];
    const overflow =
      this.maxToasts === undefined ? 0 : next.length - this.maxToasts;
    const dropped = overflow > 0 ? next.slice(0, overflow) : [];

    dropped.forEach((toast) => this.forget(toast.id));

    this.list.set(overflow > 0 ? next.slice(overflow) : next);
    this.collapseIfNothingToExpand();

    /**
     * The timer starts before the callbacks run, so a callback that updates
     * or hides the new toast finds it in a consistent state, and one that
     * throws does not leave it without a timer.
     *
     * `duration: 0` is scheduled like any other duration, so the toast is
     * dismissed on the next macrotask rather than inside the caller's
     * `show()` call.
     */
    const duration = getAutoDismissDuration(item);
    if (duration !== undefined) {
      this.startTimer(id, duration);
    }

    runCallbacks([
      ...dropped.map((toast) => () => toast.onHide?.('limit')),
      () => item.onShow?.(),
    ]);

    return id;
  };

  /**
   * Removes one or more toasts and calls their `onHide` callbacks.
   * - No argument: hides the last (front) toast
   * - `'all'`: hides every toast
   * - ID or array of IDs: hides those toasts
   *
   * `reason` is passed to `onHide`. It defaults to `'programmatic'`: this
   * is the `toast.hide()` apps call.
   */
  remove = (
    ids?: string | string[] | 'all',
    reason: ToastHideReason = 'programmatic'
  ): void => {
    const toasts = this.list.get();
    if (toasts.length === 0) return;

    let toRemove: ToastItem[];
    if (ids === 'all') {
      toRemove = [...toasts];
    } else if (ids === undefined) {
      const front = toasts[toasts.length - 1];
      toRemove = front ? [front] : [];
    } else {
      const idSet = new Set(
        (Array.isArray(ids) ? ids : [ids]).map((id) => String(id))
      );
      toRemove = toasts.filter((toast) => idSet.has(String(toast.id)));
    }

    if (toRemove.length === 0) return;

    toRemove.forEach((toast) => this.forget(toast.id));

    const removedIds = new Set(toRemove.map((toast) => toast.id));
    this.list.set(
      ids === 'all' ? [] : toasts.filter((toast) => !removedIds.has(toast.id))
    );
    this.collapseIfNothingToExpand();

    runCallbacks(toRemove.map((toast) => () => toast.onHide?.(reason)));
  };

  /**
   * Changes a shown toast in place: it keeps its ID and its position in the
   * stack. `changes` is an object, or a function that builds it from the
   * current item.
   *
   * The auto-dismiss timer restarts with the toast's (possibly new)
   * duration, so the updated content stays on screen for the full time; a
   * toast that is paused stays paused and gets the full time when it
   * resumes. A toast that is (still) in the loading state after the update
   * has no timer. `onShow` is not called again. The `version` of the item
   * goes up by one.
   *
   * @returns `false` when no toast with this ID is shown
   */
  update = (
    id: string,
    changes: ToastStoreUpdate | ((item: ToastItem) => ToastStoreUpdate)
  ): boolean => {
    const toasts = this.list.get();
    const index = toasts.findIndex((toast) => String(toast.id) === String(id));
    const current = toasts[index];
    if (!current) return false;

    const item: ToastItem = {
      ...current,
      ...(typeof changes === 'function' ? changes(current) : changes),
      id: current.id,
      key: current.key,
      version: current.version + 1,
    };

    const next = [...toasts];
    next[index] = item;
    this.list.set(next);

    const duration = getAutoDismissDuration(item);
    if (duration !== undefined) {
      this.startTimer(item.id, duration);
    } else {
      this.clearTimer(item.id);
    }

    return true;
  };

  /**
   * Tells the store which edge of the screen a toast sits at, so it joins
   * the stack of that edge. `Toast` reports the placement it renders with:
   * for a custom component the store cannot know it otherwise. Does not
   * count as an update: the version and the timer stay as they are.
   */
  setPlacement = (id: string, placement: ToastPlacement): void => {
    const toasts = this.list.get();
    const index = toasts.findIndex((toast) => toast.id === id);
    const current = toasts[index];
    if (!current || (current.placement ?? DEFAULT_PLACEMENT) === placement) {
      return;
    }

    const next = [...toasts];
    next[index] = { ...current, placement };
    this.list.set(next);
    this.collapseIfNothingToExpand();
  };

  /**
   * Key of the shown toast with this ID; `undefined` when there is none.
   * It tells a toast from a later one that was given the same ID.
   */
  getKey = (id: string): string | undefined =>
    this.list.get().find((toast) => String(toast.id) === String(id))?.key;

  /**
   * Draws attention to a shown toast: asks it to play its wiggle animation
   * and restarts its auto-dismiss timer, so it stays for its full duration
   * again. A paused toast stays paused.
   *
   * @returns `false` when no toast with this ID is shown
   */
  wiggle = (id: string): boolean => {
    const item = this.list
      .get()
      .find((toast) => String(toast.id) === String(id));
    if (!item) return false;

    this.wiggleEvent.set({
      id: item.id,
      token: this.wiggleEvent.get().token + 1,
    });

    const duration = getAutoDismissDuration(item);
    if (duration !== undefined) {
      this.startTimer(item.id, duration);
    }

    return true;
  };

  // --------------------------------------------------
  // Expansion

  /**
   * Expands or collapses the stacks. Expanding needs a stack of at least
   * two toasts and an expandable stack; otherwise they stay collapsed.
   *
   * While the stack is expanded every auto-dismiss timer is stopped, so the
   * toasts can be read. Collapsing resumes each timer with the time it had
   * left, except for toasts that are paused on their own.
   */
  setExpanded = (isExpanded: boolean): void => {
    const next = isExpanded && this.isExpandable && this.hasStackToExpand();
    if (next === this.expanded.get()) return;

    const wereTimersHeld = this.areTimersHeld();
    this.expanded.set(next);
    this.syncHeldTimers(wereTimersHeld);
  };

  /**
   * Expands a collapsed stack and collapses an expanded one
   */
  toggleExpanded = (): void => {
    this.setExpanded(!this.expanded.get());
  };

  // --------------------------------------------------
  // Timers

  /**
   * Suspends auto-dismiss while the app is not in the foreground, so a
   * toast does not run out while nobody can see it. Every timer stops and
   * keeps the time it had left; it continues when the app is active again
   * (unless the toast is paused on its own or the stack is expanded).
   */
  setSuspended = (isSuspended: boolean): void => {
    if (isSuspended === this.suspended) return;

    const wereTimersHeld = this.areTimersHeld();
    this.suspended = isSuspended;
    this.syncHeldTimers(wereTimersHeld);
  };

  /**
   * Pauses the auto-dismiss of a toast (e.g. while it is dragged). A timer
   * started for the toast while it is paused waits for `resumeTimer`.
   */
  pauseTimer = (id: string): void => {
    if (!this.list.get().some((toast) => toast.id === id)) return;
    this.paused.add(id);
    this.stopTimer(id);
  };

  /**
   * Resumes a paused auto-dismiss timer with the time it had left. While
   * every timer is held (expanded stack, app in the background) it keeps
   * waiting.
   */
  resumeTimer = (id: string): void => {
    this.paused.delete(id);

    const timer = this.timers.get(id);
    if (!timer || timer.timeout !== undefined) return;
    this.startTimer(id, timer.remaining);
  };

  /**
   * Reports the auto-dismiss timer of a toast: `listener` is called now and
   * again whenever the timer starts, stops or is cleared. It gets
   * `undefined` while the toast has no timer (a persistent or loading
   * toast). Used to draw a countdown that follows the real timer.
   *
   * @returns Function that stops the reports
   */
  watchTimer = (id: string, listener: ToastTimerListener): (() => void) => {
    let listeners = this.timerListeners.get(id);
    if (!listeners) {
      listeners = new Set();
      this.timerListeners.set(id, listeners);
    }
    listeners.add(listener);

    listener(this.getTimerState(id));

    return () => {
      const current = this.timerListeners.get(id);
      if (!current) return;
      current.delete(listener);
      if (current.size === 0) this.timerListeners.delete(id);
    };
  };

  /**
   * Stops every timer. Call when the owning provider unmounts, so no timer
   * outlives the tree it dispatches into: a toast shown afterwards (from a
   * callback that outlived the provider) is listed but never times out.
   *
   * Reversible with `mount`: React runs effects twice in StrictMode and
   * again when a hidden `Activity` shows, and the toasts shown in between
   * must keep their timers.
   */
  dispose = (): void => {
    const wereTimersHeld = this.areTimersHeld();
    this.disposed = true;
    this.syncHeldTimers(wereTimersHeld);
  };

  /**
   * Call when the owning provider mounts: timers stopped by `dispose`
   * continue with the time they had left
   */
  mount = (): void => {
    const wereTimersHeld = this.areTimersHeld();
    this.disposed = false;
    this.syncHeldTimers(wereTimersHeld);
  };

  /**
   * Whether every timer is held: while the stack is expanded, while the
   * app is not in the foreground and while the provider is unmounted
   */
  private areTimersHeld(): boolean {
    return this.expanded.get() || this.suspended || this.disposed;
  }

  /**
   * Stops or resumes the timers after a change of the expanded or
   * suspended state. `wereHeld` is `areTimersHeld()` from before the change.
   */
  private syncHeldTimers(wereHeld: boolean): void {
    const areHeld = this.areTimersHeld();
    if (areHeld === wereHeld) return;

    if (areHeld) {
      this.timers.forEach((_timer, id) => this.stopTimer(id));
      return;
    }

    for (const [id, timer] of [...this.timers]) {
      if (timer.timeout === undefined && !this.paused.has(id)) {
        this.startTimer(id, timer.remaining);
      }
    }
  }

  /**
   * Starts (or restarts) the auto-dismiss timer of a toast. For a paused
   * toast, and while every timer is held (expanded stack, app in the
   * background), the timer is created stopped, with the full duration left.
   */
  private startTimer(id: string, duration: number): void {
    this.clearTimer(id, false);
    this.timers.set(id, {
      remaining: duration,
      startedAt: Date.now(),
      timeout:
        this.paused.has(id) || this.areTimersHeld()
          ? undefined
          : setTimeout(() => {
              this.timers.delete(id);
              this.remove(id, 'timeout');
            }, duration),
    });
    this.notifyTimer(id);
  }

  /**
   * Stops a running timer and keeps the time it had left
   */
  private stopTimer(id: string): void {
    const timer = this.timers.get(id);
    if (!timer || timer.timeout === undefined) return;
    clearTimeout(timer.timeout);
    timer.timeout = undefined;
    timer.remaining = Math.max(
      0,
      timer.remaining - (Date.now() - timer.startedAt)
    );
    this.notifyTimer(id);
  }

  /**
   * Current state of the timer of a toast; `undefined` without a timer
   */
  private getTimerState(id: string): ToastTimerState | undefined {
    const timer = this.timers.get(id);
    if (!timer) return undefined;

    const item = this.list.get().find((toast) => toast.id === id);
    const isRunning = timer.timeout !== undefined;
    const remaining = isRunning
      ? Math.max(0, timer.remaining - (Date.now() - timer.startedAt))
      : timer.remaining;

    return {
      total: (item && getAutoDismissDuration(item)) ?? timer.remaining,
      remaining,
      isRunning,
    };
  }

  private notifyTimer(id: string): void {
    const listeners = this.timerListeners.get(id);
    if (!listeners) return;
    const state = this.getTimerState(id);
    listeners.forEach((listener) => listener(state));
  }

  /**
   * Whether a stack has at least two toasts
   */
  private hasStackToExpand(): boolean {
    const { top, bottom } = this.stack.get();
    return top.total > 1 || bottom.total > 1;
  }

  /**
   * Stacks of one toast (or none) have nothing to expand
   */
  private collapseIfNothingToExpand(): void {
    if (!this.hasStackToExpand()) this.setExpanded(false);
  }

  /**
   * Removes the timer of a toast. `notify` is turned off by `startTimer`,
   * which reports the new timer itself.
   */
  private clearTimer(id: string, notify = true): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    if (timer.timeout !== undefined) clearTimeout(timer.timeout);
    this.timers.delete(id);
    if (notify) this.notifyTimer(id);
  }

  /**
   * Drops the timer and the paused state of a toast that leaves the list.
   * Timer listeners are not told: a countdown keeps what it shows while the
   * toast plays its exiting animation.
   */
  private forget(id: string): void {
    this.clearTimer(id, false);
    this.paused.delete(id);
  }
}
