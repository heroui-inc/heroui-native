import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { pressByTestId } from 'test-utils';
import { Item, Root } from '..';

it('announces one named checkbox per option and respects group and item disabling', async () => {
  const request = jest.fn();
  const press = jest.fn();
  const tree = (disabled: boolean) => (
    <Root
      testID="group"
      defaultValue={['a']}
      isDisabled={disabled}
      onValueChange={request}
    >
      <Item value="a">
        <Text>Email</Text>
      </Item>
      <Item value="b" testID="b" isDisabled={false} onPress={press}>
        <Text>Push</Text>
      </Item>
      <Item value="c" testID="c" isDisabled onPress={press}>
        <Text>SMS</Text>
      </Item>
    </Root>
  );

  const { rerender } = await render(tree(true));
  expect(screen.getByTestId('group').props.role).toBe('group');
  expect(screen.getAllByRole('checkbox')).toHaveLength(3);
  expect(
    screen.getByRole('checkbox', { name: 'Email', checked: true })
  ).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'Push' })).toBeDisabled();
  await pressByTestId('b');

  await rerender(tree(false));
  expect(screen.getByRole('checkbox', { name: 'SMS' })).toBeDisabled();
  await pressByTestId('c');
  expect(request).not.toHaveBeenCalled();
  expect(press).not.toHaveBeenCalled();

  await pressByTestId('b');
  expect(screen.getByRole('checkbox', { name: 'Push' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Email' })).toBeChecked();
  expect(request.mock.calls).toEqual([[['a', 'b']]]);
  expect(press).toHaveBeenCalledTimes(1);

  await pressByTestId('b');
  expect(screen.getByRole('checkbox', { name: 'Push' })).not.toBeChecked();
});
