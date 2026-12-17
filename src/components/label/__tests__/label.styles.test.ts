import { labelClassNames } from '../label.styles';

it.each([
  [false, false],
  [true, false],
  [false, true],
  [true, true],
])(
  'keeps field padding (%s) independent of control layout (%s)',
  (isInsideField, isInsideControlField) => {
    const tokens = labelClassNames
      .root({ isInsideField, isInsideControlField, className: 'px-3' })
      .split(' ');
    expect(tokens.includes('label__root--is-inside-field')).toBe(isInsideField);
    expect(tokens.includes('label__root--is-inside-control-field')).toBe(
      isInsideControlField
    );
    expect(tokens).toContain('px-3');
  }
);
