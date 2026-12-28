/**
 * Edge cases of the signal engine: errors in listeners and computeds,
 * equality corner cases, graph limits and introspection.
 */
import {
  batch,
  computed,
  countSubscribers,
  createSubscriber,
  keyedComputed,
  keyedSelector,
  linkSubscriber,
  signal,
  unlinkSubscriber,
  type ReadonlySignal,
} from '../signal';

describe('errors in listeners', () => {
  it('runs every listener after a throwing one and rethrows to the writer', () => {
    const source = signal(0);
    const calls: string[] = [];
    source.subscribe(() => calls.push('first'));
    source.subscribe(() => {
      throw new Error('boom');
    });
    source.subscribe(() => calls.push('third'));

    expect(() => source.set(1)).toThrow('boom');

    // The write happened and nobody after the failing listener was skipped.
    expect(source.get()).toBe(1);
    expect(calls).toEqual(['first', 'third']);
  });

  it('rethrows the first error when several listeners throw', () => {
    const source = signal(0);
    const calls: string[] = [];
    source.subscribe(() => {
      calls.push('a');
      throw new Error('first');
    });
    source.subscribe(() => {
      calls.push('b');
      throw new Error('second');
    });

    expect(() => source.set(1)).toThrow('first');
    expect(calls).toEqual(['a', 'b']);
  });

  it('leaves the scheduler clean: the next writes notify normally', () => {
    const source = signal(0);
    const other = signal(0);
    let shouldThrow = true;
    const otherCalls: number[] = [];
    source.subscribe(() => {
      if (shouldThrow) throw new Error('once');
    });
    other.subscribe(() => otherCalls.push(other.get()));

    expect(() => source.set(1)).toThrow('once');
    shouldThrow = false;
    source.set(2);
    other.set(5);

    expect(otherCalls).toEqual([5]);
  });

  it('delivers the other updates of a batch when a listener throws', () => {
    const a = signal(0);
    const b = signal(0);
    const bCalls: number[] = [];
    a.subscribe(() => {
      throw new Error('a failed');
    });
    b.subscribe(() => bCalls.push(b.get()));

    expect(() =>
      batch(() => {
        a.set(1);
        b.set(1);
      })
    ).toThrow('a failed');
    // Delivered in the same batch, not on a later unrelated write.
    expect(bCalls).toEqual([1]);

    b.set(2);
    expect(bCalls).toEqual([1, 2]);
  });

  it('wakes the other keys of a keyed selector when one key listener throws', () => {
    const selected = signal('a');
    const selector = keyedSelector(selected, (key) => key);
    const calls: string[] = [];
    selector.subscribe('a', () => {
      throw new Error('a listener');
    });
    selector.subscribe('b', () => calls.push('b'));

    expect(() => selected.set('b')).toThrow('a listener');
    expect(calls).toEqual(['b']);
    expect(selector.isSelected('b')).toBe(true);
  });

  it('runs a multi-source subscriber after a throwing plain listener', () => {
    const a = signal(0);
    const row = createSubscriber();
    const rowCalls: number[] = [];
    a.subscribe(() => {
      throw new Error('plain');
    });
    linkSubscriber(row, [a], () => rowCalls.push(a.get()));

    expect(() => a.set(1)).toThrow('plain');
    expect(rowCalls).toEqual([1]);
    unlinkSubscriber(row);
  });
});

describe('errors in computeds', () => {
  const failOnTwo = (source: ReadonlySignal<number>) =>
    computed([source], (value) => {
      if (value === 2) throw new Error('two');
      return value * 10;
    });

  it('throws on read for the inputs that fail, never a stale value', () => {
    const source = signal(1);
    const derived = failOnTwo(source);
    expect(derived.get()).toBe(10);

    source.set(2);

    expect(() => derived.get()).toThrow('two');
    // Still failing for the same inputs: not the old 10.
    expect(() => derived.get()).toThrow('two');
  });

  it('recovers when the inputs change, and notifies again', () => {
    const source = signal(1);
    const derived = failOnTwo(source);
    const seen: number[] = [];
    derived.subscribe(() => seen.push(derived.get()));

    expect(() => source.set(2)).toThrow('two');
    source.set(3);

    expect(derived.get()).toBe(30);
    expect(seen).toEqual([30]);
  });
});

describe('equality', () => {
  it('treats NaN as equal to NaN and 0 as different from -0 (Object.is)', () => {
    const notANumber = signal(NaN);
    const zero = signal(0);
    const calls: string[] = [];
    notANumber.subscribe(() => calls.push('nan'));
    zero.subscribe(() => calls.push('zero'));

    notANumber.set(NaN);
    zero.set(-0);

    expect(calls).toEqual(['zero']);
  });

  it('notifies a keyed value once per real change, even for duplicate changed keys', () => {
    const values = signal<string[]>(['a']);
    const expanded = keyedComputed(
      values,
      (state, key: string) => state.includes(key),
      // Lists keys twice on purpose, like `previous.concat(next)` does.
      (previous, next) => previous.concat(next, next)
    );
    let calls = 0;
    expanded.subscribe('a', () => (calls += 1));

    values.set(['b']); // a: true -> false
    values.set(['a', 'a']); // a: false -> true
    values.set(['a']); // a: unchanged

    expect(calls).toBe(2);
  });
});

describe('graph limits', () => {
  it('propagates through a chain of 1000 computeds', () => {
    // Writes notify without recursion; reading a computed pulls its inputs
    // recursively, so chains of several thousand levels exceed the stack.
    // Component graphs are a few levels deep.
    const source = signal(0);
    let last: ReadonlySignal<number> = source;
    for (let i = 0; i < 1000; i++) {
      const previous = last;
      last = computed([previous], (value) => value + 1);
    }
    let seen = -1;
    last.subscribe(() => (seen = last.get()));

    source.set(1);

    expect(seen).toBe(1001);
  });
});

describe('countSubscribers', () => {
  it('counts listeners, computeds and rows, and drops released ones', () => {
    const source = signal(0);
    const derived = computed([source], (value) => value + 1);
    const row = createSubscriber();
    expect(countSubscribers(source)).toBe(0);

    const unsubscribe = source.subscribe(() => {});
    const unsubscribeDerived = derived.subscribe(() => {});
    linkSubscriber(row, [source], () => {});
    // A listener, the computed (following its source) and the row.
    expect(countSubscribers(source)).toBe(3);

    unsubscribe();
    unsubscribeDerived();
    unlinkSubscriber(row);
    expect(countSubscribers(source)).toBe(0);
  });

  it('reports 0 for a store this module did not create', () => {
    const foreign: ReadonlySignal<number> = {
      get: () => 1,
      subscribe: () => () => {},
    };
    expect(countSubscribers(foreign)).toBe(0);
  });
});
