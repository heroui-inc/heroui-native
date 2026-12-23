import { popoverClassNames } from '../components/popover/popover.styles';

describe('popoverClassNames, the arrow', () => {
  it('is filled with the content color by default', () => {
    expect(popoverClassNames.arrowFill()).toBe('accent-overlay');
  });

  // The content has no border by default, so its arrow has no outline
  it('has no stroke class by default', () => {
    expect(popoverClassNames.arrowStroke()).toBe('');
  });

  it('takes the stroke class it is given', () => {
    expect(popoverClassNames.arrowStroke({ className: 'accent-border' })).toBe(
      'accent-border'
    );
  });
});
