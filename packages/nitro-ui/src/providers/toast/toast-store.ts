import { ToastItemView } from 'heroui-nitro-toast';
import type { ToastItem } from './types';

/** Default time in milliseconds before a toast hides itself */
export const DEFAULT_TOAST_DURATION = 4000;

/** A toast and the native view its content renders into. */
export interface ToastEntry {
  item: ToastItem;
  view: ToastItemView;
  /** Hidden (`onHide` called) but still animating out natively, so its content stays mounted. */
  isLeaving: boolean;
}

/** Immutable snapshot: a new object on every change, for `useSyncExternalStore`. */
export interface ToastStoreSnapshot {
  /** Every mounted toast in the order shown, leaving ones included; the last active one is in front. */
  readonly entries: readonly ToastEntry[];
  /** The toasts still in the queue */
  readonly activeCount: number;
}

/**
 * The JavaScript side of the toast queue. The native `ToastStackView` owns the order, timers and
 * `maxToasts`; this mirrors it for rendering each toast's content, `id` deduplication and
 * `isToastVisible`, updated synchronously from the stack's events.
 */
export class ToastStore {
  private snapshot: ToastStoreSnapshot = { entries: [], activeCount: 0 };
  private readonly listeners = new Set<() => void>();
  private idCounter = 0;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ToastStoreSnapshot => this.snapshot;

  /** The id of an active toast with this id, if any. */
  findActive(id: string): string | undefined {
    return this.snapshot.entries.find((entry) => !entry.isLeaving && entry.item.id === id)?.item.id;
  }

  nextId(): string {
    return `toast-${Date.now()}-${this.idCounter++}`;
  }

  add(entry: ToastEntry): void {
    this.commit([...this.snapshot.entries, entry]);
  }

  /** The stack removed a toast from the queue: it starts leaving. Returns it, once. */
  markLeaving(id: string): ToastEntry | undefined {
    const entry = this.snapshot.entries.find((candidate) => candidate.item.id === id && !candidate.isLeaving);
    if (!entry) return undefined;
    this.commit(
      this.snapshot.entries.map((candidate) => (candidate === entry ? { ...candidate, isLeaving: true } : candidate))
    );
    return entry;
  }

  /** The stack finished a toast's exit: its content unmounts. */
  removeLeaving(id: string): void {
    const entries = this.snapshot.entries.filter((entry) => !(entry.isLeaving && entry.item.id === id));
    if (entries.length !== this.snapshot.entries.length) this.commit(entries);
  }

  private commit(entries: ToastEntry[]): void {
    this.snapshot = { entries, activeCount: entries.filter((entry) => !entry.isLeaving).length };
    this.listeners.forEach((listener) => listener());
  }
}
