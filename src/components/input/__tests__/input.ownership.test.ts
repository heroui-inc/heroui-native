import { field, minLength } from '@heroui-native/forms';
import { signal } from '@heroui-native/signals';
import { BoundInput, readView } from '../input.binding';
import { createInputState } from '../input.ownership';
import { ReactInput } from '../input.react';

describe('React text ownership', () => {
  it('keeps uncontrolled edits across commits', () => {
    const owner = new ReactInput(undefined, 'initial');
    const publish = jest.fn();

    expect(owner.peek()).toBe('initial');
    owner.change('edited', publish);

    expect(owner.commit(undefined)).toBe(false);
    expect(owner.peek()).toBe('edited');
    expect(publish.mock.calls).toEqual([['edited']]);
  });

  it('accepts only committed controlled text and clears once on release', () => {
    const owner = new ReactInput('');
    const publish = jest.fn();

    owner.change('draft', publish);
    expect(owner.peek()).toBe('');
    expect(publish).not.toHaveBeenCalled();

    expect(owner.commit('accepted')).toBe(false);
    expect(owner.peek()).toBe('accepted');
    expect(owner.commit(undefined)).toBe(true);
    expect(owner.peek()).toBe('');
    expect(owner.commit(undefined)).toBe(false);
  });
});

describe('bound text ownership', () => {
  it('writes signals directly and delegates field edits to validation', () => {
    const source = signal('initial');
    const owner = new BoundInput(source, jest.fn());
    owner.change('edited');
    expect(source.get()).toBe('edited');

    const name = field('Ada', minLength(2, 'Too short'), 'change');
    owner.commit(name, undefined, name.peek(), undefined);
    owner.change('A');

    expect(name.error.get()).toBe('Too short');
    expect(source.get()).toBe('edited');
  });

  it('uses text for the common case and reuses unchanged metadata', () => {
    const source = signal('Ada');
    const invalid = signal(false);
    const flags = { invalid };
    const initial = readView(source, flags, undefined);
    expect(initial).toBe('Ada');

    invalid.set(true);
    const view = readView(source, flags, initial);
    expect(view).toMatchObject({ invalid: true, text: 'Ada' });
    expect(readView(source, flags, view)).toBe(view);

    invalid.set(false);
    expect(readView(source, flags, view)).toBe('Ada');
  });

  it('catches writes between render and commit without scheduling twice', () => {
    const source = signal('before');
    const render = jest.fn();
    const owner = new BoundInput(source, render);
    const view = readView(source, undefined, undefined);

    source.set('after');
    owner.commit(source, undefined, view, undefined);

    expect(owner.sync()).toBe(false);
    expect(render.mock.calls).toEqual([['after']]);
  });
});

it('keeps handlers and listeners attached to the committed owner', () => {
  const first = jest.fn();
  const latest = jest.fn();
  const state = createInputState(
    { value: 'React', onChangeText: first },
    jest.fn(),
    jest.fn()
  );
  const listener = jest.fn();
  const subscription = state.subscribe(listener);
  const { onChangeText } = state.handlers;
  const source = signal('bound');

  onChangeText('draft');
  expect(first).toHaveBeenCalledWith('draft');
  expect(listener).not.toHaveBeenCalled();

  const link = source.subscribe(state.publish);
  state.commit(
    { bind: source, onChangeText: latest },
    undefined,
    'bound',
    undefined
  );
  onChangeText('edited');
  expect(source.get()).toBe('edited');
  expect(latest).toHaveBeenCalledWith('edited');

  link.dispose();
  state.commit({ value: 'React again' }, undefined, undefined, 'edited');
  state.commit({}, undefined, undefined, 'edited');
  onChangeText('native');

  expect(source.get()).toBe('edited');
  expect(state.peek()).toBe('native');
  expect(listener.mock.calls).toEqual([
    ['bound'],
    ['edited'],
    ['React again'],
    [''],
    ['native'],
  ]);
  subscription.dispose();
});
