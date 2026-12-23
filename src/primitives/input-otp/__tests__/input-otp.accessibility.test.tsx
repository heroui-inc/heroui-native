jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
}));

import { fireEvent, render, screen } from '@testing-library/react-native';
import { Group, Root, Separator, Slot } from '../input-otp';

it('announces progress on the input and keeps decorative slots hidden', async () => {
  const onChange = jest.fn();
  const tree = (disabled: boolean) => (
    <Root maxLength={2} isDisabled={disabled} onChange={onChange}>
      <Group>
        <Slot index={0} />
        <Separator />
        <Slot index={1} accessible accessibilityLabel="Last digit" />
      </Group>
    </Root>
  );
  const { rerender } = await render(tree(false));
  const input = screen.getByLabelText('One-time passcode input, 2 digits');
  expect(input.props.accessibilityValue.text).toBe('0 of 2 digits entered');
  await fireEvent.changeText(input, '1');
  expect(input.props.accessibilityValue.text).toBe('1 of 2 digits entered');
  expect(screen.queryByLabelText(/Digit 1/)).toBeNull();
  expect(screen.getByLabelText('Last digit')).toBeOnTheScreen();
  await rerender(tree(true));
  expect(input).toBeDisabled();
  expect(input.props.editable).toBe(false);
  await fireEvent.changeText(input, '12');
  expect(onChange).toHaveBeenCalledTimes(1);
});

it('forwards the screen’s keyboard and accessibility overrides', async () => {
  await render(
    <Root
      maxLength={4}
      textInputProps={{
        disableFullscreenUI: true,
        accessibilityLabel: 'Verification code',
      }}
    />
  );
  expect(
    screen.getByLabelText('Verification code').props.disableFullscreenUI
  ).toBe(true);
});
