import { render, screen } from '@testing-library/react-native';
import { Label } from '../menu';

describe('Menu primitive', () => {
  // A label holds a string, which React Native only accepts inside text
  it('renders its label as text with the header role', async () => {
    await render(<Label>Actions</Label>);

    const label = screen.getByText('Actions');
    expect(label.props.accessibilityRole).toBe('header');
    expect(screen.getByRole('header', { name: 'Actions' })).toBe(label);
  });
});
