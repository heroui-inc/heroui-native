import { descriptionClassNames } from '../description.styles';

it('adds field padding only when requested and keeps caller overrides', () => {
  const token = 'description__root--is-inside-field';
  expect(descriptionClassNames.root().split(' ')).not.toContain(token);
  const tokens = descriptionClassNames
    .root({ isInsideField: true, className: 'px-1 px-3' })
    .split(' ');
  expect(tokens).toEqual(expect.arrayContaining([token, 'px-3']));
  expect(tokens).not.toContain('px-1');
});
