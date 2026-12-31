import { checkboxGroupClassNames } from '../checkbox-group.styles';

it('keeps group and item utilities independent and resolves conflicting overrides', () => {
  const root = checkboxGroupClassNames.root({
    className: 'gap-2 flex-row gap-4',
  });
  const item = checkboxGroupClassNames.item({
    className:
      'gap-1 data-[selected=true]:bg-accent data-[disabled=true]:opacity-50',
  });

  expect(root.split(' ').sort()).toEqual([
    'checkbox-group__root',
    'flex-row',
    'gap-4',
  ]);
  expect(item.split(' ').sort()).toEqual([
    'checkbox-group__item',
    'data-[disabled=true]:opacity-50',
    'data-[selected=true]:bg-accent',
    'gap-1',
  ]);
});
