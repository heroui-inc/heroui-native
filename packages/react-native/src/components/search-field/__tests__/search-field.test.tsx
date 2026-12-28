import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  createRef,
  Fragment,
  StrictMode,
  useLayoutEffect,
  useState,
} from 'react';
import { Committed, createCommitCounter } from 'test-utils';
import {
  SearchField,
  type SearchFieldRef,
} from '../../../../test-utils/search-field';
import type { InputRef } from '../../input';

const input = () => screen.getByLabelText('Search');
const clear = () => screen.queryByLabelText('Clear search');

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('SearchField (%s)', (_mode, wrapper) => {
  const renderIn = (element: React.ReactElement) =>
    render(element, { wrapper });

  it('commits controlled text and clear visibility with its parent', async () => {
    const root = createRef<SearchFieldRef>();
    const field = createRef<InputRef>();
    const commits = createCommitCounter();
    const values: string[][] = [];
    const content = (
      <SearchField.Group>
        <SearchField.SearchIcon />
        <SearchField.Input ref={field} />
        <SearchField.ClearButton />
      </SearchField.Group>
    );

    function Form() {
      const [value, setValue] = useState('a');

      useLayoutEffect(() => {
        values.push([
          value,
          root.current!.getValue(),
          field.current!.getValue(),
        ]);
      }, [value]);

      return (
        <Committed id="field" counter={commits}>
          <SearchField ref={root} value={value} onChange={setValue}>
            {content}
          </SearchField>
        </Committed>
      );
    }

    await renderIn(<Form />);
    values.length = 0;
    commits.clear();

    await fireEvent.changeText(input(), 'ab');
    expect(commits.get('field')).toBe(1);
    expect(values).toEqual([['ab', 'ab', 'ab']]);
    commits.clear();

    await fireEvent.press(clear()!);
    expect(commits.get('field')).toBe(1);
    expect(values[1]).toEqual(['', '', '']);
    expect(clear()).toBeNull();
  });

  it('publishes native edits and clears without committing unrelated parts', async () => {
    const root = createRef<SearchFieldRef>();
    const field = createRef<InputRef>();
    const commits = createCommitCounter();
    const onChange = jest.fn();
    const onPress = jest.fn();
    const callback = jest.fn();

    const { unmount } = await renderIn(
      <SearchField ref={root} onChange={onChange}>
        <SearchField.Group>
          <Committed id="icon" counter={commits}>
            <SearchField.SearchIcon />
          </Committed>
          <Committed id="input" counter={commits}>
            <SearchField.Input ref={field} />
          </Committed>
          <Committed id="clear" counter={commits}>
            <SearchField.ClearButton onPress={onPress} />
          </Committed>
        </SearchField.Group>
      </SearchField>
    );

    const node = root.current!;
    expect(typeof node.measure).toBe('function');
    expect(typeof field.current?.focus).toBe('function');
    expect(node.getValue()).toBe('');
    expect(input().props.value).toBeUndefined();
    expect(clear()).toBeNull();
    const stop = node.subscribe({ callback });
    expect(callback).not.toHaveBeenCalled();

    commits.clear();
    await fireEvent.changeText(input(), 'a');
    expect(commits.ids()).toEqual(['clear']);
    commits.clear();

    await fireEvent.changeText(input(), 'ab');
    await fireEvent.changeText(input(), 'ab');
    expect(commits.ids()).toEqual([]);
    expect(node.getValue()).toBe('ab');

    await fireEvent.press(clear()!);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls).toEqual([['a'], ['ab'], ['ab'], ['']]);
    expect(node.getValue()).toBe('');
    expect(field.current?.getValue()).toBe('');
    expect(clear()).toBeNull();

    await fireEvent.changeText(input(), 'next');
    await act(() => field.current?.clear());
    expect(callback.mock.calls).toEqual([
      ['a', ''],
      ['ab', 'a'],
      ['', 'ab'],
      ['next', ''],
      ['', 'next'],
    ]);
    expect(clear()).toBeNull();

    stop();
    stop();
    await fireEvent.changeText(input(), 'last');
    expect(callback).toHaveBeenCalledTimes(5);
    await unmount();
    expect(root.current).toBeNull();
    expect(field.current).toBeNull();
  });

  it('publishes only accepted controlled queries and uses the latest callback', async () => {
    const ref = createRef<SearchFieldRef>();
    const callback = jest.fn();
    const first = jest.fn();
    const latest = jest.fn();
    const contents = (
      <>
        <SearchField.Input />
        <SearchField.ClearButton />
      </>
    );
    const tree = (value: string | undefined, onChange = latest) => (
      <SearchField
        ref={ref}
        value={value}
        defaultValue="seed"
        onChange={onChange}
      >
        {contents}
      </SearchField>
    );
    const { rerender } = await renderIn(tree('x', first));
    ref.current!.subscribe({ callback });
    await fireEvent.changeText(input(), 'xy');
    await fireEvent.press(clear()!);
    expect(first.mock.calls).toEqual([['xy'], ['']]);
    expect(ref.current!.getValue()).toBe('x');
    expect(input().props.value).toBe('x');
    expect(callback).not.toHaveBeenCalled();

    await rerender(tree('x'));
    await act(() => {
      input().props.onChangeText('ab');
      input().props.onChangeText('abc');
    });
    expect(latest.mock.calls).toEqual([['ab'], ['abc']]);
    expect(callback).not.toHaveBeenCalled();
    await rerender(tree('ABC'));
    expect(input().props.value).toBe('ABC');
    await rerender(tree(undefined));
    expect(input().props.value).toBeUndefined();
    expect(clear()).toBeNull();
    await fireEvent.changeText(input(), 'free');
    await rerender(tree(undefined));
    expect(ref.current!.getValue()).toBe('free');
    expect(callback.mock.calls).toEqual([
      ['ABC', 'x'],
      ['', 'ABC'],
      ['free', ''],
    ]);
  });
});

it('keeps clear padding while empty and unregisters removed slots', async () => {
  const tree = (slots: boolean) => (
    <SearchField>
      {slots && <SearchField.SearchIcon />}
      <SearchField.Input />
      {slots && <SearchField.ClearButton />}
    </SearchField>
  );
  const { rerender } = await render(tree(true));
  expect(input().props.className).toContain(
    'search-field__input--with-search-icon'
  );
  expect(input().props.className).toContain(
    'search-field__input--with-clear-button'
  );
  expect(clear()).toBeNull();
  await rerender(tree(false));
  expect(input().props.className).not.toContain('search-field__input--with-');
});

it('updates only input padding when an opaque wrapper changes its slots', async () => {
  const commits = createCommitCounter();
  const fixed = (
    <Committed id="icon" counter={commits}>
      <SearchField.SearchIcon />
    </Committed>
  );
  function OptionalButton({ show }: { show: boolean }) {
    return show ? <SearchField.ClearButton /> : null;
  }
  const tree = (show: boolean) => (
    <SearchField defaultValue="term">
      <SearchField.Group>
        {fixed}
        <SearchField.Input />
        <OptionalButton show={show} />
      </SearchField.Group>
    </SearchField>
  );
  const { rerender } = await render(tree(false));
  expect(input().props.className).not.toContain(
    'search-field__input--with-clear-button'
  );
  commits.clear();

  await rerender(tree(true));
  expect(input().props.className).toContain(
    'search-field__input--with-clear-button'
  );
  expect(clear()).not.toBeNull();
  await rerender(tree(false));
  expect(input().props.className).not.toContain(
    'search-field__input--with-clear-button'
  );
  expect(commits.get('icon')).toBe(0);
});

it('reserves both slots in the first commit even when Clear starts hidden', async () => {
  const commits = createCommitCounter();
  await render(
    <Committed id="field" counter={commits}>
      <SearchField value="">
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
    </Committed>
  );

  expect(commits.get('field')).toBe(1);
  expect(input().props.className).toContain(
    'search-field__input--with-search-icon'
  );
  expect(input().props.className).toContain(
    'search-field__input--with-clear-button'
  );
  expect(clear()).toBeNull();
});
