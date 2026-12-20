import { selectClassNames } from '../components/select/select.styles';

describe('selectClassNames.trigger', () => {
  it('adds the form field look when asked', () => {
    expect(selectClassNames.trigger({ isField: true })).toBe(
      'select__trigger select__trigger--variant-default'
    );
  });

  it('is the base class alone without the form field look', () => {
    expect(selectClassNames.trigger({ isField: false })).toBe(
      'select__trigger'
    );
    expect(selectClassNames.trigger()).toBe('select__trigger');
  });
});
