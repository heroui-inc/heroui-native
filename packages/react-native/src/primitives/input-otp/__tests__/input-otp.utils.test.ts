import { defaultPasteTransformer, getSlotData } from '../input-otp.utils';

it('only extracts a complete code with digit boundaries', () => {
  const transform = defaultPasteTransformer(4);
  expect(transform('OTP 0123.')).toBe('0123');
  expect(transform('90123')).toBe('');
  expect(transform('012')).toBe('');
});

it('shows exactly one of a character, caret or placeholder at a position', () => {
  expect(getSlotData(1, '0', false, 'ab')).toMatchObject({
    placeholderChar: 'b',
    char: null,
    isActive: false,
  });
  expect(getSlotData(1, '0', true, 'ab')).toMatchObject({
    placeholderChar: null,
    char: null,
    isCaretVisible: true,
  });
  expect(getSlotData(1, '02', true, 'ab')).toMatchObject({
    placeholderChar: null,
    char: '2',
    isCaretVisible: false,
  });
});
