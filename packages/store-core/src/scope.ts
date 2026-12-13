import {
  attachIndexed,
  detachIndexed,
  type IndexedToken,
  type Source,
  type Subscription,
} from './core';

type Handler = (this: void, value: unknown, context?: unknown) => void;
type Schedule = (next: () => void) => void;
/* eslint-disable no-bitwise -- integer page addressing avoids fractional intermediates on Hermes */
const SHIFT = 10;
const PAGE = 1 << SHIFT;
const MASK = PAGE - 1;
const CHECK_INTERVAL = 128;
const MAX_PAGES_PER_TURN = 8;
const TURN_MS = 2;
const clock =
  typeof performance === 'undefined' ? Date.now : () => performance.now();
type Table = { pages: unknown[][] | null };

// One function per owner. Pending links only retain the revocable table,
// not the scheduler, other sources, or the scope's setup closure.
function makeDelivery(table: Table) {
  return function deliver(value: unknown, index: number) {
    const page = table.pages?.[index >>> SHIFT];
    if (!page) return;
    const offset = (index & MASK) * 2;
    const fn = page[offset] as Handler | null;
    const context = page[offset + 1];
    if (fn) {
      if (context === undefined) fn(value);
      else fn(value, context);
      return;
    }
    const group = context as unknown[];
    const end = group.length;
    let failed = false;
    let error: unknown;
    for (let i = 0; i < end && table.pages; i += 2) {
      const call = group[i] as Handler;
      const arg = group[i + 1];
      try {
        if (arg === undefined) call(value);
        else call(value, arg);
      } catch (cause) {
        if (!failed) error = cause;
        failed = true;
      }
    }
    if (failed) throw error;
  };
}

// The graph appends links. A link in the first four can only move closer to the
// head. Bound the scan on busy sources, using a map only for overflow.
type Head = { fn: unknown; context: number; nextSub: Head | null };
type SourceWithHead = Source<unknown> & {
  subs?: Head | IndexedHandler<unknown> | null;
};

interface Listen {
  <T>(source: Source<T>, fn: (this: void, value: T) => void): void;
  <T, C>(
    source: Source<T>,
    fn: (this: void, value: T, context: C) => void,
    context: C
  ): void;
}

export interface Scope extends Subscription {
  subscribe: Listen;
  run(setup: (subscribe: Listen) => void): void;
}

// No ambient owner: selector reads, other scopes and React's own subscriptions
// must never be captured accidentally. A scope occupies one position per source.
function yieldToHost(next: () => void) {
  setTimeout(next, 0);
}

/** A custom scheduler must enqueue each continuation once, asynchronously. */
export function createScope(schedule: Schedule = yieldToHost): Scope {
  const table: Table = { pages: [] };
  const deliver = makeDelivery(table);
  let lookup: Map<Source<unknown>, number> | null = null;
  const links: Subscription[][] = [];
  let nextSlot = PAGE;

  function subscribe(source: Source<unknown>, fn: Handler, context?: unknown) {
    const pages = table.pages;
    if (!pages) throw new Error('Disposed scope');
    const first = (source as SourceWithHead).subs;
    // An inline indexed owner promotes to one ordinary link on insertion.
    let head = typeof first === 'function' ? null : first;
    let existing: number | undefined;
    let scanned = 0;
    while (head && scanned < 4) {
      if (head.fn === deliver) {
        existing = head.context;
        break;
      }
      head = head.nextSub;
      scanned++;
    }
    // An earlier owner may have left since the initial map insertion.
    existing ??= lookup?.get(source);
    if (existing !== undefined) {
      const page = pages[existing >>> SHIFT];
      if (!page) throw new Error('Missing scope page');
      const offset = (existing & MASK) * 2;
      // Only promote to a list when a second listener shares this source.
      if (page[offset] !== null) {
        page[offset + 1] = [page[offset], page[offset + 1], fn, context];
        page[offset] = null;
      } else {
        (page[offset + 1] as unknown[]).push(fn, context);
      }
      return;
    }
    // Keep tiny scopes small; subsequent full pages avoid growing and
    // copying a million-element backing store.
    if (nextSlot === PAGE) {
      pages.push(pages.length ? new Array(PAGE * 2) : []);
      links.push(links.length ? new Array(PAGE) : []);
      nextSlot = 0;
    }
    const block = pages.length - 1;
    const page = pages[block];
    const handles = links[block];
    if (!page || !handles) throw new Error('Missing scope page');
    const slot = nextSlot++;
    const index = block * PAGE + slot;
    const link = source.subscribe(deliver, index);
    // Attaching the first listener can evaluate a computed selector.
    if (!table.pages) {
      link.dispose();
      return;
    }
    page[slot * 2] = fn;
    page[slot * 2 + 1] = context;
    handles[slot] = link;
    if (head !== null || scanned === 4)
      (lookup ??= new Map()).set(source, index);
  }

  function dispose() {
    if (!table.pages) return;
    table.pages = null;
    lookup = null;
    release(links, nextSlot, schedule);
  }

  return {
    subscribe,
    run(setup) {
      if (!table.pages) throw new Error('Disposed scope');
      try {
        setup(subscribe);
      } catch (error) {
        dispose();
        throw error;
      }
    },
    dispose,
  };
}

function release(
  links: IndexedToken[][],
  nextSlot: number,
  schedule: Schedule,
  indexed = false
) {
  // Reuse nextSlot as a reverse cursor after revocation. Keep the initial
  // unmount to one page. Later turns check elapsed time within pages; a
  // single computed detach or GC can still overshoot this soft deadline.
  function drain(initial = false) {
    const deadline = initial ? 0 : clock() + TURN_MS;
    const stopAt = Math.max(
      0,
      links.length - (initial ? 1 : MAX_PAGES_PER_TURN)
    );
    while (links.length > stopAt) {
      const handles = links[links.length - 1];
      if (!handles) throw new Error('Missing scope handles');
      const end = initial ? 0 : Math.max(0, nextSlot - CHECK_INTERVAL);
      if (indexed) {
        while (nextSlot > end) {
          const token = handles[--nextSlot];
          if (token) detachIndexed(token);
        }
      } else {
        const ordinary = handles as Subscription[];
        while (nextSlot > end) ordinary[--nextSlot]?.dispose();
      }
      if (!nextSlot) {
        links.pop();
        nextSlot = PAGE;
      }
      if (!initial && clock() >= deadline) break;
    }
    if (links.length) {
      try {
        schedule(resume);
      } catch (error) {
        while (links.length) {
          const handles = links.pop();
          if (handles)
            while (nextSlot > 0) {
              const token = handles[--nextSlot];
              if (token) detachIndexed(token);
            }
          nextSlot = PAGE;
        }
        throw error;
      }
    }
  }

  function resume() {
    drain();
  }

  drain(true);
}

type IndexedHandler<T> = (this: void, value: T, index: number) => void;

// A pending source link must not hold the scope's other sources alive.
function indexedDelivery<T>(
  state: { fn: IndexedHandler<T> | null },
  base: number
) {
  return (value: T, slot: number) => {
    const fn = state.fn;
    if (fn) fn(value, base + slot);
  };
}

/**
 * One shared handler and a stable input array. Each position gets its own
 * subscription (including repeats). register() is synchronous; step() attaches
 * only a prefix at a time. Unattached positions do not observe writes.
 */
export function createIndexedScope<T>(
  sources: readonly Source<T>[],
  handler: IndexedHandler<T>,
  schedule: Schedule = yieldToHost
) {
  const state: { fn: IndexedHandler<T> | null } = { fn: handler };
  let deliver = indexedDelivery(state, 0);
  const links: IndexedToken[][] = [];
  const count = sources.length;
  let inputs: readonly Source<T>[] | null = sources;
  let cursor = 0;
  let running = false;

  function dispose() {
    if (!state.fn) return;
    state.fn = null;
    inputs = null;
    release(links, cursor & MASK || PAGE, schedule, true);
  }

  function attach(budgeted: boolean) {
    if (!state.fn) throw new Error('Disposed indexed scope');
    const cells = inputs;
    if (!cells) return true;
    if (running) throw new Error('Reentrant registration');
    running = true;
    const deadline = budgeted ? clock() + TURN_MS : 0;
    const stride = budgeted ? CHECK_INTERVAL : PAGE;
    const limit = budgeted
      ? Math.min(count, cursor + MAX_PAGES_PER_TURN * PAGE)
      : count;
    try {
      while (cursor < limit) {
        const block = cursor >>> SHIFT;
        if (block && !(cursor & MASK)) deliver = indexedDelivery(state, cursor);
        const page = (links[block] ??= new Array(
          Math.min(PAGE, count - cursor)
        ));
        const end = Math.min(limit, cursor + stride - (cursor % stride));
        for (; cursor < end; cursor++) {
          const cell = cells[cursor];
          if (!cell) throw new Error('Missing indexed source');
          const link = attachIndexed(cell, deliver, cursor & MASK);
          if (!state.fn) {
            detachIndexed(link);
            return false;
          }
          page[cursor & MASK] = link;
        }
        if (budgeted && clock() >= deadline) break;
      }
      if (cursor === count) inputs = null;
      return cursor === count;
    } catch (error) {
      dispose();
      throw error;
    } finally {
      running = false;
    }
  }
  return { register: () => attach(false), step: () => attach(true), dispose };
}
