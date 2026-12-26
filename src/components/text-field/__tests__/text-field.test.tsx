import { render, screen } from '@testing-library/react-native';
import { Committed, createCommitCounter } from 'test-utils';
import { Description } from '../../description';
import { FieldError } from '../../field-error';
import { Input } from '../../input';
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

it('updates only the parts that inherit each TextField flag', async () => {
  const commits = createCommitCounter();
  const children = (
    <>
      <Committed counter={commits} id="label">
        <Label>Email</Label>
      </Committed>
      <Committed counter={commits} id="input">
        <Input testID="email" />
      </Committed>
      <Committed counter={commits} id="hint">
        <Description hideOnInvalid>Use your work email</Description>
      </Committed>
      <Committed counter={commits} id="error">
        <FieldError>Invalid email</FieldError>
      </Committed>
      <Committed counter={commits} id="override">
        <Label isRequired={false} isDisabled={false} isInvalid={false}>
          Optional
        </Label>
      </Committed>
    </>
  );

  const { rerender } = await render(<TextField>{children}</TextField>);
  expect(screen.queryByText('Invalid email')).toBeNull();
  commits.clear();

  await rerender(<TextField isRequired>{children}</TextField>);
  expect(commits.ids()).toEqual(['label']);
  expect(screen.getByText('Email *')).toBeTruthy();
  expect(screen.getByText('Optional')).toBeTruthy();
  commits.clear();

  await rerender(
    <TextField isRequired isDisabled>
      {children}
    </TextField>
  );
  expect(commits.ids()).toEqual(['hint', 'input', 'label']);
  expect(screen.getByTestId('email').props.editable).toBe(false);
  commits.clear();

  await rerender(
    <TextField isRequired isDisabled isInvalid>
      {children}
    </TextField>
  );
  expect(commits.ids()).toEqual(['error', 'hint', 'input', 'label']);
  expect(screen.getByTestId('email').props['data-invalid']).toBe(true);
  expect(screen.queryByText('Use your work email')).toBeNull();
  expect(screen.getByText('Invalid email')).toBeTruthy();

  await rerender(<TextField>{children}</TextField>);
  expect(screen.getByTestId('email').props.editable).toBe(true);
  expect(screen.getByText('Use your work email')).toBeTruthy();
  expect(screen.queryByText('Invalid email')).toBeNull();
});

it('commits inline labels once with the new text and required state together', async () => {
  const commits = createCommitCounter();
  const tree = (name: string, required: boolean) => (
    <TextField isRequired={required}>
      <Committed counter={commits} id="label">
        <Label>{name}</Label>
      </Committed>
      <Input />
      <Description>Use your work email</Description>
      <FieldError>Invalid email</FieldError>
    </TextField>
  );

  const { rerender } = await render(tree('Account', false));
  commits.clear();

  await rerender(tree('Email', true));
  expect(screen.getByText('Email *')).toBeTruthy();
  expect(commits.get('label')).toBe(1);
  commits.clear();

  await rerender(tree('Email', false));
  expect(screen.getByText('Email')).toBeTruthy();
  expect(commits.get('label')).toBe(1);
});

it.each(['isDisabled', 'isInvalid', 'isRequired'] as const)(
  'commits the root and its consumers together when %s changes',
  async (flag) => {
    const commits = createCommitCounter();
    const children = (
      <>
        <Label>Email</Label>
        <Input />
        <Description hideOnInvalid>Use your work email</Description>
        <FieldError>Invalid email</FieldError>
      </>
    );

    const tree = (enabled: boolean) => (
      <Committed counter={commits} id="field">
        <TextField {...{ [flag]: enabled }}>{children}</TextField>
      </Committed>
    );

    const { rerender } = await render(tree(false));

    for (const enabled of [true, false]) {
      commits.clear();
      await rerender(tree(enabled));
      expect(commits.get('field')).toBe(1);
    }
  }
);
