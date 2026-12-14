import { selectClassNames } from '../components/select/select.styles';

describe('selectClassNames.trigger', () => {
  it('applies the default variant when no variant is passed', () => {
    expect(selectClassNames.trigger()).toBe(
      'select__trigger select__trigger--variant-default'
    );
  });

  it('omits the default variant styles when unstyled is requested', () => {
    expect(selectClassNames.trigger({ variant: 'unstyled' })).toBe(
      'select__trigger'
    );
  });
});
