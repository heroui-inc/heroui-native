import { batch, signal, type Cell, type Source } from './core';
import { createMembershipIndex, type Selection } from './membership-index';

/** Write the accepted snapshot and its keyed projections in the same batch.
 * A tag reads only its boolean cell, never the entire array. */
export function keyedMembership<T extends Selection>(initial: T) {
  const source = signal(initial);
  const cells = new Map<string, Cell<boolean>>();
  const { has, changed, hintToggle } = createMembershipIndex();

  function at(key: string): Source<boolean> {
    let cell = cells.get(key);
    if (!cell) {
      cell = signal(has(source.peek(), key));
      cells.set(key, cell);
    }
    return cell;
  }

  let pending: T;
  const readPending = () => pending;
  function publish() {
    const next = pending;
    const keys = changed(source.peek(), next);
    source.set(readPending);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (key === undefined) continue;
      cells.get(key)?.set(has(next, key));
    }
  }

  return {
    // All writes must also update the keyed projections.
    source: source as Source<T>,
    members: { at, get: (key: string) => at(key).get(), hintToggle },
    get: () => source.get(),
    peek: () => source.peek(),
    set(update: T | ((prev: T) => T)) {
      const prev = source.peek();
      const next = typeof update === 'function' ? update(prev) : update;
      if (prev === next) return;
      pending = next;
      batch(publish);
    },
  };
}
