import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, Fragment, StrictMode, type ComponentRef } from 'react';
import { StyleSheet, type TextInput, type View } from 'react-native';
import { InputGroup, type InputRef } from '../../../../test-utils/input-group';
import { FormFieldProvider } from '../../../helpers/internal/contexts';

function measure(testID: string, width: number) {
  return fireEvent(screen.getByTestId(testID), 'layout', {
    nativeEvent: { layout: { width } },
  });
}

function padding(testID = 'field') {
  const style = StyleSheet.flatten(screen.getByTestId(testID).props.style);
  return [style.paddingStart, style.paddingEnd];
}

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('InputGroup (%s)', (_mode, wrapper) => {
  it('resets only the removed side, including after a decorator remounts', async () => {
    const tree = (prefix: boolean, suffix: boolean) => (
      <InputGroup>
        {prefix && <InputGroup.Prefix testID="prefix" />}
        <InputGroup.Input testID="field" />
        {suffix && <InputGroup.Suffix testID="suffix" />}
      </InputGroup>
    );
    const { rerender } = await render(tree(true, true), { wrapper });
    await measure('prefix', 34);
    await measure('suffix', 40);
    expect(padding()).toEqual([34, 40]);

    await rerender(tree(false, true));
    expect(padding()).toEqual([undefined, 40]);
    await rerender(tree(true, false));
    expect(padding()).toEqual([undefined, undefined]);
    await measure('prefix', 28);
    expect(padding()).toEqual([28, undefined]);
    await measure('prefix', 0);
    expect(padding()).toEqual([undefined, undefined]);
  });

  it('keeps separate native refs and reports only accepted controlled edits across remeasurement', async () => {
    const root = createRef<ComponentRef<typeof View>>();
    const prefix = createRef<ComponentRef<typeof View>>();
    const ref = createRef<InputRef>();
    const onChangeText = jest.fn();
    const callback = jest.fn();
    const tree = (value: string) => (
      <InputGroup ref={root} testID="root">
        <InputGroup.Prefix ref={prefix} testID="prefix" />
        <InputGroup.Input
          ref={ref}
          testID="field"
          value={value}
          onChangeText={onChangeText}
        />
      </InputGroup>
    );

    const { rerender, unmount } = await render(tree('a'), { wrapper });
    const input = ref.current!;
    expect(root.current).toHaveProperty('props.testID', 'root');
    expect(prefix.current).toHaveProperty('props.testID', 'prefix');
    expect(typeof root.current?.measure).toBe('function');
    expect(typeof input.focus).toBe('function');
    expect(typeof input.blur).toBe('function');

    const stop = input.subscribe({ callback });
    await fireEvent.changeText(screen.getByTestId('field'), 'ab');
    expect(onChangeText).toHaveBeenCalledWith('ab');
    await measure('prefix', 35);
    expect(input.getValue()).toBe('a');
    expect(callback).not.toHaveBeenCalled();

    await rerender(tree('AB'));
    await rerender(tree('AB'));
    expect(ref.current).toBe(input);
    expect(input.getValue()).toBe('AB');
    expect(callback.mock.calls).toEqual([['AB', 'a']]);
    stop();
    stop();
    await rerender(tree(''));
    expect(callback).toHaveBeenCalledTimes(1);

    await unmount();
    expect(ref.current).toBeNull();
    expect(root.current).toBeNull();
    expect(prefix.current).toBeNull();
  });

  it('keeps native edits through layout and switches modes without replaying defaults', async () => {
    const ref = createRef<InputRef>();
    const callback = jest.fn();
    const controller = new AbortController();
    const tree = (defaultValue: string, value?: string) => (
      <InputGroup>
        <InputGroup.Input
          ref={ref}
          testID="field"
          defaultValue={defaultValue}
          value={value}
        />
        <InputGroup.Suffix testID="suffix" />
      </InputGroup>
    );

    const { rerender } = await render(tree('a'), { wrapper });
    const input = ref.current!;
    input.subscribe({ callback, signal: controller.signal });
    expect(input.getValue()).toBe('a');

    const { onChangeText } = screen.getByTestId('field').props;
    await act(() => {
      onChangeText('ab');
      onChangeText('abc');
      onChangeText('abc');
    });
    await measure('suffix', 25);
    await rerender(tree('ignored'));
    expect(input.getValue()).toBe('abc');
    await act(() => input.clear());
    expect(input.getValue()).toBe('');
    await rerender(tree('ignored', 'parent'));
    await rerender(tree('ignored'));
    expect(input.getValue()).toBe('');

    controller.abort();
    await fireEvent.changeText(screen.getByTestId('field'), 'native');
    expect(input.getValue()).toBe('native');
    expect(callback.mock.calls).toEqual([
      ['ab', 'a'],
      ['abc', 'ab'],
      ['', 'abc'],
      ['parent', ''],
      ['', 'parent'],
    ]);
  });
});

it('keeps logical padding local to each group and respects inline overrides and the latest layout handler', async () => {
  const first = jest.fn();
  const latest = jest.fn();
  const native = createRef<ComponentRef<typeof TextInput>>();
  const tree = (onLayout: () => void) => (
    <>
      <InputGroup style={{ direction: 'rtl' }}>
        <InputGroup.Prefix testID="prefix" onLayout={onLayout} />
        <InputGroup.Input
          testID="field"
          ref={native}
          style={{ paddingEnd: 12 }}
        />
        <InputGroup.Suffix testID="suffix" />
      </InputGroup>
      <InputGroup>
        <InputGroup.Input testID="other" />
      </InputGroup>
    </>
  );
  const { rerender } = await render(tree(first));
  await measure('prefix', 33);
  await measure('suffix', 50);
  await rerender(tree(latest));
  expect(padding()).toEqual([33, 12]);
  await measure('prefix', 45);
  expect(first).toHaveBeenCalledTimes(1);
  expect(latest).toHaveBeenCalledWith({
    nativeEvent: { layout: { width: 45 } },
  });
  expect(padding()).toEqual([45, 12]);
  expect(padding('other')).toEqual([undefined, undefined]);
  expect(typeof native.current?.focus).toBe('function');
});

it('inherits disabled state, allows overrides and hides only decorative content', async () => {
  const tree = (isDisabled?: boolean) => (
    <FormFieldProvider
      value={{
        isDisabled: true,
        isRequired: false,
        isInvalid: false,
        hasFieldPadding: false,
      }}
    >
      <InputGroup isDisabled={isDisabled}>
        <InputGroup.Prefix isDecorative testID="prefix" />
        <InputGroup.Input testID="field" />
        <InputGroup.Suffix testID="suffix" className="px-6" />
      </InputGroup>
      <InputGroup isDisabled>
        <InputGroup.Input testID="override" isDisabled={false} />
      </InputGroup>
      <InputGroup.Prefix testID="standalone" />
    </FormFieldProvider>
  );
  const { rerender } = await render(tree());
  expect(screen.getByTestId('field').props.editable).toBe(false);
  expect(screen.getByTestId('override').props.editable).toBe(true);
  expect(screen.getByTestId('standalone').props.pointerEvents).toBe('none');
  expect(screen.getByTestId('suffix').props).toMatchObject({
    'data-disabled': true,
    'pointerEvents': 'none',
  });

  await rerender(tree(false));
  expect(screen.getByTestId('field').props.editable).toBe(true);
  const suffix = screen.getByTestId('suffix');
  expect(suffix.props['data-disabled']).toBe(false);
  expect(suffix.props.pointerEvents).toBeUndefined();
  expect(suffix.props.className.split(' ')).toContain('px-6');
  expect(screen.queryByTestId('prefix')).toBeNull();
  expect(
    screen.getByTestId('prefix', { includeHiddenElements: true }).props
  ).toMatchObject({
    'data-disabled': false,
    'pointerEvents': 'none',
    'accessibilityElementsHidden': true,
    'importantForAccessibility': 'no-hide-descendants',
  });
});
