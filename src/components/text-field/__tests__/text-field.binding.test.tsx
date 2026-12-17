import {
  createForm,
  field,
  minLength,
  required,
  email as validateEmail,
} from '@heroui-native/forms';
import { useForm } from '@heroui-native/forms/react';
import { signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, StrictMode } from 'react';
import { Committed, createCommitCounter } from 'test-utils';
import { Description } from '../../description';
import { FieldError } from '../../field-error';
import { Input, type InputBinding, type InputRef } from '../../input';
import { Label } from '../../label';
import { TextField } from '../index';

jest.mock('../../../helpers/internal/motion', () => ({
  useMotionRootDisabled: () => false,
  useMotionPresence: () => ({}),
}));
jest.mock('../../../helpers/internal/components', () => ({
  HeroText: require('react-native').Text,
  HeroTextInput: require('react-native').TextInput,
  useHasDefaultThemeBackground: () => false,
}));
jest.mock('react-native-reanimated', () => ({
  View: require('react-native').View,
  createAnimatedComponent: (component: unknown) => component,
}));

const input = () => screen.getByTestId('input');

it('keeps direct useForm defaults and validation local to each mounted field', async () => {
  const renders = jest.fn();
  function Company({ id, initial }: { id: string; initial: string }) {
    renders(id);
    const profile = useForm(
      { company: initial },
      { company: required('Enter a company for ' + id) },
      { validateOn: 'change' }
    );

    return (
      <TextField bind={profile.company}>
        <Label>Company</Label>
        <Input testID={id} />
        <FieldError />
      </TextField>
    );
  }

  const tree = (initial: string) => (
    <>
      <Company id="first" initial={initial} />
      <Company id="second" initial={initial} />
    </>
  );

  const { rerender } = await render(tree('Acme'));
  const first = () => screen.getByTestId('first');
  const second = () => screen.getByTestId('second');
  renders.mockClear();

  await fireEvent.changeText(first(), '');
  expect(screen.getByText('Enter a company for first')).toBeTruthy();
  expect(second().props.value).toBe('Acme');
  expect(renders).not.toHaveBeenCalled();

  await rerender(tree('New default'));
  expect(first().props.value).toBe('');
  expect(second().props.value).toBe('Acme');
  expect(screen.getByText('Enter a company for first')).toBeTruthy();
  await fireEvent.changeText(first(), 'Updated');
  expect(screen.queryByText('Enter a company for first')).toBeNull();
});

it('keeps the factory result and its extensions across renders', async () => {
  const createProfile = jest.fn(() =>
    createForm({ name: 'Ada' })
      .validate({ name: required() })
      .methods(({ name }) => ({ clearName: () => name.set('') }))
  );
  function Profile() {
    const profile = useForm(createProfile);
    return (
      <Input testID="input" bind={profile.name} onBlur={profile.clearName} />
    );
  }

  const { rerender } = await render(<Profile />);
  await fireEvent.changeText(input(), 'Grace');
  await rerender(<Profile />);
  expect(createProfile).toHaveBeenCalledTimes(1);
  expect(input().props.value).toBe('Grace');
  await fireEvent(input(), 'blur', {});
  expect(input().props.value).toBe('');
});

it('uses the required rule for the label and the bound validation message', async () => {
  const profile = createForm({
    email: '',
    username: '',
    password: '',
    company: '',
  }).validate({
    email: [required(), validateEmail()],
    username: [required(), minLength(3)],
    password: [required(), minLength(8)],
    company: required('Enter your company'),
  });

  await render(
    <TextField bind={profile.company} testID="root">
      <Label>Company</Label>
      <Input testID="input" />
      <FieldError />
    </TextField>
  );

  expect(screen.getByText('Company *')).toBeTruthy();
  expect(screen.getByTestId('root').props['data-required']).toBe(true);
  expect(screen.queryByText('Enter your company')).toBeNull();

  await fireEvent(input(), 'blur', {});
  expect(screen.getByText('Enter your company')).toBeTruthy();

  await fireEvent.changeText(input(), 'Acme');
  expect(profile.company.get()).toBe('Acme');
  expect(screen.queryByText('Enter your company')).toBeNull();

  await act(() => profile.reset());
  expect(screen.getByText('Company *')).toBeTruthy();
  expect(screen.queryByText('Enter your company')).toBeNull();

  await act(() => {
    profile.validate({ company: undefined });
  });
  expect(screen.getByText('Company')).toBeTruthy();
  expect(screen.getByTestId('root').props['data-required']).toBe(false);
});

it('isolates value, required, message and read-only updates in a compound field', async () => {
  const count = createCommitCounter();
  const form = createForm({ name: '', issue: 'Too short' }).validate({
    name: (name, fields) => (name.length < 2 ? fields.issue.get() : undefined),
  });
  const { name } = form;
  const { unmount } = await render(
    <StrictMode>
      <TextField bind={name} testID="root">
        <Committed counter={count} id="label">
          <Label>Name</Label>
        </Committed>
        <Committed counter={count} id="input">
          <Input testID="input" />
        </Committed>
        <Committed counter={count} id="hint">
          <Description hideOnInvalid>Hint</Description>
        </Committed>
        <Committed counter={count} id="error">
          <FieldError />
        </Committed>
      </TextField>
    </StrictMode>
  );
  const root = () => screen.getByTestId('root').props;
  expect(root().bind).toBeUndefined();
  expect(input().props.bind).toBeUndefined();
  expect(countSubscribers(name.invalid)).toBe(1);
  count.clear();
  await act(() => name.required.set(true));
  expect(root()['data-required']).toBe(true);
  expect(screen.getByText('Name *')).toBeTruthy();
  expect(count.ids()).toEqual(['label']);
  count.clear();
  await fireEvent.changeText(input(), 'x');
  expect(name.get()).toBe('x');
  expect(count.ids()).toEqual(['input']);
  await fireEvent(input(), 'focus', {});
  expect(name.focused.get()).toBe(true);
  await fireEvent(input(), 'blur', {});
  expect(name.focused.get()).toBe(false);
  expect(name.touched.get()).toBe(true);
  expect(root()['data-invalid']).toBe(true);
  expect(input().props['data-invalid']).toBe(true);
  expect(screen.getByText('Too short')).toBeTruthy();
  expect(screen.queryByText('Hint')).toBeNull();
  count.clear();
  await act(() => form.issue.set('Try again'));
  expect(screen.getByText('Try again')).toBeTruthy();
  expect(count.ids()).toEqual(['error']);
  count.clear();
  await act(() => name.readOnly.set(true));
  expect(input().props.editable).toBe(false);
  expect(input().props['data-readonly']).toBe(true);
  expect(count.ids()).toEqual(['input']);
  await act(() => name.disabled.set(true));
  expect(root()['data-disabled']).toBe(true);
  expect(input().props['data-disabled']).toBe(true);
  expect(input().props['data-readonly']).toBe(false);
  await act(() => form.reset());
  expect(root()['data-invalid']).toBe(false);
  expect(screen.getByText('Hint')).toBeTruthy();
  expect(input().props.value).toBe('');
  await unmount();
  for (const source of [
    name,
    name.invalid,
    name.error,
    name.disabled,
    name.readOnly,
    name.required,
  ]) {
    expect(countSubscribers(source)).toBe(0);
  }
});

it('switches a focused input from React to bound fields and back without remounting', async () => {
  const first = field('first');
  const second = field('second');
  const ref = createRef<InputRef>();
  const tree = (bind?: InputBinding) => (
    <TextField bind={bind}>
      <Input ref={ref} testID="input" value={bind ? undefined : 'React'} />
    </TextField>
  );
  const { rerender, unmount } = await render(tree());
  const node = ref.current;
  await fireEvent(input(), 'focus', {});
  await rerender(tree(first));
  expect(first.focused.get()).toBe(true);
  expect(input().props.value).toBe('first');
  await rerender(tree(second));
  expect(first.focused.get()).toBe(false);
  expect(first.touched.get()).toBe(false);
  expect(countSubscribers(first)).toBe(0);
  expect(countSubscribers(first.invalid)).toBe(0);
  expect(second.focused.get()).toBe(true);
  expect(ref.current).toBe(node);
  await fireEvent.changeText(input(), 'edited');
  expect(second.get()).toBe('edited');
  await rerender(tree());
  expect(second.focused.get()).toBe(false);
  expect(ref.current).toBe(node);
  expect(input().props.value).toBe('React');
  await rerender(tree(first));
  await unmount();
  expect(first.focused.get()).toBe(false);
});

it('honors explicit overrides, custom errors and nested provider boundaries', async () => {
  const item = field('', minLength(2));
  item.blur();
  item.disabled.set(true);
  item.required.set(true);
  item.readOnly.set(true);
  await render(
    <TextField bind={item} isRequired={false} isDisabled={false}>
      <Label>Name</Label>
      <Input isInvalid={false} readOnly={false} testID="input" />
      <FieldError>Custom</FieldError>
      <TextField>
        <Input testID="nested" defaultValue="native" />
      </TextField>
    </TextField>
  );
  expect(screen.getByText('Name')).toBeTruthy();
  expect(screen.getByText('Custom')).toBeTruthy();
  expect(input().props.editable).toBe(true);
  expect(input().props['data-invalid']).toBe(false);
  expect(countSubscribers(item.required)).toBe(0);
  expect(countSubscribers(item.disabled)).toBe(0);
  expect(countSubscribers(item.readOnly)).toBe(0);
  expect(screen.getByTestId('nested').props.defaultValue).toBe('native');
});

it('supports direct Input metadata and rejects competing ownership inside a bound root', async () => {
  const item = field('standalone');
  const { unmount } = await render(<Input testID="input" bind={item} />);
  await act(() => item.disabled.set(true));
  expect(input().props['data-disabled']).toBe(true);
  await act(() => {
    item.disabled.set(false);
    item.readOnly.set(true);
  });
  expect(input().props['data-readonly']).toBe(true);
  await unmount();
  await expect(
    render(
      <TextField bind={signal('bound')}>
        <Input value="other" />
      </TextField>
    )
  ).rejects.toThrow('cannot combine bind');
});

it('runs custom input callbacks after the field update and never echoes external writes', async () => {
  const email = field('Ada', minLength(2, 'Too short'), 'blur');
  const onFocus = jest.fn(() => email.focused.peek());
  const onChangeText = jest.fn(() => email.peek());
  const onBlur = jest.fn(() => [
    email.focused.peek(),
    email.touched.peek(),
    email.error.peek(),
  ]);
  await render(
    <TextField bind={email}>
      <Input testID="input" {...{ onFocus, onChangeText, onBlur }} />
      <FieldError />
    </TextField>
  );

  const event = { nativeEvent: { target: 1 } };
  await fireEvent(input(), 'focus', event);
  expect(onFocus.mock.calls).toEqual([[event]]);
  expect(onFocus).toHaveReturnedWith(true);

  await fireEvent.changeText(input(), 'A');
  expect(onChangeText.mock.calls).toEqual([['A']]);
  expect(onChangeText).toHaveReturnedWith('A');

  await fireEvent(input(), 'blur', event);
  expect(onBlur.mock.calls).toEqual([[event]]);
  expect(onBlur).toHaveReturnedWith([false, true, 'Too short']);
  expect(screen.getByText('Too short')).toBeTruthy();

  await act(() => email.set('Ada'));
  await act(() => email.reset());
  expect(onChangeText).toHaveBeenCalledTimes(1);
});

it('isolates focus styling across controlled, uncontrolled and bound modes', async () => {
  const item = field('bound');
  const commits = createCommitCounter();
  const children = (
    <>
      <Committed counter={commits} id="label">
        <Label>Name</Label>
      </Committed>
      <Committed counter={commits} id="hint">
        <Description>Hint</Description>
      </Committed>
      <Committed counter={commits} id="error">
        <FieldError />
      </Committed>
    </>
  );
  const tree = (bind?: InputBinding, value?: string) => (
    <TextField bind={bind}>
      {children}
      <Committed counter={commits} id="input">
        <Input testID="input" value={value} />
      </Committed>
    </TextField>
  );

  const { rerender } = await render(tree());
  for (const next of [
    tree(),
    tree(undefined, 'controlled'),
    tree(item),
    tree(),
  ]) {
    await rerender(next);
    for (const event of ['focus', 'blur'] as const) {
      commits.clear();
      await fireEvent(input(), event, {});
      expect(input().props['data-focused']).toBe(event === 'focus');
      expect(commits.ids()).toEqual(['input']);
    }
  }
});

it('restores the inherited owner after removing a local binding', async () => {
  const parent = field('parent');
  const local = field('local');
  const ref = createRef<InputRef>();
  const tree = (override: boolean) => (
    <TextField bind={parent}>
      <Input ref={ref} testID="input" {...(override ? { bind: local } : {})} />
    </TextField>
  );
  const { rerender } = await render(tree(true));
  const node = ref.current;
  await fireEvent(input(), 'focus', {});
  await fireEvent.changeText(input(), 'local edit');
  expect(local.peek()).toBe('local edit');
  expect(parent.peek()).toBe('parent');

  await rerender(tree(false));
  expect(ref.current).toBe(node);
  expect(input().props.value).toBe('parent');
  expect(local.focused.peek()).toBe(false);
  expect(local.touched.peek()).toBe(false);
  expect(parent.focused.peek()).toBe(true);
  expect(countSubscribers(local)).toBe(0);
  await fireEvent.changeText(input(), 'parent edit');
  expect(parent.peek()).toBe('parent edit');
  expect(local.peek()).toBe('local edit');
});
