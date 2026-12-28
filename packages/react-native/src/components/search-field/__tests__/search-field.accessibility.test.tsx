import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ComponentRef } from 'react';
import type { TextInput, View } from 'react-native';
import { SearchField } from '../../../../test-utils/search-field';

const input = () => screen.getByLabelText('Search');
const clear = () => screen.queryByLabelText('Clear search');

it('keeps native refs and search accessibility defaults, with caller overrides', async () => {
  const ref = createRef<ComponentRef<typeof View>>();
  const native = createRef<ComponentRef<typeof TextInput>>();
  const press = jest.fn();
  const { rerender } = await render(
    <SearchField ref={ref} isRequired isInvalid isDisabled defaultValue="saved">
      <SearchField.SearchIcon testID="icon" />
      <SearchField.Input ref={native} />
      <SearchField.ClearButton onPress={press} />
    </SearchField>
  );
  expect(ref.current?.measure).toBeDefined();
  expect(native.current?.focus).toBeDefined();
  expect(input().props).toMatchObject({
    accessibilityRole: 'search',
    returnKeyType: 'search',
    editable: false,
    defaultValue: 'saved',
  });
  expect(
    screen.getByTestId('icon', { includeHiddenElements: true }).props
  ).toMatchObject({
    'pointerEvents': 'none',
    'accessibilityElementsHidden': true,
    'importantForAccessibility': 'no-hide-descendants',
    'data-disabled': true,
    'data-invalid': true,
    'data-required': true,
  });
  expect(clear()!.props.accessibilityRole).toBe('button');
  await fireEvent.press(clear()!);
  expect(press).not.toHaveBeenCalled();
  expect(clear()).not.toBeNull();

  await rerender(
    <SearchField defaultValue="changed">
      <SearchField.Input accessibilityLabel="Lookup" returnKeyType="done" />
      <SearchField.ClearButton
        accessibilityLabel="Reset"
        isDisabled
        onPress={press}
      />
    </SearchField>
  );
  expect(screen.getByLabelText('Lookup').props).toMatchObject({
    returnKeyType: 'done',
    defaultValue: 'saved',
  });
  await fireEvent.press(screen.getByLabelText('Reset'));
  expect(press).not.toHaveBeenCalled();
});

it('announces one clear action only while the query is nonempty', async () => {
  await render(
    <SearchField>
      <SearchField.Input />
      <SearchField.ClearButton />
    </SearchField>
  );
  expect(screen.queryByRole('button')).toBeNull();

  await fireEvent.changeText(input(), 'x');
  const action = screen.getByRole('button', { name: 'Clear search' });
  await fireEvent.press(action);
  expect(screen.queryByRole('button')).toBeNull();
});
