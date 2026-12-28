/**
 * Behaviour of the toast store: the toast list, the stack layout sent to the
 * UI thread, the visibility flag, auto-dismiss timers and the `maxToasts`
 * limit.
 */
import { countSubscribers, effect } from '../../../helpers/internal/store';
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
  return store.toasts.get().map((toast) => toast.id);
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
    const before = store.toasts.get();

    const id = store.add(entry({ id: 'a', onShow }));

    expect(id).toBe('a');
    expect(store.toasts.get()).toBe(before);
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

  it('creates a new list on every change', () => {
    const store = new ToastStore();
    const empty = store.toasts.get();

    store.add(entry({ id: 'a' }));

    expect(store.toasts.get()).not.toBe(empty);
    expect(empty).toEqual([]);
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
    store.toasts.subscribe(listener);

    store.remove();
    store.remove('all');

    store.add(entry({ id: 'a' }));
    listener.mockClear();
    const before = store.toasts.get();

    store.remove('missing');

    expect(store.toasts.get()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('update', () => {
  it('changes the given fields and keeps the rest, the id and the position', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    const nextComponent = () => null as never;
    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id, onHide })));

    const result = store.update('b', { component: nextComponent });

    expect(result).toBe(true);
    expect(ids(store)).toEqual(['a', 'b', 'c']);
    const updated = store.toasts.get()[1]!;
    expect(updated.component).toBe(nextComponent);
    expect(updated.onHide).toBe(onHide);
    expect(updated.duration).toBe('persistent');
  });

  it('builds the changes from the current item when given a function', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    store.update('a', (item) => ({
      duration: (item.duration as number) * 2,
    }));

    expect(store.toasts.get()[0]!.duration).toBe(2000);
  });

  it('replaces a field with undefined when the key is present', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', onHide: jest.fn() }));

    store.update('a', { onHide: undefined });

    expect(store.toasts.get()[0]!.onHide).toBeUndefined();
  });

  it('creates a new list and a new item, and keeps the other items', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    const before = store.toasts.get();

    store.update('b', { duration: 500 });

    const after = store.toasts.get();
    expect(after).not.toBe(before);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });

  it('returns false and changes nothing for an unknown id', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const listener = jest.fn();
    store.toasts.subscribe(listener);

    expect(store.update('missing', { duration: 500 })).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not call onShow again', () => {
    const store = new ToastStore();
    const onShow = jest.fn();
    store.add(entry({ id: 'a', onShow }));

    store.update('a', { duration: 500 });

    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it('notifies list subscribers but keeps the stack and its subscribers', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    const onList = jest.fn();
    const onStack = jest.fn();
    const onVisible = jest.fn();
    store.toasts.subscribe(onList);
    store.stack.subscribe(onStack);
    store.isVisible.subscribe(onVisible);
    const stack = store.stack.get();

    store.update('a', { duration: 500 });

    expect(onList).toHaveBeenCalledTimes(1);
    expect(onStack).not.toHaveBeenCalled();
    expect(onVisible).not.toHaveBeenCalled();
    expect(store.stack.get()).toBe(stack);
  });

  it('restarts the timer with the current duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    jest.advanceTimersByTime(900);
    store.update('a', {});
    jest.advanceTimersByTime(999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('restarts the timer with a new duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    store.update('a', { duration: 3000 });
    jest.advanceTimersByTime(2999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('starts a timer for a persistent toast that gets a duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));

    store.update('a', { duration: 1000 });
    jest.advanceTimersByTime(1000);

    expect(ids(store)).toEqual([]);
  });

  it('stops the timer of a toast that becomes persistent', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));

    store.update('a', { duration: 'persistent' });
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('keeps a paused toast paused and gives it the full time on resume', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(400);
    store.pauseTimer('a');

    store.update('a', { duration: 2000 });
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(1999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('keeps a paused persistent toast paused when it gets a duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.pauseTimer('a');

    store.update('a', { duration: 1000 });
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('does not keep the paused state of a toast that was hidden', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.pauseTimer('a');
    store.remove('a');

    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(1000);

    expect(ids(store)).toEqual([]);
  });
});

describe('toasts signal', () => {
  it('notifies subscribers on every change until they unsubscribe', () => {
    const store = new ToastStore();
    const listener = jest.fn();
    const unsubscribe = store.toasts.subscribe(listener);

    store.add(entry({ id: 'a' }));
    store.remove('a');
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.add(entry({ id: 'b' }));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('has notified list and stack subscribers when the write returns', () => {
    const store = new ToastStore();
    const onList = jest.fn();
    const onStack = jest.fn();
    store.toasts.subscribe(onList);
    store.stack.subscribe(onStack);

    store.add(entry({ id: 'a' }));

    expect(onList).toHaveBeenCalledTimes(1);
    expect(onStack).toHaveBeenCalledTimes(1);
  });

  it('releases every subscription', () => {
    const store = new ToastStore();
    const unsubscribers = [
      store.toasts.subscribe(() => {}),
      store.stack.subscribe(() => {}),
      store.isVisible.subscribe(() => {}),
      effect([store.stack], () => {}),
    ];

    unsubscribers.forEach((unsubscribe) => unsubscribe());

    expect(countSubscribers(store.toasts)).toBe(0);
    expect(countSubscribers(store.stack)).toBe(0);
    expect(countSubscribers(store.isVisible)).toBe(0);
  });
});

const EMPTY_STACK = { total: 0, positions: {}, frontId: undefined };

describe('stack', () => {
  it('describes an empty stack for both placements', () => {
    expect(new ToastStore().stack.get()).toEqual({
      top: EMPTY_STACK,
      bottom: EMPTY_STACK,
    });
  });

  it('gives every toast its index and names the newest toast as the front', () => {
    const store = new ToastStore();
    ['a', 'b', 'c'].forEach((id) => store.add(entry({ id })));

    expect(store.stack.get().top).toEqual({
      total: 3,
      positions: { a: 0, b: 1, c: 2 },
      frontId: 'c',
    });

    store.remove('c');

    expect(store.stack.get().top).toEqual({
      total: 2,
      positions: { a: 0, b: 1 },
      frontId: 'b',
    });
  });

  it('keeps the same object until the list changes', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const stack = store.stack.get();

    expect(store.stack.get()).toBe(stack);

    store.add(entry({ id: 'b' }));

    expect(store.stack.get()).not.toBe(stack);
  });

  it('runs an effect with the current stack, then with every new one', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const stacks: ToastStackState[] = [];

    const dispose = effect([store.stack], (stack) => {
      stacks.push(stack.top);
    });
    expect(stacks).toEqual([{ total: 1, positions: { a: 0 }, frontId: 'a' }]);

    store.add(entry({ id: 'b' }));
    expect(stacks[1]).toEqual({
      total: 2,
      positions: { a: 0, b: 1 },
      frontId: 'b',
    });

    dispose();
    store.remove('all');
    expect(stacks).toHaveLength(2);
  });
});

describe('placement', () => {
  it('stacks toasts of the two placements separately', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'top-1', placement: 'top' }));
    store.add(entry({ id: 'bottom-1', placement: 'bottom' }));
    store.add(entry({ id: 'top-2' }));
    store.add(entry({ id: 'bottom-2', placement: 'bottom' }));

    expect(store.stack.get()).toEqual({
      top: {
        total: 2,
        positions: { 'top-1': 0, 'top-2': 1 },
        frontId: 'top-2',
      },
      bottom: {
        total: 2,
        positions: { 'bottom-1': 0, 'bottom-2': 1 },
        frontId: 'bottom-2',
      },
    });
  });

  it('keeps the stack of the other placement when one changes', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'top-1' }));
    store.add(entry({ id: 'bottom-1', placement: 'bottom' }));
    const before = store.stack.get();

    store.add(entry({ id: 'bottom-2', placement: 'bottom' }));

    expect(store.stack.get().top).toBe(before.top);
    expect(store.stack.get().bottom).not.toBe(before.bottom);
  });

  it('moves a toast to the stack of the placement it reports', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    store.setPlacement('b', 'bottom');

    expect(store.stack.get().top.frontId).toBe('a');
    expect(store.stack.get().bottom).toEqual({
      total: 1,
      positions: { b: 0 },
      frontId: 'b',
    });
  });

  it('does not count a reported placement as an update', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(600);
    const version = store.toasts.get()[0]!.version;

    store.setPlacement('a', 'bottom');

    expect(store.toasts.get()[0]!.version).toBe(version);
    jest.advanceTimersByTime(400);
    expect(ids(store)).toEqual([]);
  });

  it('changes nothing when the placement is the one it has', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const toasts = store.toasts.get();

    store.setPlacement('a', 'top');
    store.setPlacement('missing', 'bottom');

    expect(store.toasts.get()).toBe(toasts);
  });

  it('expands when one placement has two toasts and collapses when none has', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'top-1' }));
    store.add(entry({ id: 'bottom-1', placement: 'bottom' }));

    store.setExpanded(true);
    expect(store.isExpanded.get()).toBe(false);

    store.add(entry({ id: 'bottom-2', placement: 'bottom' }));
    store.setExpanded(true);
    expect(store.isExpanded.get()).toBe(true);

    store.remove('bottom-2');
    expect(store.isExpanded.get()).toBe(false);
  });
});

describe('key and version', () => {
  it('gives every toast its own key, also when an ID is used again', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const firstKey = store.getKey('a');
    store.remove('a');
    store.add(entry({ id: 'a' }));

    expect(firstKey).toBeDefined();
    expect(store.getKey('a')).toBeDefined();
    expect(store.getKey('a')).not.toBe(firstKey);
    expect(store.getKey('missing')).toBeUndefined();
  });

  it('keeps the key and counts the version up on an update', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const key = store.getKey('a');

    store.update('a', { duration: 1000 });
    store.update('a', {});

    expect(store.getKey('a')).toBe(key);
    expect(store.toasts.get()[0]!.version).toBe(2);
  });

  it('gives a new key to a toast shown again from the onHide of the old one', () => {
    const store = new ToastStore();
    const keys: (string | undefined)[] = [];
    store.add(
      entry({
        id: 'a',
        onHide: () => {
          store.add(entry({ id: 'a' }));
          keys.push(store.getKey('a'));
        },
      })
    );
    keys.unshift(store.getKey('a'));

    store.remove('a', 'swipe');

    expect(ids(store)).toEqual(['a']);
    expect(keys[1]).not.toBe(keys[0]);
  });
});

describe('callbacks that misbehave', () => {
  it('keeps the timer of a toast whose onShow throws', () => {
    const store = new ToastStore();

    expect(() =>
      store.add(
        entry({
          id: 'a',
          duration: 1000,
          onShow: () => {
            throw new Error('onShow failed');
          },
        })
      )
    ).toThrow('onShow failed');

    expect(ids(store)).toEqual(['a']);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('runs the other onHide callbacks when one throws', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(
      entry({
        id: 'a',
        onHide: () => {
          throw new Error('onHide failed');
        },
      })
    );
    store.add(entry({ id: 'b', onHide }));

    expect(() => store.remove('all')).toThrow('onHide failed');

    expect(ids(store)).toEqual([]);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('shows the new toast when the onHide of a toast dropped by the limit throws', () => {
    const store = new ToastStore();
    store.setMaxToasts(1);
    const onShow = jest.fn();
    store.add(
      entry({
        id: 'a',
        onHide: () => {
          throw new Error('onHide failed');
        },
      })
    );

    expect(() => store.add(entry({ id: 'b', duration: 1000, onShow }))).toThrow(
      'onHide failed'
    );

    expect(ids(store)).toEqual(['b']);
    expect(onShow).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('respects an update made from onShow', () => {
    const store = new ToastStore();
    store.add(
      entry({
        id: 'a',
        duration: 1000,
        onShow: () => store.update('a', { duration: 'persistent' }),
      })
    );

    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('leaves no timer behind for a toast hidden from its own onShow', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(
      entry({
        id: 'a',
        duration: 1000,
        onHide,
        onShow: () => store.remove('a'),
      })
    );

    expect(ids(store)).toEqual([]);
    store.add(entry({ id: 'a', duration: 'persistent' }));
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});

describe('mount and dispose', () => {
  it('stops every timer on dispose and continues on mount', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(400);

    store.dispose();
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.mount();
    jest.advanceTimersByTime(599);
    expect(ids(store)).toEqual(['a']);
    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('keeps the timer of a toast shown between dispose and mount', () => {
    const store = new ToastStore();
    store.dispose();
    store.add(entry({ id: 'a', duration: 1000 }));

    store.mount();
    jest.advanceTimersByTime(1000);

    expect(ids(store)).toEqual([]);
  });

  it('never dismisses a toast shown after the provider is gone', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.dispose();

    store.add(entry({ id: 'a', duration: 1000, onHide }));
    jest.advanceTimersByTime(60_000);

    expect(onHide).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe('isVisible', () => {
  it('is true while any toast is shown', () => {
    const store = new ToastStore();
    expect(store.isVisible.get()).toBe(false);

    store.add(entry({ id: 'a' }));
    expect(store.isVisible.get()).toBe(true);

    store.remove('a');
    expect(store.isVisible.get()).toBe(false);
  });

  it('notifies only when the first toast appears or the last one leaves', () => {
    const store = new ToastStore();
    const listener = jest.fn();
    store.isVisible.subscribe(listener);

    store.add(entry({ id: 'a' }));
    expect(listener).toHaveBeenCalledTimes(1);

    store.add(entry({ id: 'b' }));
    store.remove('a');
    expect(listener).toHaveBeenCalledTimes(1);

    store.remove('b');
    expect(listener).toHaveBeenCalledTimes(2);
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

describe('watchTimer', () => {
  it('reports the running timer right away', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(250);
    const listener = jest.fn();

    store.watchTimer('a', listener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      total: 1000,
      remaining: 750,
      isRunning: true,
    });
  });

  it.each([
    ['a persistent toast', entry({ id: 'a', duration: 'persistent' })],
    [
      'a loading toast',
      entry({ id: 'a', duration: 1000, config: { isLoading: true } }),
    ],
  ])('reports undefined for %s', (_name, toast) => {
    const store = new ToastStore();
    store.add(toast);
    const listener = jest.fn();

    store.watchTimer('a', listener);

    expect(listener).toHaveBeenCalledWith(undefined);
  });

  it('reports a pause with the time left and the resume after it', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    const listener = jest.fn();
    store.watchTimer('a', listener);
    listener.mockClear();

    jest.advanceTimersByTime(400);
    store.pauseTimer('a');
    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 600,
      isRunning: false,
    });

    jest.advanceTimersByTime(5000);
    store.resumeTimer('a');
    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 600,
      isRunning: true,
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('reports the stop and the resume of an expanded stack', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b' }));
    const listener = jest.fn();
    store.watchTimer('a', listener);
    jest.advanceTimersByTime(300);

    store.setExpanded(true);
    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 700,
      isRunning: false,
    });

    store.setExpanded(false);
    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 700,
      isRunning: true,
    });
  });

  it('reports the stop while the app is in the background', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    const listener = jest.fn();
    store.watchTimer('a', listener);

    store.setSuspended(true);

    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 1000,
      isRunning: false,
    });
  });

  it('reports one restart for an update with a new duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    const listener = jest.fn();
    store.watchTimer('a', listener);
    listener.mockClear();
    jest.advanceTimersByTime(400);

    store.update('a', { duration: 3000 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      total: 3000,
      remaining: 3000,
      isRunning: true,
    });
  });

  it('reports the restart of a wiggle', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    const listener = jest.fn();
    store.watchTimer('a', listener);
    jest.advanceTimersByTime(400);

    store.wiggle('a');

    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 1000,
      isRunning: true,
    });
  });

  it('reports the timer that starts when loading ends, and its loss when loading starts', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000, config: { isLoading: true } }));
    const listener = jest.fn();
    store.watchTimer('a', listener);

    store.update('a', { config: { isLoading: false } });
    expect(listener).toHaveBeenLastCalledWith({
      total: 1000,
      remaining: 1000,
      isRunning: true,
    });

    store.update('a', { config: { isLoading: true } });
    expect(listener).toHaveBeenLastCalledWith(undefined);
  });

  it('stops reporting after the returned function is called', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    const listener = jest.fn();
    const stop = store.watchTimer('a', listener);
    listener.mockClear();

    stop();
    store.pauseTimer('a');

    expect(listener).not.toHaveBeenCalled();
  });

  it('only reports the timer of the watched toast', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b', duration: 1000 }));
    const listener = jest.fn();
    store.watchTimer('a', listener);
    listener.mockClear();

    store.pauseTimer('b');

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('suspended (app not active)', () => {
  it('dismisses no toast while suspended and resumes with the time left', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(400);

    store.setSuspended(true);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.setSuspended(false);
    jest.advanceTimersByTime(599);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('holds the timer of a toast added, updated or wiggled while suspended', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.setSuspended(true);

    store.add(entry({ id: 'b', duration: 1000 }));
    store.update('a', { duration: 500 });
    store.wiggle('b');
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.setSuspended(false);
    jest.advanceTimersByTime(500);
    expect(ids(store)).toEqual(['b']);

    jest.advanceTimersByTime(500);
    expect(ids(store)).toEqual([]);
  });

  it('keeps a paused toast paused when the app is active again', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.pauseTimer('a');
    store.setSuspended(true);

    store.setSuspended(false);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('keeps the timers stopped while the stack is still expanded', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b', duration: 1000 }));
    store.setExpanded(true);
    store.setSuspended(true);

    store.setSuspended(false);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.setExpanded(false);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('keeps the timers stopped when the stack collapses while suspended', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b', duration: 1000 }));
    store.setExpanded(true);
    store.setSuspended(true);

    store.setExpanded(false);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.setSuspended(false);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('still hides a toast manually while suspended', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));
    store.setSuspended(true);

    store.remove('a');

    expect(ids(store)).toEqual([]);
    expect(onHide).toHaveBeenCalledWith('programmatic');
  });

  it('does nothing when the state does not change', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(400);

    store.setSuspended(false);
    jest.advanceTimersByTime(600);

    expect(ids(store)).toEqual([]);
  });
});

describe('hide reason', () => {
  it('reports programmatic for a toast hidden by ID', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', onHide }));

    store.remove('a');

    expect(onHide).toHaveBeenCalledWith('programmatic');
  });

  it('reports programmatic for every toast hidden with no argument or all', () => {
    const store = new ToastStore();
    const onHideA = jest.fn();
    const onHideB = jest.fn();
    const onHideC = jest.fn();
    store.add(entry({ id: 'a', onHide: onHideA }));
    store.add(entry({ id: 'b', onHide: onHideB }));
    store.add(entry({ id: 'c', onHide: onHideC }));

    store.remove();
    store.remove('all');

    expect(onHideC).toHaveBeenCalledWith('programmatic');
    expect(onHideA).toHaveBeenCalledWith('programmatic');
    expect(onHideB).toHaveBeenCalledWith('programmatic');
  });

  it('reports timeout for a toast whose duration passed', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));

    jest.advanceTimersByTime(1000);

    expect(onHide).toHaveBeenCalledTimes(1);
    expect(onHide).toHaveBeenCalledWith('timeout');
  });

  it('reports timeout after the timer was paused and resumed', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide }));
    store.pauseTimer('a');
    store.resumeTimer('a');

    jest.advanceTimersByTime(1000);

    expect(onHide).toHaveBeenCalledWith('timeout');
  });

  it('reports limit for a toast dropped by maxToasts', () => {
    const store = new ToastStore();
    store.setMaxToasts(1);
    const onHide = jest.fn();
    store.add(entry({ id: 'a', onHide }));

    store.add(entry({ id: 'b' }));

    expect(onHide).toHaveBeenCalledTimes(1);
    expect(onHide).toHaveBeenCalledWith('limit');
  });

  it.each(['swipe', 'close'] as const)(
    'passes on the %s reason it is given',
    (reason) => {
      const store = new ToastStore();
      const onHide = jest.fn();
      store.add(entry({ id: 'a', onHide }));

      store.remove('a', reason);

      expect(onHide).toHaveBeenCalledWith(reason);
    }
  );

  it('reports the reason to the callback set by an update', () => {
    const store = new ToastStore();
    const first = jest.fn();
    const second = jest.fn();
    store.add(entry({ id: 'a', duration: 1000, onHide: first }));
    store.update('a', { onHide: second });

    jest.advanceTimersByTime(1000);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('timeout');
  });
});

describe('expanded stack', () => {
  it('expands and collapses a stack of two or more toasts', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    expect(store.isExpanded.get()).toBe(false);

    store.setExpanded(true);
    expect(store.isExpanded.get()).toBe(true);

    store.setExpanded(false);
    expect(store.isExpanded.get()).toBe(false);
  });

  it('toggles between expanded and collapsed', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    store.toggleExpanded();
    expect(store.isExpanded.get()).toBe(true);

    store.toggleExpanded();
    expect(store.isExpanded.get()).toBe(false);
  });

  it.each([
    ['no toast', 0],
    ['a single toast', 1],
  ])('does not expand with %s', (_name, count) => {
    const store = new ToastStore();
    for (let index = 0; index < count; index++) store.add(entry());

    store.setExpanded(true);

    expect(store.isExpanded.get()).toBe(false);
  });

  it('does not expand a stack that is not expandable', () => {
    const store = new ToastStore();
    store.setExpandable(false);
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));

    store.setExpanded(true);

    expect(store.isExpanded.get()).toBe(false);
  });

  it('collapses when the stack stops being expandable', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.setExpanded(true);

    store.setExpandable(false);

    expect(store.isExpanded.get()).toBe(false);
  });

  it('collapses when one toast is left', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.add(entry({ id: 'c' }));
    store.setExpanded(true);

    store.remove('c');
    expect(store.isExpanded.get()).toBe(true);

    store.remove('b');
    expect(store.isExpanded.get()).toBe(false);
  });

  it('collapses when every toast is hidden', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.setExpanded(true);

    store.remove('all');

    expect(store.isExpanded.get()).toBe(false);
  });

  it('notifies only when the state flips', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    const seen: boolean[] = [];
    const dispose = effect([store.isExpanded], (value) => {
      seen.push(value);
    });

    store.setExpanded(true);
    store.setExpanded(true);
    store.setExpanded(false);

    expect(seen).toEqual([false, true, false]);
    dispose();
  });

  it('dismisses no toast while expanded and resumes with the time left', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b', duration: 2000 }));
    jest.advanceTimersByTime(400);

    store.setExpanded(true);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.setExpanded(false);
    jest.advanceTimersByTime(599);
    expect(ids(store)).toEqual(['a', 'b']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual(['b']);

    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('holds the timer of a toast added while expanded', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.setExpanded(true);

    store.add(entry({ id: 'c', duration: 1000 }));
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b', 'c']);

    store.setExpanded(false);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('holds the timer of a toast updated or wiggled while expanded', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b', duration: 1000 }));
    store.setExpanded(true);

    store.update('a', { duration: 500 });
    store.wiggle('b');
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('keeps a toast waiting that is resumed while expanded', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b' }));
    store.pauseTimer('a');
    store.setExpanded(true);

    store.resumeTimer('a');
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.setExpanded(false);
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual(['b']);
  });

  it('keeps a paused toast paused after collapsing', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b' }));
    store.setExpanded(true);
    store.pauseTimer('a');

    store.setExpanded(false);
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a', 'b']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual(['b']);
  });

  it('resumes the timer of the last toast when the stack collapses on its own', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    store.add(entry({ id: 'b' }));
    store.setExpanded(true);

    store.remove('b');
    jest.advanceTimersByTime(1000);

    expect(ids(store)).toEqual([]);
  });
});

describe('wiggle', () => {
  it('names the toast in a new wiggle request', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));

    expect(store.wiggled.get()).toEqual({ id: undefined, token: 0 });

    expect(store.wiggle('a')).toBe(true);

    expect(store.wiggled.get()).toEqual({ id: 'a', token: 1 });
  });

  it('makes a new request every time the same toast is wiggled', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const seen: number[] = [];
    const dispose = effect([store.wiggled], (event) => {
      seen.push(event.token);
    });

    store.wiggle('a');
    store.wiggle('a');

    expect(seen).toEqual([0, 1, 2]);
    dispose();
  });

  it('returns false and makes no request for a toast that is not shown', () => {
    const store = new ToastStore();

    expect(store.wiggle('missing')).toBe(false);

    expect(store.wiggled.get().token).toBe(0);
  });

  it('wiggles the shown toast when one is added with the same ID', () => {
    const store = new ToastStore();
    const onShow = jest.fn();
    store.add(entry({ id: 'a' }));

    expect(store.add(entry({ id: 'a', onShow }))).toBe('a');

    expect(ids(store)).toEqual(['a']);
    expect(onShow).not.toHaveBeenCalled();
    expect(store.wiggled.get()).toEqual({ id: 'a', token: 1 });
  });

  it('does not change the toast list or the stack', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a' }));
    const toasts = store.toasts.get();
    const stack = store.stack.get();

    store.wiggle('a');

    expect(store.toasts.get()).toBe(toasts);
    expect(store.stack.get()).toBe(stack);
  });

  it('restarts the auto-dismiss timer', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(900);

    store.wiggle('a');

    jest.advanceTimersByTime(999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('keeps a persistent toast and a loading toast without a timer', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 'persistent' }));
    store.add(entry({ id: 'b', duration: 1000, config: { isLoading: true } }));

    store.wiggle('a');
    store.wiggle('b');
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('keeps a paused toast paused, with its full duration left', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(900);
    store.pauseTimer('a');

    store.wiggle('a');
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });
});

describe('loading state', () => {
  it('keeps a loading toast past its duration', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000, config: { isLoading: true } }));

    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('starts the full duration when an update ends the loading state', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000, config: { isLoading: true } }));
    jest.advanceTimersByTime(5000);

    store.update('a', { config: { isLoading: false } });

    jest.advanceTimersByTime(999);
    expect(ids(store)).toEqual(['a']);

    jest.advanceTimersByTime(1);
    expect(ids(store)).toEqual([]);
  });

  it('stops the timer when an update starts the loading state', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000 }));
    jest.advanceTimersByTime(500);

    store.update('a', { config: { isLoading: true } });
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('keeps a loading toast that is updated without ending the loading state', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000, config: { isLoading: true } }));

    store.update('a', { config: { isLoading: true, label: 'Still saving' } });
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('keeps a toast that stops loading with a persistent duration', () => {
    const store = new ToastStore();
    store.add(
      entry({ id: 'a', duration: 'persistent', config: { isLoading: true } })
    );

    store.update('a', { config: { isLoading: false } });
    jest.advanceTimersByTime(60_000);

    expect(ids(store)).toEqual(['a']);
  });

  it('keeps a toast paused when loading ends while it is paused', () => {
    const store = new ToastStore();
    store.add(entry({ id: 'a', duration: 1000, config: { isLoading: true } }));
    store.pauseTimer('a');

    store.update('a', { config: { isLoading: false } });
    jest.advanceTimersByTime(60_000);
    expect(ids(store)).toEqual(['a']);

    store.resumeTimer('a');
    jest.advanceTimersByTime(1000);
    expect(ids(store)).toEqual([]);
  });

  it('still hides a loading toast manually', () => {
    const store = new ToastStore();
    const onHide = jest.fn();
    store.add(
      entry({ id: 'a', duration: 1000, config: { isLoading: true }, onHide })
    );

    store.remove('a');

    expect(ids(store)).toEqual([]);
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});

describe('maxToasts', () => {
  it('drops the oldest toasts in the same write that adds the new one', () => {
    const store = new ToastStore();
    store.setMaxToasts(2);
    const listener = jest.fn();
    store.add(entry({ id: 'a' }));
    store.add(entry({ id: 'b' }));
    store.toasts.subscribe(listener);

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
