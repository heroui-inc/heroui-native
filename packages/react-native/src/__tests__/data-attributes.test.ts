import { toDataAttributes } from '../helpers/internal/utils/data-attributes';

describe('toDataAttributes', () => {
  it('turns every flag into a boolean, never undefined', () => {
    expect(
      toDataAttributes({
        selected: true,
        pressed: false,
        disabled: undefined,
        invalid: null,
      })
    ).toEqual({
      'data-selected': true,
      'data-pressed': false,
      'data-disabled': false,
      'data-invalid': false,
    });
  });

  it('writes camelCase keys in kebab-case', () => {
    expect(toDataAttributes({ subMenuOpen: true })).toEqual({
      'data-sub-menu-open': true,
    });
  });

  it('passes strings through', () => {
    expect(toDataAttributes({ side: 'top' })).toEqual({ 'data-side': 'top' });
  });
});
