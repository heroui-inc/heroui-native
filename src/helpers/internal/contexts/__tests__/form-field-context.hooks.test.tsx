import { signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Fragment, StrictMode, useLayoutEffect } from 'react';
import { Text } from 'react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { InputGroup } from '../../../../../test-utils/input-group';
import {
  FormFieldProvider,
  useFormField,
  type FormFieldContextValue,
} from '../form-field-context';
import { useFieldState } from '../use-field-state';

const defaults = {
  isRequired: false,
  isDisabled: false,
  isInvalid: false,
  hasFieldPadding: false,
};

type Flag = keyof FormFieldContextValue;

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('FormFieldContext (%s)', (_mode, wrapper) => {
  const renderTree = (tree: React.ReactElement) => render(tree, { wrapper });

  it('commits only the changed flag and skips equal values', async () => {
    const commits = createCommitCounter();
    const flags = Object.keys(defaults) as Flag[];

    function Reader({ flag }: { flag: Flag }) {
      useFormField(flag);
      return null;
    }

    const children = flags.map((flag) => (
      <Committed key={flag} counter={commits} id={flag}>
        <Reader flag={flag} />
      </Committed>
    ));

    const tree = (value: FormFieldContextValue) => (
      <FormFieldProvider value={value}>{children}</FormFieldProvider>
    );

    const { rerender } = await renderTree(tree(defaults));

    let value = defaults;
    for (const flag of flags) {
      commits.clear();
      value = { ...value, [flag]: true };
      await rerender(tree(value));
      expect(commits.ids()).toEqual([flag]);
      expect(commits.get(flag)).toBe(1);

      commits.clear();
      await rerender(tree({ ...value }));
      expect(commits.size).toBe(0);
    }
  });

  it('retargets equal flags and drops the subscription during a local override', async () => {
    const values: boolean[] = [];

    function Reader({ flag, override }: { flag: Flag; override?: boolean }) {
      const value = useFormField(flag, override);
      useLayoutEffect(() => {
        values.push(value);
      });
      return null;
    }

    const tree = (value: FormFieldContextValue, child: React.ReactNode) => (
      <FormFieldProvider value={value}>{child}</FormFieldProvider>
    );

    const { rerender } = await renderTree(
      tree(defaults, <Reader flag="isInvalid" />)
    );

    const reader = <Reader flag="isDisabled" />;
    await rerender(tree(defaults, reader));

    values.length = 0;
    await rerender(tree({ ...defaults, isInvalid: true }, reader));
    expect(values).toEqual([]);

    const disabled = { ...defaults, isDisabled: true };
    await rerender(tree(disabled, reader));
    expect(values).toEqual([true]);

    const override = <Reader flag="isDisabled" override={false} />;
    await rerender(tree(disabled, override));
    expect(values.at(-1)).toBe(false);

    values.length = 0;
    await rerender(tree(defaults, override));
    await rerender(tree(disabled, override));
    expect(values).toEqual([]);

    await rerender(tree(disabled, reader));
    expect(values).toEqual([true]);
  });

  it('publishes related changes together and isolates nested fields', async () => {
    const snapshots: boolean[][] = [];

    function Reader() {
      const invalid = useFormField('isInvalid');
      const required = useFormField('isRequired');
      useLayoutEffect(() => {
        snapshots.push([invalid, required]);
      });
      return null;
    }

    const children = (
      <>
        <Reader />
        <FormFieldProvider value={defaults}>
          <Reader />
        </FormFieldProvider>
      </>
    );

    const tree = (value: FormFieldContextValue) => (
      <FormFieldProvider value={value}>{children}</FormFieldProvider>
    );
    const { rerender } = await renderTree(tree(defaults));
    snapshots.length = 0;

    await rerender(tree({ ...defaults, isInvalid: true, isRequired: true }));
    expect(snapshots).toEqual([[true, true]]);
  });
});

it('keeps unrelated flags out of InputGroup and preserves standalone decorator inheritance', async () => {
  const commits = createCommitCounter();
  const children = (
    <>
      <InputGroup>
        <Committed counter={commits} id="prefix">
          <InputGroup.Prefix />
        </Committed>
        <Committed counter={commits} id="field">
          <InputGroup.Input testID="field" />
        </Committed>
        <Committed counter={commits} id="suffix">
          <InputGroup.Suffix />
        </Committed>
      </InputGroup>
      <Committed counter={commits} id="standalone">
        <InputGroup.Prefix testID="standalone" />
      </Committed>
    </>
  );
  const tree = (value: Partial<FormFieldContextValue>) => (
    <FormFieldProvider value={{ ...defaults, ...value }}>
      {children}
    </FormFieldProvider>
  );

  const { rerender } = await render(tree({}));
  commits.clear();
  await rerender(tree({ isRequired: true }));
  expect(commits.size).toBe(0);

  await rerender(tree({ isInvalid: true }));
  expect(commits.ids()).toEqual(['field']);
  expect(screen.getByTestId('field').props['data-invalid']).toBe(true);

  commits.clear();
  await rerender(tree({ isInvalid: true, isDisabled: true }));
  expect(commits.ids()).toEqual(['field', 'prefix', 'standalone', 'suffix']);
  expect(screen.getByTestId('field').props.editable).toBe(false);
  expect(screen.getByTestId('standalone').props.pointerEvents).toBe('none');
});

it('commits the current flags when an inline child receives new props', async () => {
  const snapshots: [string, boolean, boolean, boolean][] = [];

  function Inline({ name }: { name: string }) {
    const required = useFormField('isRequired');
    const invalid = useFormField('isInvalid');
    const disabled = useFormField('isDisabled');

    useLayoutEffect(() => {
      snapshots.push([name, required, invalid, disabled]);
    });

    return null;
  }

  const tree = (name: string, active: boolean) => (
    <FormFieldProvider
      value={{
        isRequired: active,
        isInvalid: active,
        isDisabled: active,
        hasFieldPadding: false,
      }}
    >
      <Inline name={name} />
    </FormFieldProvider>
  );

  const { rerender } = await render(tree('initial', false));
  snapshots.length = 0;
  await rerender(tree('changed', true));
  await rerender(tree('reset', false));

  expect(snapshots).toEqual([
    ['changed', true, true, true],
    ['reset', false, false, false],
  ]);
});

it('switches individual flag sources without binding the field value', async () => {
  const padding = signal(false);
  const invalid = signal(false);
  const commits = createCommitCounter();
  function Reader({ flag }: { flag: Flag }) {
    const value = useFormField(flag);
    return <Text testID={flag}>{String(value)}</Text>;
  }
  const children = (
    <>
      <Committed id="padding" counter={commits}>
        <Reader flag="hasFieldPadding" />
      </Committed>
      <Committed id="invalid" counter={commits}>
        <Reader flag="isInvalid" />
      </Committed>
    </>
  );

  function Flags({ override }: { override?: boolean }) {
    const state = useFieldState(false, override ?? invalid, false, padding);
    return <FormFieldProvider value={state}>{children}</FormFieldProvider>;
  }

  const { rerender, unmount } = await render(<Flags />);
  expect(countSubscribers(invalid)).toBe(1);
  commits.clear();
  await act(() => padding.set(true));
  expect(screen.getByTestId('hasFieldPadding').props.children).toBe('true');
  expect(commits.ids()).toEqual(['padding']);

  await rerender(<Flags override={false} />);
  expect(countSubscribers(invalid)).toBe(0);
  commits.clear();
  await act(() => invalid.set(true));
  expect(commits.ids()).toEqual([]);
  await rerender(<Flags />);
  expect(commits.ids()).toEqual(['invalid']);
  expect(screen.getByTestId('isInvalid').props.children).toBe('true');
  await unmount();
  expect(countSubscribers(invalid)).toBe(0);
  expect(countSubscribers(padding)).toBe(0);
});
