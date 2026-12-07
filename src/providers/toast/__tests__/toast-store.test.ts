/**
 * Behaviour of the toast store: the toast list, the stack layout sent to the
 * UI thread, auto-dismiss timers and the `maxToasts` limit.
 */
import {
  DEFAULT_TOAST_DURATION,
  ToastStore,
  type ToastStackState,
  type ToastStoreEntry,
} from '../toast-store';

const component = () => null as never;

/**
 * Builds a store entry; `duration` defaults to persistent so a test only
 * deals with timers when it asks for them.
 */
function entry(overrides: Partial<ToastStoreEntry> = {}): ToastStoreEntry {
  return { component, duration: 'persistent', ...overrides };
}

function ids(store: ToastStore): string[] {
  return store.getSnapshot().toasts.map((toast) => toast.id);
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('add', () => {
  it('appends toasts in the order they were shown', () => {
    const store = new ToastStore();

    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('returns the given id, or generates a unique one', () => {
    const store = new ToastStore();

    expect(store.add(entry({ id: 'mine' }))).toBe('mine');

    const first = store.add(entry());
    const second = store.add(entry());

    expect(first).not.toBe(second);
    expect(ids(store)).toEqual(['mine', first, second]);
  });

  it('keeps the shown toast and returns its id when the id is already used', () => {
    const store = new ToastStore();
    const onShow = jest.fn();
    store.add(entry({ id: 'a' }));
    const before = store.getSnapshot();

    const id = store.add(entry({ id: 'a', onShow }));

    expect(id).toBe('a');
    expect(store.getSnapshot()).toBe(before);
    expect(onShow).not.toHaveBeenCalled();
  });

  it('calls onShow once the toast is in the list', () => {
    const store = new ToastStore();
    const onShow = jest.fn(() => {
      expect(ids(store)).toEqual(['a']);
    });

    store.add(entry({ id: 'a', onShow }));

    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it('creates a new snapshot and a new list on every change', () => {
    const store = new ToastStore();
    const empty = store.getSnapshot();

    store.add(entry({ id: 'a' }));
    const one = store.getSnapshot();

    expect(one).not.toBe(empty);
    expect(one.toasts).not.toBe(empty.toasts);
    expect(empty.toasts).toEqual([]);
  });
});

describe('remove', () => {
  it('hides the front toast when called without arguments', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    store.remove();

    expect(ids(store)).toEqual(['a']);
  });

  it('hides one toast or several by id', () => {
    const store = new ToastStore();
    ['a', 'b', 'c', 'd'].forEach((id) => store.add(entry({ id })));

    store.remove('b');
    expect(ids(store)).toEqual(['a', 'c', 'd']);

    store.remove(['a', 'd']);
    expect(ids(store)).toEqual(['c']);
  });

  it("hides every toast with 'all'", () => {
    const store = new ToastStore();
    const onHideA = jest.fn();
    const onHideB = jest.fn();
    store.add(entry({ id: 'a', onHide: onHideA }));
    store.add(entry({ id: 'b', onHide: onHideB }));

    store.remove('all');

    expect(ids(store)).toEqual([]);
    expect(onHideA).toHaveBeenCalledTimes(1);
    expect(onHideB).toHaveBeenCalledTimes(1);
  });

  it('calls onHide after the toast has left the list', () => {
    const store = new ToastStore();
    const onHide = jest.fn(() => {
      expect(ids(store)).toEqual([]);
    });
    store.add(entry({ id: 'a', onHide }));

    store.remove('a');

    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('does nothing for an unknown id or an empty list', () => {
    const store = new ToastStore();
    const listener = jest.fn();
    store.subscribe(listener);

    store.remove();
    store.remove('all');

    store.add(entry({ id: 'a' }));
    listener.mockClear();
    const before = store.getSnapshot();

    store.remove('missing');

    expect(store.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('subscriptions', () => {
  it('notifies snapshot listeners on every change until they unsubscribe', () => {
    const store = new ToastStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    store.add(entry({ id: 'a' }));
    store.remove('a');
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.add(entry({ id: 'b' }));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('sends the current stack to a new stack listener straight away', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const stacks: ToastStackState[] = [];

    store.subscribeStack((stack) => stacks.push(stack));

    expect(stacks).toEqual([{ total: 1, positions: { a: 0 }, frontId: 'a' }]);
  });

  it('notifies stack listeners before snapshot listeners', () => {
    const store = new ToastStore();
    const calls: string[] = [];
    store.subscribe(() => calls.push('snapshot'));
    store.subscribeStack(() => calls.push('stack'));
    calls.length = 0;

    store.add(entry({ id: 'a' }));

    expect(calls).toEqual(['stack', 'snapshot']);
  });

  it('stops notifying a stack listener that unsubscribed', () => {
    const store = new ToastStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribeStack(listener);
    listener.mockClear();

    unsubscribe();
    store.add(entry({ id: 'a' }));

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('getStack', () => {
  it('describes an empty stack', () => {
    expect(new ToastStore().getStack()).toEqual({
      total: 0,
      positions: {},
      frontId: undefined,
    });
  });

  it('gives every toast its index and names the newest toast as the front', () => {
    const store = new ToastStore();
    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id })));

    expect(store.getStack()).toEqual({
      total: 3,
      positions: { a: 0, b: 1, c: 2 },
      frontId: 'c',
    });

    store.remove('c');

    expect(store.getStack()).toEqual({
      total: 2,
      positions: { a: 0, b: 1 },
      frontId: 'b',
    });
  });
});

describe('auto-dismiss', () => {
  it('hides a toast when its duration has passed', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: DEFAULT_TOAST_DURATION, onHide }));

    jest.advanceTimersByTime(DEFAULT_TOAST_DURATION - 1);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['persistent', 'persistent' as const],
    ['Infinity', Infinity],
    ['undefined', undefined],
    ['NaN', NaN],
    ['a negative number', -1],
  ])('keeps a toast whose duration is %s', (_name, duration) => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration }));

    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('hides a toast with duration 0 on the next tick, not inside add', () => {
    const store = new ToastStore();

    store.add(entry({ id: 'a', duration: 0 }));
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(0);
    expect(ids(store)).toEqual([]);
  });

  it('does not fire the timer of a toast that was hidden manually', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));

    store.remove('a');
    jest.advanceTimersByTime(5000);

    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('pauses a timer and resumes it with the time that was left', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    jest.advanceTimersByTime(400);
    store.pauseTimer('a');
    jest.advanceTimersByTime(10_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(599);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('ignores a second pause, and a resume of a running timer', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    jest.advanceTimersByTime(400);
    store.pauseTimer('a');
    jest.advanceTimersByTime(300);
    store.pauseTimer('a');
    store.resumeTimer('a');
    jest.advanceTimersByTime(300);
    store.resumeTimer('a');

    jest.advanceTimersByTime(299);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('ignores pause and resume for toasts without a timer', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));

    store.pauseTimer('a');
    store.resumeTimer('a');
    store.pauseTimer('missing');
    store.resumeTimer('missing');
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('clears every timer on dispose', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));
    store.add(entry({ id: 'b', duration: 2000, onHide }));

    store.dispose();
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a', 'b']);
    expect(onHide).not.toHaveBeenCalled();
  });
});

describe('maxToasts', () => {
  it('drops the oldest toasts in the same change that adds the new one', () => {
    const store = new ToastStore();
    store.setMaxToasts(2);
    const listener = jest.fn();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.subscribe(listener);

    store.add(entry({ id: 'c' }));

    expect(ids(store)).toEqual(['b', 'c']);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('calls onHide of the dropped toast before onShow of the new one', () => {
    const store = new ToastStore();
    store.setMaxToasts(1);
    const calls: string[] = [];
    store.add(entry({ id: 'a', onHide: () => calls.push('hide a') }));

    store.add(entry({ id: 'b', onShow: () => calls.push('show b') }));

    expect(calls).toEqual(['hide a', 'show b']);
  });

  it('clears the timer of a dropped toast', () => {
    const store = new ToastStore();
    store.setMaxToasts(1);
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));

    store.add(entry({ id: 'b' }));
    jest.advanceTimersByTime(5000);

    expect(onHide).toHaveBeenCalledTimes(1);
    expect(ids(store)).toEqual(['b']);
  });

  it('applies from the next add and keeps toasts that are already queued', () => {
    const store = new ToastStore();
    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id })));

    store.setMaxToasts(2);
    expect(ids(store)).toEqual(['a', 'b', 'c']);

    store.add(entry({ id: 'd' }));
    expect(ids(store)).toEqual(['c', 'd']);
  });

  it('floors a fractional limit', () => {
    const store = new ToastStore();
    store.setMaxToasts(2.9);

    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id })));

    expect(ids(store)).toEqual(['b', 'c']);
  });

  it.each([
    ['undefined', undefined],
    ['0', 0],
    ['a negative number', -3],
    ['Infinity', Infinity],
    ['NaN', NaN],
  ])('turns the limit off for %s', (_name, limit) => {
    const store = new ToastStore();
    store.setMaxToasts(1);
    store.setMaxToasts(limit);

    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id })));

    expect(ids(store)).toEqual(['a', 'b', 'c']);
  });
});
