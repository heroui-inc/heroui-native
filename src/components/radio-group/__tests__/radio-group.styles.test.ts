import { radioGroupClassNames } from '../radio-group.styles';

it('keeps group and item utilities independent and resolves conflicting overrides', () => {
  const root = radioGroupClassNames.root({ className: 'gap-2 flex-row gap-4' });
  const item = radioGroupClassNames.item({
    className:
      'gap-1 data-[selected=true]:bg-accent data-[disabled=true]:opacity-50',
  });

  expect(root.split(' ').sort()).toEqual([
    'flex-row',
    'gap-4',
    'radio-group__root',
  ]);
  expect(item.split(' ').sort()).toEqual([
    'data-[disabled=true]:opacity-50',
    'data-[selected=true]:bg-accent',
    'gap-1',
    'radio-group__item',
  ]);
});
