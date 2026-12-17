import { field, minLength } from '@heroui-native/forms';
import { batch, signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React, {
  createRef,
  startTransition,
  Suspense,
  use,
  useImperativeHandle,
  useLayoutEffect,
  useState,
  type Dispatch,
} from 'react';
import { View } from 'react-native';
import { Committed, createCommitCounter, renderModes } from 'test-utils';
import { Input, type InputBinding, type InputRef } from '../../input';
import { TextField, useTextField } from '../index';

jest.mock('../../../helpers/internal/motion', () => ({
  useMotionRootDisabled: () => false,
}));
jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  useHasDefaultThemeBackground: () => false,
}));

const input = () => screen.getByTestId('input');
const root = () => screen.getByTestId('root');

it('uses no external-store hooks for plain flags, even after releasing a binding', async () => {
  const spy = jest.spyOn(React, 'useSyncExternalStore');
  try {
    const ref = createRef<InputRef>();
    const item = field('first');
    const tree = (value: string, bind?: InputBinding) => (
      <TextField testID="root" bind={bind} isRequired={value.length > 2}>
        <Input ref={ref} testID="input" value={bind ? undefined : value} />
      </TextField>
    );
    const { rerender } = await render(tree('a'));
    const node = ref.current;
    expect(node).toBeTruthy();
    await fireEvent(input(), 'focus', {});
    await rerender(tree('long'));
    expect(root().props['data-required']).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    await rerender(tree('a', item));
    expect(ref.current).toBe(node);
    expect(input().props.value).toBe('first');
    expect(countSubscribers(item.required)).toBe(0);
    expect(countSubscribers(item.invalid)).toBe(1);
    spy.mockClear();
    await rerender(tree('react'));
    expect(spy).not.toHaveBeenCalled();
    expect(countSubscribers(item.invalid)).toBe(0);
    expect(ref.current).toBe(node);
    expect(input().props['data-focused']).toBe(true);
  } finally {
    spy.mockRestore();
  }
});

it('commits batched flags together, releases overrides and ignores text-only sources', async () => {
  const item = field('', minLength(2));
  const commits = createCommitCounter();
  const children = <Input testID="input" />;
  const tree = (bind: InputBinding, override?: boolean) => (
    <Committed id="root" counter={commits}>
      <TextField testID="root" bind={bind} isInvalid={override}>
        {children}
      </TextField>
    </Committed>
  );
  const { rerender, unmount } = await render(tree(item));
  commits.clear();
  await act(() =>
    batch(() => {
      item.disabled.set(true);
      item.required.set(true);
      item.blur();
    })
  );
  expect(commits.get('root')).toBe(1);
  expect(root().props).toMatchObject({
    'data-required': true,
    'data-disabled': true,
    'data-invalid': true,
  });
  await rerender(tree(item, false));
  expect(countSubscribers(item.invalid)).toBe(0);
  expect(input().props['data-invalid']).toBe(false);
  await rerender(tree(item));
  expect(input().props['data-invalid']).toBe(true);
  const plain = signal('plain');
  await rerender(tree(plain));
  expect(root().props).toMatchObject({
    'data-required': false,
    'data-disabled': false,
    'data-invalid': false,
  });
  expect(countSubscribers(plain)).toBe(1);
  for (const flag of [item.disabled, item.required, item.invalid]) {
    expect(countSubscribers(flag)).toBe(0);
  }
  await unmount();
  expect(countSubscribers(plain)).toBe(0);
});

it('rechecks a flag changed during ref attachment before subscriptions were installed', async () => {
  const item = field('');
  const attach = (node: InputRef | null) => {
    if (node) item.disabled.set(true);
  };
  await render(
    <TextField bind={item} testID="root">
      <Input ref={attach} testID="input" />
    </TextField>
  );
  expect(root().props['data-disabled']).toBe(true);
  expect(input().props.editable).toBe(false);
});

type Step = { bind?: InputBinding; wait?: Promise<void> };
function Pause({ wait }: { wait: Promise<void> }) {
  use(wait);
  return null;
}

describe.each(renderModes)('TextField ownership (%s)', (_mode, renderIn) => {
  it('keeps only committed flag subscriptions during a suspended switch', async () => {
    const a = field('a', minLength(2));
    const b = field('b', minLength(2));
    const gate = Promise.withResolvers<void>();
    const update = createRef<Dispatch<Step>>();
    const ref = createRef<InputRef>();
    function Form() {
      const [{ bind, wait }, set] = useState<Step>({ bind: a });
      useImperativeHandle(update, () => set, []);
      return (
        <Suspense fallback={<View testID="loading" />}>
          <TextField testID="root" bind={bind}>
            <Input ref={ref} testID="input" />
          </TextField>
          {wait && <Pause wait={wait} />}
        </Suspense>
      );
    }
    const { unmount } = await renderIn(<Form />);
    const node = ref.current;
    await fireEvent(input(), 'focus', {});
    await act(() =>
      startTransition(() => update.current?.({ bind: b, wait: gate.promise }))
    );
    expect(screen.queryByTestId('loading')).toBeNull();
    expect(countSubscribers(a.required)).toBe(1);
    expect(countSubscribers(b.required)).toBe(0);
    await act(() => {
      a.required.set(true);
      b.blur();
    });
    expect(root().props['data-required']).toBe(true);
    expect(input().props['data-invalid']).toBe(false);
    await act(async () => {
      gate.resolve();
      await gate.promise;
    });
    expect(ref.current).toBe(node);
    expect(input().props['data-focused']).toBe(true);
    expect(root().props['data-required']).toBe(false);
    expect(input().props['data-invalid']).toBe(true);
    expect(countSubscribers(a.required)).toBe(0);
    expect(countSubscribers(b.required)).toBe(1);
    await unmount();
    expect(countSubscribers(b.required)).toBe(0);
  });

  it('coalesces hidden flag changes and reads the latest flags on first reveal', async () => {
    const item = field('a', minLength(2));
    const gate = Promise.withResolvers<void>();
    const layouts: boolean[][] = [];
    function Consumer() {
      const { isInvalid, isDisabled, isRequired } = useTextField();
      useLayoutEffect(() => {
        layouts.push([isInvalid, isDisabled, isRequired]);
      });
      return null;
    }
    const child = (
      <TextField bind={item} testID="root">
        <Input testID="input" />
        <Consumer />
      </TextField>
    );
    const tree = (hide: boolean) => (
      <Suspense fallback={<View testID="loading" />}>
        {child}
        {hide && <Pause wait={gate.promise} />}
      </Suspense>
    );
    const { rerender, unmount } = await renderIn(tree(false));
    await rerender(tree(true));
    expect(screen.getByTestId('loading')).toBeTruthy();
    layouts.length = 0;
    await act(() => {
      item.required.set(true);
      expect(countSubscribers(item.required)).toBe(0);
      item.blur();
      item.disabled.set(true);
      item.required.set(false);
    });
    expect(layouts).toEqual([]);
    await act(async () => {
      gate.resolve();
      await gate.promise;
    });
    expect(layouts.length).toBeGreaterThan(0);
    for (const layout of layouts) expect(layout).toEqual([true, true, false]);
    expect(input().props.editable).toBe(false);
    await act(() => item.disabled.set(false));
    expect(input().props.editable).toBe(true);
    await unmount();
    expect(countSubscribers(item.invalid)).toBe(0);
  });
});

it('publishes a previously seen flag combination after a binding switch', async () => {
  const first = field('first');
  const second = field('second');
  const tree = (bind: InputBinding) => (
    <TextField testID="root" bind={bind}>
      <Input testID="input" />
    </TextField>
  );
  const { rerender } = await render(tree(first));
  await act(() => first.disabled.set(true));
  expect(input().props.editable).toBe(false);
  await rerender(tree(second));
  expect(input().props.editable).toBe(true);
  await act(() => second.disabled.set(true));
  expect(input().props.editable).toBe(false);
});

it('keeps focused text current when the new field returns to an earlier value before commit', async () => {
  const first = field('first', minLength(2), 'change');
  const second = field('second', minLength(2), 'change');
  const ref = createRef<InputRef>();
  const tree = (bind: InputBinding) => (
    <TextField testID="root" bind={bind}>
      <Input ref={ref} testID="input" />
    </TextField>
  );
  const { rerender } = await render(tree(first));
  const node = ref.current;
  await fireEvent(input(), 'focus', {});
  await fireEvent.changeText(input(), 'x');
  expect(root().props['data-invalid']).toBe(true);
  await rerender(tree(second));
  expect(input().props.value).toBe('second');
  expect(root().props['data-invalid']).toBe(false);
  await act(() => {
    second.change('intermediate');
    second.change('x');
  });
  expect(input().props.value).toBe('x');
  expect(root().props['data-invalid']).toBe(true);
  expect(ref.current).toBe(node);
  expect(input().props['data-focused']).toBe(true);
  await act(() => {
    second.change('valid');
    second.change('y');
  });
  expect(input().props.value).toBe('y');
  expect(input().props['data-invalid']).toBe(true);
  await fireEvent(input(), 'blur', {});
  expect(second.focused.peek()).toBe(false);
  expect(input().props.value).toBe('y');
});

it('commits changed text when validation reverts before React renders', async () => {
  const check = signal(true);
  const item = field(
    'valid',
    (value) => (check.get() && value.length < 2 ? 'Too short' : undefined),
    'change'
  );
  await render(
    <TextField testID="root" bind={item}>
      <Input testID="input" />
    </TextField>
  );
  await act(() => {
    item.change('x');
    expect(item.invalid.peek()).toBe(true);
    check.set(false);
  });
  expect(root().props['data-invalid']).toBe(false);
  expect(input().props.value).toBe('x');
});
