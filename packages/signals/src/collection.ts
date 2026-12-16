import { batch, keyedSources, signal, type Source } from './core';

type Key = string | number;
type KeyField<T> = { [P in keyof T]-?: T[P] extends Key ? P : never }[keyof T];
type Id<T, K extends keyof T> = T[K] & Key;
export interface CollectionField<V> extends Source<V | undefined> {
  set(this: CollectionField<V>, value: V): boolean;
}
export interface Collection<T, K extends keyof T> {
  readonly size: Source<number>;
  get(id: Id<T, K>): Readonly<T> | undefined;
  peek(id: Id<T, K>): Readonly<T> | undefined;
  at(id: Id<T, K>): Source<Readonly<T> | undefined>;
  field<P extends Exclude<keyof T, K>>(
    id: Id<T, K>,
    name: P
  ): CollectionField<T[P]>;
  set<P extends Exclude<keyof T, K>>(
    id: Id<T, K>,
    name: P,
    value: T[P]
  ): boolean;
  add(row: T): void;
  update(id: Id<T, K>, patch: Partial<Omit<T, K>>): boolean;
  replace(row: T): boolean;
  remove(id: Id<T, K>): boolean;
  move(id: Id<T, K>, after: Id<T, K> | null): boolean;
  forEach(visit: (row: Readonly<T>) => void): void;
  ids(): Id<T, K>[];
  toArray(): Readonly<T>[];
}

// Slot zero terminates both the order list and the free list. Pages grow
// independently so an append never copies the entire collection.
const PAGE = 256;
const MAX_SLOT = 0xffffffff;
// Hermes can grow storage incrementally even with new Array(length).
// Touch the last slot before filling forward to reserve the backing storage.
function slots<T>(length: number) {
  const result = new Array<T | undefined>(length);
  if (length) result[length - 1] = undefined;
  return result;
}
// Compact Hermes can box consecutive integers above 2^18. Track both
// words so a detached selector also notices a whole counter cycle.
const REVISION_SPAN = 2 ** 18;
function createRevision() {
  const low = signal(0);
  const base = signal(0);
  return {
    get: () => base.get() + low.get(),
    peek: () => base.peek() + low.peek(),
    advance() {
      const next = low.peek() + 1;
      if (next === REVISION_SPAN) {
        base.set(base.peek() + REVISION_SPAN);
        low.set(0);
      } else low.set(next);
    },
  };
}

export function collection<
  T extends object,
  K extends KeyField<T> = 'id' & KeyField<T>,
>({ key }: { key: K }): Collection<T, K> {
  type ID = Id<T, K>;
  const index = new Map<ID, number>();
  const pages: {
    rows: (T | undefined)[];
    revisions?: Float64Array;
    prev: Uint32Array;
    next: Uint32Array;
  }[] = [];
  let head = 0,
    tail = 0,
    free = 0,
    high = 0;
  const size = signal(0);
  const order = createRevision();
  const version = createRevision();
  function page(slot: number) {
    return pages[Math.floor((slot - 1) / PAGE)]!;
  }
  function offset(slot: number) {
    return (slot - 1) % PAGE;
  }
  function read(id: ID) {
    const slot = index.get(id);
    return slot === undefined ? undefined : page(slot).rows[offset(slot)];
  }
  // Allocate stamps only for pages read by row selectors. Missing rows
  // always use zero. A recycled slot gets a fresh stamp on its next read.
  function rowRevision(id: ID) {
    const slot = index.get(id);
    if (!slot) return 0;
    const p = page(slot);
    const revisions = (p.revisions ??= new Float64Array(PAGE));
    return (revisions[offset(slot)] ||= version.peek() + 1);
  }
  // A row always publishes on change. Its high word only participates in
  // validation, so dormant readers can detect an entire low-word cycle.
  const rowBases = keyedSources((id: ID) => {
    const stamp = rowRevision(id);
    return stamp - (stamp % REVISION_SPAN);
  });
  function rowInput(id: ID, tracking = false) {
    const stamp = rowRevision(id);
    if (stamp < REVISION_SPAN) return stamp;
    if (tracking) rowBases.get(id);
    // Negative values distinguish a split stamp from an earlier unsplit one.
    return -1 - (stamp % REVISION_SPAN);
  }
  const sources = keyedSources(read, rowInput);
  type Column = ReturnType<typeof keyedSources<ID, T[keyof T] | undefined>>;
  let fields: Map<keyof T, Column> | undefined;
  let pending: ID;
  let pendingColumn: Column | undefined;
  let previousRow: T | undefined;
  let nextRow: T | undefined;
  function publishColumn(column: Column, name: keyof T) {
    if (column.has(pending) && !Object.is(previousRow?.[name], nextRow?.[name]))
      column.publish(pending);
  }
  function publishOrder() {
    order.advance();
    version.advance();
  }
  function publish() {
    sources.publish(pending);
    if (fields) {
      fields.forEach(publishColumn);
      previousRow = nextRow = undefined;
    }
    if (size.peek() === index.size) {
      version.advance();
    } else {
      size.set(index.size);
      publishOrder();
    }
  }
  function changed(id: ID, slot: number, previous?: T) {
    const p = page(slot);
    const i = offset(slot);
    if (p.revisions) p.revisions[i] = 0;
    pending = id;
    if (fields) {
      previousRow = previous;
      nextRow = p.rows[i];
    }
    batch(publish);
  }
  function property(name: keyof T) {
    return typeof name === 'number' ? (String(name) as keyof T) : name;
  }
  const keyProperty = property(key);
  function set(id: ID, fieldName: keyof T, value: T[keyof T]) {
    const name = property(fieldName);
    if (name === keyProperty) throw Error('Collection keys are immutable');
    return write(id, name, value, fields?.get(name));
  }
  function publishField() {
    sources.publish(pending);
    pendingColumn?.publish(pending);
    version.advance();
  }
  function write(
    id: ID,
    name: keyof T,
    value: T[keyof T],
    column: Column | undefined
  ) {
    const slot = index.get(id);
    if (!slot) return false;
    const p = page(slot);
    const rows = p.rows;
    const i = offset(slot);
    const row = rows[i]!;
    if (!Object.prototype.hasOwnProperty.call(row, name) && name in row)
      throw Error('Cannot write an inherited collection field');
    if (Object.is(row[name], value) || rows[i] !== row) return false;
    row[name] = value;
    if (rows[i] !== row) return false;
    if (!Object.is(row[name], value))
      throw TypeError('Expected a writable data field');
    if (p.revisions) p.revisions[i] = 0;
    pending = id;
    pendingColumn = column;
    batch(publishField);
    return true;
  }
  function createColumn(name: keyof T) {
    const column: Column = keyedSources<ID, T[keyof T] | undefined>(
      (id) => read(id)?.[name],
      undefined,
      (id, value) => write(id, name, value as T[keyof T], column)
    );
    return column;
  }
  function field<P extends Exclude<keyof T, K>>(id: ID, fieldName: P) {
    const name = property(fieldName);
    if (name === keyProperty) throw Error('Collection keys are immutable');
    fields ??= new Map();
    let column = fields.get(name);
    if (!column) {
      column = createColumn(name);
      fields.set(name, column);
    }
    return column.at(id) as CollectionField<T[P]>;
  }
  function allocate() {
    if (free) {
      const slot = free;
      free = page(slot).next[offset(slot)]!;
      return slot;
    }
    if (high === MAX_SLOT) throw new RangeError('Collection capacity exceeded');
    if (high % PAGE === 0) {
      pages.push({
        rows: slots<T>(PAGE),
        prev: new Uint32Array(PAGE),
        next: new Uint32Array(PAGE),
      });
    }
    return ++high;
  }
  function link(slot: number, after: number) {
    const next = after ? page(after).next[offset(after)]! : head;
    const p = page(slot),
      i = offset(slot);
    p.prev[i] = after;
    p.next[i] = next;
    if (after) page(after).next[offset(after)] = slot;
    else head = slot;
    if (next) page(next).prev[offset(next)] = slot;
    else tail = slot;
  }
  function unlink(slot: number) {
    const p = page(slot),
      i = offset(slot);
    const prev = p.prev[i]!,
      next = p.next[i]!;
    if (prev) page(prev).next[offset(prev)] = next;
    else head = next;
    if (next) page(next).prev[offset(next)] = prev;
    else tail = prev;
  }
  function replace(row: T) {
    const id = row[key] as ID;
    const slot = index.get(id);
    if (!slot) return false;
    const p = page(slot),
      i = offset(slot);
    const previous = p.rows[i];
    if (previous === row) return false;
    p.rows[i] = row;
    changed(id, slot, previous);
    return true;
  }
  function forEach(visit: (row: T) => void) {
    const start = version.get();
    for (let slot = head; slot; ) {
      const p = page(slot),
        i = offset(slot);
      visit(p.rows[i]!);
      if (start !== version.peek())
        throw Error('Collection changed during iteration');
      slot = p.next[i]!;
    }
  }
  return {
    size,
    get: sources.get,
    peek: read,
    at: sources.at,
    field,
    set,
    add(row) {
      const id = row[key] as ID;
      if (typeof id !== 'string' && typeof id !== 'number')
        throw TypeError('Expected a string or number collection key');
      if (index.has(id)) throw Error('Duplicate collection key: ' + id);
      const slot = allocate();
      index.set(id, slot);
      page(slot).rows[offset(slot)] = row;
      link(slot, tail);
      changed(id, slot);
    },
    replace,
    update(id, patch) {
      const slot = index.get(id);
      if (!slot) return false;
      const rows = page(slot).rows;
      const i = offset(slot);
      const previous = rows[i]!;
      if (Object.prototype.hasOwnProperty.call(patch, key))
        throw Error('Collection keys are immutable');
      const next = { ...previous, ...patch };
      // An accessor can remove the row and recycle its slot during the copy.
      if (rows[i] !== previous || !Object.is(next[key], id))
        return replace(next);
      rows[i] = next;
      changed(id, slot, previous);
      return true;
    },
    remove(id) {
      const slot = index.get(id);
      if (!slot) return false;
      index.delete(id);
      unlink(slot);
      const p = page(slot),
        i = offset(slot);
      const previous = p.rows[i];
      p.rows[i] = undefined;
      p.next[i] = free;
      free = slot;
      changed(id, slot, previous);
      return true;
    },
    move(id, after) {
      const slot = index.get(id);
      const anchor = after === null ? 0 : index.get(after);
      if (
        !slot ||
        anchor === undefined ||
        anchor === slot ||
        page(slot).prev[offset(slot)] === anchor
      )
        return false;
      unlink(slot);
      link(slot, anchor);
      batch(publishOrder);
      return true;
    },
    forEach,
    ids() {
      order.get();
      const result = slots<ID>(index.size);
      let cursor = 0;
      for (let slot = head; slot; ) {
        const p = page(slot),
          i = offset(slot);
        result[cursor++] = p.rows[i]![key] as ID;
        slot = p.next[i]!;
      }
      return result as ID[];
    },
    toArray() {
      version.get();
      const result = slots<T>(index.size);
      let cursor = 0;
      for (let slot = head; slot; ) {
        const p = page(slot),
          i = offset(slot);
        result[cursor++] = p.rows[i]!;
        slot = p.next[i]!;
      }
      return result as T[];
    },
  };
}
