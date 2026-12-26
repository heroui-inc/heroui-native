import { fieldErrorClassNames } from '../field-error.styles';

it('applies field padding to the container without changing the text slot', () => {
  const token = 'field-error__container--is-inside-field';
  const base = fieldErrorClassNames.root();
  const padded = fieldErrorClassNames.root({ isInsideField: true });

  expect(base.container().split(' ')).not.toContain(token);
  expect(padded.container({ className: 'px-3' }).split(' ')).toEqual(
    expect.arrayContaining([token, 'px-3'])
  );
  expect(padded.text()).toBe(base.text());
});
