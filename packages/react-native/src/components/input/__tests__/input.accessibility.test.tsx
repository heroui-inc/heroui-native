jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

import { fireEvent, render, screen } from '@testing-library/react-native';
import { FormFieldProvider } from '../../../helpers/internal/contexts';
import Input from '../input';

it('keeps the native label and field state, with local overrides', async () => {
  const onChangeText = jest.fn();
  const tree = (override: boolean) => (
    <FormFieldProvider
      value={{
        isDisabled: true,
        isInvalid: true,
        isRequired: false,
        hasFieldPadding: true,
      }}
    >
      <Input
        accessibilityLabel="Email"
        keyboardType="email-address"
        containerClassName="flex-1"
        isDisabled={override ? false : undefined}
        isInvalid={override ? false : undefined}
        onChangeText={onChangeText}
      />
    </FormFieldProvider>
  );

  const { rerender } = await render(tree(false));
  const input = screen.getByLabelText('Email');
  expect(input.props.keyboardType).toBe('email-address');
  expect(input.props.className.split(' ')).toContain('flex-1');
  expect(input.props['data-invalid']).toBe(true);
  expect(input.props['data-disabled']).toBe(true);
  expect(input).toBeDisabled();
  await fireEvent.changeText(input, 'ignored');
  expect(onChangeText).not.toHaveBeenCalled();

  await rerender(tree(true));
  expect(input.props['data-invalid']).toBe(false);
  expect(input.props['data-disabled']).toBe(false);
  await fireEvent.changeText(input, 'hello');
  expect(onChangeText).toHaveBeenCalledWith('hello');
});

it('shares focus and read-only styling with the background and preserves native events', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  const tree = (editable: boolean) => (
    <Input
      accessibilityLabel="Account"
      editable={editable}
      onFocus={onFocus}
      onBlur={onBlur}
      background={<Input.Background testID="background" />}
    />
  );

  const { rerender } = await render(tree(false));
  const input = screen.getByLabelText('Account');
  const background = screen.getByTestId('background');
  expect(input.props.editable).toBe(false);
  expect(background.props['data-readonly']).toBe(true);
  expect(background.props['data-disabled']).toBe(false);

  await rerender(tree(true));
  const event = { nativeEvent: { target: 1 } };
  await fireEvent(input, 'focus', event);
  expect(onFocus).toHaveBeenCalledWith(event);
  expect(input.props['data-focused']).toBe(true);
  expect(background.props['data-focused']).toBe(true);
  expect(background.props['data-readonly']).toBe(false);

  await fireEvent(input, 'blur', event);
  expect(onBlur).toHaveBeenCalledWith(event);
  expect(input.props['data-focused']).toBe(false);
  expect(background.props['data-focused']).toBe(false);
});
