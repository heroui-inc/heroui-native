import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { pressByTestId } from 'test-utils';
import { Item, Root } from '..';

it('announces one named radio per option and respects group and item disabling', async () => {
  const request = jest.fn();
  const press = jest.fn();
  const tree = (disabled: boolean) => (
    <Root
      testID="group"
      defaultValue="a"
      isDisabled={disabled}
      onValueChange={request}
    >
      <Item value="a">
        <Text>Basic</Text>
      </Item>
      <Item value="b" testID="b" isDisabled={false} onPress={press}>
        <Text>Pro</Text>
      </Item>
      <Item value="c" testID="c" isDisabled onPress={press}>
        <Text>Plus</Text>
      </Item>
    </Root>
  );

  const { rerender } = await render(tree(true));
  expect(screen.getByTestId('group').props.role).toBe('radiogroup');
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  expect(
    screen.getByRole('radio', { name: 'Basic', checked: true })
  ).toBeDisabled();
  expect(screen.getByRole('radio', { name: 'Pro' })).toBeDisabled();
  await pressByTestId('b');

  await rerender(tree(false));
  expect(screen.getByRole('radio', { name: 'Plus' })).toBeDisabled();
  await pressByTestId('c');
  expect(request).not.toHaveBeenCalled();
  expect(press).not.toHaveBeenCalled();

  await pressByTestId('b');
  expect(screen.getByRole('radio', { name: 'Pro' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Basic' })).not.toBeChecked();
  expect(request.mock.calls).toEqual([['b']]);
  expect(press).toHaveBeenCalledTimes(1);
});
