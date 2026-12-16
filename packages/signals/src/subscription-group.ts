import type { Source, Subscription } from './core';

export interface SubscriptionGroup<C> extends Subscription {
  add(context: C): void;
}

type Handler<T, C> = (this: void, value: T, context: C) => void;

// One position in the source's delivery order, one lifetime. Do not truncate
// the array on dispose: even clearing array slots can be linear on Hermes.
class Group<T, C> implements SubscriptionGroup<C> {
  contexts: C[] | null = [];
  link: Subscription | null;
  handler: Handler<T, C> | null;

  constructor(source: Source<T>, handler: Handler<T, C>) {
    this.handler = handler;
    this.link = source.subscribe(deliver, this);
  }

  add(context: C) {
    if (!this.contexts) throw new Error('Disposed subscription group');
    this.contexts.push(context);
  }

  dispose() {
    this.link?.dispose();
    this.link = this.contexts = this.handler = null;
  }
}

function deliver<T, C>(value: T, group: Group<T, C>) {
  const { handler, contexts } = group;
  if (!handler || !contexts) return;
  const end = contexts.length;
  let failed = false;
  let error: unknown;
  let i = 0;
  while (i < end && group.contexts) {
    try {
      while (i < end && group.contexts) handler(value, contexts[i++] as C);
    } catch (cause) {
      if (!failed) error = cause;
      failed = true;
    }
  }
  if (failed) throw error;
}

/** Add contexts in order. A delivery snapshots the group size at its start. */
export function subscriptionGroup<T, C>(
  source: Source<T>,
  handler: Handler<T, C>
): SubscriptionGroup<C> {
  return new Group(source, handler);
}
