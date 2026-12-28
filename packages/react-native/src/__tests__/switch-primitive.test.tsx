import { render, screen } from '@testing-library/react-native';
import { Root as SwitchRoot } from '../primitives/switch/switch';
import type { RootProps } from '../primitives/switch/switch.types';

/** Value text that a screen reader announces for the Switch. */
async function getValueText(props: RootProps) {
  const { unmount } = await render(<SwitchRoot {...props} />);
  const { accessibilityValue } = screen.getByRole('switch').props;
  await unmount();
  return accessibilityValue?.text;
}

describe('Switch primitive aria-valuetext', () => {
  it('derives the value text from the selected state when none is provided', async () => {
    expect(await getValueText({ isSelected: true })).toBe('on');
    expect(await getValueText({ isSelected: false })).toBe('off');
  });

  it('forwards a consumer provided value text unchanged', async () => {
    expect(
      await getValueText({
        'isSelected': false,
        'aria-valuetext': 'Silent mode off',
      })
    ).toBe('Silent mode off');

    expect(
      await getValueText({
        'isSelected': true,
        'aria-valuetext': 'Silent mode on',
      })
    ).toBe('Silent mode on');
  });
});
