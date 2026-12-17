jest.mock('../../../helpers/internal/motion', () => ({
  useMotionRootDisabled: () => false,
}));
jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import { createForm, field, minLength } from '@heroui-native/forms';
import { computed, signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { createStore } from '@heroui-native/store';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, StrictMode } from 'react';
import { Committed, createCommitCounter } from 'test-utils';
import { InputGroup } from '../../input-group';
import { TextField } from '../../text-field';
import { Input, type InputProps, type InputRef } from '../index';

const input = () => screen.getByTestId('text');

it('binds a store member inside an input group without subscribing siblings', async () => {
  const store = createStore({ name: 'Ada', other: 'ok' });
  const count = createCommitCounter();
  const onChange = jest.fn();
  await render(
    <TextField>
      <InputGroup>
        <Committed counter={count} id="prefix">
          <InputGroup.Prefix />
        </Committed>
        <Committed counter={count} id="input">
          <InputGroup.Input
            bind={store.name}
            testID="text"
            onChangeText={onChange}
          />
        </Committed>
      </InputGroup>
      <Committed counter={count} id="other">
        <Input bind={store.other} />
      </Committed>
    </TextField>
  );
  expect(input().props.value).toBe('Ada');
  expect(input().props.bind).toBeUndefined();
  count.clear();
  await fireEvent.changeText(input(), 'Eve');
  expect(store.name.get()).toBe('Eve');
  expect(count.ids()).toEqual(['input']);
  await act(() => store.name.set('Sam'));
  expect(input().props.value).toBe('Sam');
  expect(onChange.mock.calls).toEqual([['Eve']]);
  expect(count.ids()).toEqual(['input']);
});

it('uses field editing, blur, local overrides and reset', async () => {
  const form = createForm({ name: 'Ada' }).validate({ name: minLength(2) });
  const onBlur = jest.fn();
  const tree = (override?: boolean) => (
    <Input
      testID="text"
      bind={form.name}
      isInvalid={override}
      onBlur={onBlur}
    />
  );
  const { rerender, unmount } = await render(tree());
  await fireEvent.changeText(input(), 'a');
  expect(input().props['data-invalid']).toBe(false);
  await fireEvent(input(), 'blur', { nativeEvent: { target: 1 } });
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(form.name.touched.get()).toBe(true);
  expect(input().props['data-invalid']).toBe(true);
  await rerender(tree(false));
  expect(input().props['data-invalid']).toBe(false);
  expect(countSubscribers(form.name.invalid)).toBe(0);
  await rerender(tree());
  expect(input().props['data-invalid']).toBe(true);
  await act(() => form.reset());
  expect(input().props.value).toBe('Ada');
  expect(input().props['data-invalid']).toBe(false);
  await unmount();
  expect(countSubscribers(form.name.invalid)).toBe(0);
  expect(countSubscribers(form.name)).toBe(0);
});

it('retargets equal bindings without losing the native node or imperative listeners', async () => {
  const a = signal('same');
  const b = field('same', minLength(2), 'change');
  const ref = createRef<InputRef>();
  const listener = jest.fn();
  const tree = (props: InputProps) => (
    <StrictMode>
      <Input {...props} ref={ref} testID="text" />
    </StrictMode>
  );
  const { rerender, unmount } = await render(tree({ bind: a }));
  const node = ref.current;
  if (!node) throw Error('Missing ref');
  const stop = node.subscribe({ callback: listener });
  await rerender(tree({ bind: b }));
  expect(ref.current).toBe(node);
  expect(countSubscribers(a)).toBe(0);
  await act(() => {
    a.set('old');
    b.set('first');
    b.set('second');
  });
  expect(node.getValue()).toBe('second');
  expect(listener.mock.calls).toEqual([
    ['first', 'same'],
    ['second', 'first'],
  ]);
  await act(() => node.clear());
  expect(b.get()).toBe('');
  expect(input().props['data-invalid']).toBe(true);
  await rerender(tree({ value: 'controlled' }));
  expect(countSubscribers(b)).toBe(0);
  await fireEvent.changeText(input(), 'rejected');
  expect(node.getValue()).toBe('controlled');
  await rerender(tree({}));
  expect(node.getValue()).toBe('');
  await fireEvent.changeText(input(), 'native');
  expect(node.getValue()).toBe('native');
  await rerender(tree({ bind: a }));
  expect(ref.current).toBe(node);
  expect(node.getValue()).toBe('old');
  stop();
  stop();
  expect(countSubscribers(a)).toBe(1);
  await unmount();
  expect(countSubscribers(a)).toBe(0);
});

it.each(['value', 'defaultValue'])(
  'rejects bind with an empty %s at runtime',
  async (key) => {
    const props = { bind: signal('text'), [key]: '' };
    await expect(render(<Input {...props} />)).rejects.toThrow(
      'Input cannot combine bind with value or defaultValue'
    );
  }
);

it('rejects mixed ownership and read-only sources in TypeScript', () => {
  const value = signal('');
  const derived = computed(() => value.get());
  const accept = (_props: InputProps) => {};
  accept({ bind: value });
  // @ts-expect-error Controlled text and bindings are exclusive.
  accept({ bind: value, value: 'other' });
  // @ts-expect-error A binding supplies its own initial value.
  accept({ bind: value, defaultValue: 'other' });
  // @ts-expect-error Computed values cannot accept edits.
  accept({ bind: derived });
  // @ts-expect-error Text inputs edit strings.
  accept({ bind: signal(42) });
});

it('only reads the invalid signal when it can affect the input', async () => {
  const source = field('', minLength(2));
  source.blur();
  const readInvalid = jest.fn(() => source.invalid);
  const binding = {
    peek: () => source.peek(),
    set: source.change,
    subscribe: (listener: (text: string) => void) => source.subscribe(listener),
    get invalid() {
      return readInvalid();
    },
  };
  const tree = (parent: boolean, local?: boolean) => (
    <TextField isInvalid={parent}>
      <Input testID="text" bind={binding} isInvalid={local} />
    </TextField>
  );
  const { rerender } = await render(tree(false, false));
  expect(input().props['data-invalid']).toBe(false);
  await rerender(tree(true));
  expect(input().props['data-invalid']).toBe(true);
  expect(readInvalid).not.toHaveBeenCalled();
  await rerender(tree(false));
  expect(readInvalid).toHaveBeenCalled();
  expect(input().props['data-invalid']).toBe(true);
});

it('skips input commits when only a validation message changes', async () => {
  const count = createCommitCounter();
  const form = createForm({ name: 'Ada', other: 'ok' }).validate({
    name: (_, fields) => fields.other.get() || undefined,
  });
  form.name.blur();
  await render(
    <Committed counter={count} id="text">
      <Input bind={form.name} testID="text" />
    </Committed>
  );
  count.clear();
  expect(input().props['data-invalid']).toBe(true);
  await act(() => form.other.change('second issue'));
  expect(count.get('text')).toBe(0);
  await act(() => form.other.change(''));
  expect(input().props['data-invalid']).toBe(false);
  expect(count.get('text')).toBe(1);
});

it('recomputes input classes when placement, variant or color overrides change', async () => {
  const { rerender } = await render(
    <Input testID="text" containerClassName="w-24" value="first" />
  );
  expect(input().props.className).toContain('w-24');
  await rerender(
    <Input
      testID="text"
      background={<Input.Background />}
      containerClassName="w-24"
      className="text-lg"
      variant="secondary"
      selectionColorClassName="accent-primary"
      placeholderColorClassName="accent-muted"
      value="second"
    />
  );
  expect(input().props.className).not.toContain('w-24');
  expect(input().props.className).toContain('text-lg');
  expect(input().props.className).toContain('input__input--variant-secondary');
  expect(input().props.selectionColorClassName).toContain('accent-primary');
  expect(input().props.placeholderTextColorClassName).toContain('accent-muted');
});

it('keeps the focused native input when a plain React input binds and releases a field', async () => {
  const source = field('same', minLength(2), 'blur');
  const ref = createRef<InputRef>();
  const onBlur = jest.fn();
  const tree = (props: InputProps) => (
    <StrictMode>
      <Input {...props} testID="text" ref={ref} onBlur={onBlur} />
    </StrictMode>
  );
  const { rerender } = await render(tree({ value: 'same' }));
  const original = ref.current;
  expect(original).toBeTruthy();
  await fireEvent(input(), 'focus', { nativeEvent: { target: 1 } });
  for (const props of [
    { bind: source },
    { value: 'same' },
    { bind: source },
    {},
  ] as const) {
    await rerender(tree(props));
    expect(ref.current).toBe(original);
    expect(input().props['data-focused']).toBe(true);
    expect(onBlur).not.toHaveBeenCalled();
  }
  expect(countSubscribers(source)).toBe(0);
  expect(countSubscribers(source.invalid)).toBe(0);
  await act(() => source.set('detached'));
  expect(original?.getValue()).toBe('');
});

it('keeps plain callbacks current after releasing a focused binding', async () => {
  const item = field('bound');
  const ref = createRef<InputRef>();
  const previous = jest.fn();
  const current = jest.fn();
  const { rerender } = await render(
    <Input ref={ref} testID="text" bind={item} onChangeText={previous} />
  );

  await fireEvent(input(), 'focus', {});
  expect(item.focused.peek()).toBe(true);

  await rerender(
    <Input ref={ref} testID="text" value="plain" onChangeText={previous} />
  );
  expect(item.focused.peek()).toBe(false);
  const writeFocus = jest.spyOn(item.focused, 'set');

  await rerender(
    <Input ref={ref} testID="text" value="latest" onChangeText={current} />
  );
  await fireEvent(input(), 'blur', {});
  await fireEvent(input(), 'focus', {});
  await fireEvent.changeText(input(), 'edit');

  expect(current).toHaveBeenCalledWith('edit');
  expect(previous).not.toHaveBeenCalled();
  expect(ref.current?.getValue()).toBe('latest');
  expect(item.peek()).toBe('bound');
  expect(writeFocus).not.toHaveBeenCalled();
  expect(countSubscribers(item)).toBe(0);
});

it('catches a field update from the native ref before layout subscriptions attach', async () => {
  const source = field('same', minLength(2), 'change');
  const attach = (node: InputRef | null) => {
    if (node) source.change('a');
  };
  const { unmount } = await render(
    <StrictMode>
      <Input bind={source} ref={attach} testID="text" />
    </StrictMode>
  );
  expect(input().props.value).toBe('a');
  expect(input().props['data-invalid']).toBe(true);
  await act(() => source.change('valid'));
  expect(input().props.value).toBe('valid');
  expect(input().props['data-invalid']).toBe(false);
  await unmount();
  expect(countSubscribers(source)).toBe(0);
  expect(countSubscribers(source.invalid)).toBe(0);
});

it('shares one binding subscription with ref listeners and retargets both', async () => {
  const first = signal('one');
  const second = signal('two');
  const ref = createRef<InputRef>();
  const tree = (bind: typeof first) => <Input ref={ref} bind={bind} />;
  const { rerender, unmount } = await render(tree(first));
  const a = jest.fn();
  const b = jest.fn();
  const stop = ref.current?.subscribe({ callback: a });
  ref.current?.subscribe({ callback: b });
  expect(countSubscribers(first)).toBe(1);
  await act(() => {
    first.set('edit');
    first.set('more');
  });
  stop?.();
  await rerender(tree(second));
  expect(countSubscribers(first)).toBe(0);
  expect(countSubscribers(second)).toBe(1);
  await act(() => {
    first.set('ignored');
    second.set('latest');
  });
  expect(a.mock.calls).toEqual([
    ['edit', 'one'],
    ['more', 'edit'],
  ]);
  expect(b.mock.calls).toEqual([
    ...a.mock.calls,
    ['two', 'more'],
    ['latest', 'two'],
  ]);
  await unmount();
  expect(countSubscribers(second)).toBe(0);
});
