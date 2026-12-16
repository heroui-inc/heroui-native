import { inputGroupClassNames as styles } from '../input-group.styles';

it.each(['prefix', 'suffix'] as const)(
  'keeps overrides and disabled styles local to the %s',
  (slot) => {
    const other = slot === 'prefix' ? 'suffix' : 'prefix';
    const tokens = styles[slot]({
      className: 'px-2 px-6 opacity-100 data-[disabled=true]:opacity-30',
    }).split(' ');

    expect(tokens).toEqual(
      expect.arrayContaining([
        `input-group__${slot}`,
        'px-6',
        'opacity-100',
        'data-[disabled=true]:opacity-30',
      ])
    );
    expect(tokens).not.toContain('px-2');
    expect(tokens).not.toContain(`input-group__${other}`);
    expect(styles[other]().split(' ')).not.toContain('px-6');
  }
);
