import { processColor } from 'nitro-ui-renderer';
import { useState } from 'react';
import {
  Accordion,
  Checkbox,
  ControlField,
  Label,
  Radio,
  RadioGroup,
  Switch,
  Tabs,
  TagGroup,
  Text,
  type AccordionProps,
  type TagGroupProps,
} from './setup/components';
import { allOfType, box, nativeState, pressDown, render, screen, themeColor, userEvent } from './setup/render';

const tap = (text: string) => userEvent.tap(screen.getByText(text));

describe.each([
  ['Switch', Switch],
  ['Checkbox', Checkbox],
] as const)('%s', (_name, Control) => {
  function Example({ onChange }: { onChange: (isSelected: boolean) => void }) {
    const [isSelected, setSelected] = useState(false);

    return (
      <Control
        isSelected={isSelected}
        onSelectedChange={(next) => {
          setSelected(next);
          onChange(next);
        }}
      >
        {(state: { isSelected: boolean }) => <Text>{state.isSelected ? 'on' : 'off'}</Text>}
      </Control>
    );
  }

  test('toggles on each tap', async () => {
    const onChange = vi.fn();
    await render(<Example onChange={onChange} />);

    await tap('off');
    await tap('on');

    expect(onChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByText('off')).toBeInTheViewTree();
  });

  test('takes no taps while disabled', async () => {
    const onChange = vi.fn();
    await render(
      <Control isDisabled isSelected={false} onSelectedChange={onChange}>
        <Text>control</Text>
      </Control>
    );

    await expect(tap('control')).rejects.toThrow();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Switch parts', () => {
  const Example = (props: { isSelected?: boolean }) => (
    <Switch {...props}>
      <Switch.StartContent>
        <Text>Start</Text>
      </Switch.StartContent>
      <Switch.Thumb>{({ isSelected }) => <Text>{isSelected ? 'I' : 'O'}</Text>}</Switch.Thumb>
      <Switch.EndContent>
        <Text>End</Text>
      </Switch.EndContent>
    </Switch>
  );
  const track = () => box('Start').parent!;
  const color = (name: string) => processColor(themeColor(name) as string);

  test('move the thumb across and color the track', async () => {
    await render(<Example isSelected={false} />);
    await vi.waitFor(() => expect(nativeState(box('O')).translateX).toBe(0));
    expect(nativeState(track()).background).toBe(color('default'));

    await screen.rerender(<Example isSelected />);
    const { width } = track().props.layout;
    // 2 points stay free at each end.
    expect(nativeState(box('I')).translateX).toBe(width - box('I').props.layout.width - 4);
    expect(nativeState(box('I')).background).toBe(color('accent-foreground'));
    expect(nativeState(track()).background).toBe(color('accent'));
    expect(screen.getByText('End')).toBeInTheViewTree();
  });

  test('the default thumb needs no children', async () => {
    await render(<Switch />);

    expect(allOfType('View')).toHaveLength(2);
  });
});

describe('Checkbox.Indicator', () => {
  test('shows its check only while selected', async () => {
    await render(<Checkbox isSelected={false} />);
    const indicator = () => allOfType('View')[1]!;
    expect(nativeState(indicator()).opacity).toBe(0);
    expect(allOfType('Image')[0]).toHaveStyle({ tintColor: themeColor('accent-foreground') });

    await screen.rerender(<Checkbox isSelected />);
    expect(nativeState(indicator())).toMatchObject({ opacity: 1, scale: 1 });
  });

  test('takes an icon size and color, or its own content', async () => {
    await render(
      <Checkbox isSelected>
        <Checkbox.Indicator iconProps={{ size: 30, color: 'red' }} />
      </Checkbox>
    );
    expect(allOfType('Image')[0]).toHaveLayout({ width: 30 });
    expect(allOfType('Image')[0]).toHaveStyle({ tintColor: 'red' });

    await screen.rerender(
      <Checkbox isSelected isInvalid>
        <Checkbox.Indicator>{({ isInvalid }) => <Text>{isInvalid ? 'invalid' : 'valid'}</Text>}</Checkbox.Indicator>
      </Checkbox>
    );
    expect(screen.getByText('invalid')).toBeInTheViewTree();
  });
});

describe('Radio parts', () => {
  test('show the thumb only while selected', async () => {
    await render(<Radio isSelected={false} />);
    const thumb = () => allOfType('View').at(-1)!;
    expect(thumb().props.style.opacity).toBe(0);
    expect(nativeState(thumb()).scale).toBe(1.5);

    await screen.rerender(<Radio isSelected />);
    expect(thumb().props.style.opacity).toBe(1);
    expect(nativeState(thumb()).scale).toBe(1);
  });

  test('draw a background behind a custom thumb', async () => {
    await render(
      <Radio isSelected>
        <Radio.Indicator
          background={
            <Radio.IndicatorBackground>
              <Text>Background</Text>
            </Radio.IndicatorBackground>
          }
        >
          <Radio.IndicatorThumb className="bg-danger" />
        </Radio.Indicator>
      </Radio>
    );
    const [background, thumb] = box('Background').parent!.children as [unknown, ReturnType<typeof box>];

    expect(background).toBe(box('Background'));
    expect(thumb).toHaveStyle({ background: themeColor('danger') });
  });

  test('throw outside a Radio', async () => {
    await expect(render(<Radio.Indicator />)).rejects.toThrow('outside the Radio');
  });
});

test.each([
  ['Switch', Switch],
  ['Checkbox', Checkbox],
] as const)('%s shrinks while its ControlField is pressed', async (_name, Control) => {
  await render(
    <ControlField isSelected={false} onSelectedChange={() => {}}>
      <Label>Notifications</Label>
      <ControlField.Indicator>
        <Control>
          <Text>control</Text>
        </Control>
      </ControlField.Indicator>
    </ControlField>
  );

  const press = await pressDown(screen.getByText('Notifications'));
  expect(nativeState(box('control')).scale).toBeLessThan(1);

  await press.lift();
  expect(nativeState(box('control')).scale).toBe(1);
});

describe('ControlField', () => {
  test.each(['switch', 'checkbox'] as const)('renders a %s without children', async (variant) => {
    const onChange = vi.fn();
    await render(
      <ControlField isSelected onSelectedChange={onChange}>
        <Label>Notifications</Label>
        <ControlField.Indicator variant={variant} />
      </ControlField>
    );

    expect(allOfType('Image')).toHaveLength(variant === 'checkbox' ? 1 : 0);
    await tap('Notifications');
    expect(onChange).toHaveBeenCalledWith(false);
  });

  test('toggles once from its label and once from its control', async () => {
    const onChange = vi.fn();
    await render(
      <ControlField isSelected={false} onSelectedChange={onChange}>
        <Label>Notifications</Label>
        <ControlField.Indicator>
          <Switch>
            <Text>switch</Text>
          </Switch>
        </ControlField.Indicator>
      </ControlField>
    );

    await tap('Notifications');
    expect(onChange.mock.calls).toEqual([[true]]);

    await tap('switch');
    expect(onChange.mock.calls).toEqual([[true], [true]]);
  });

  test('disables its control', async () => {
    await render(
      <ControlField isDisabled isSelected={false} onSelectedChange={() => {}}>
        <ControlField.Indicator>
          <Checkbox>{({ isDisabled }) => <Text>{isDisabled ? 'disabled' : 'enabled'}</Text>}</Checkbox>
        </ControlField.Indicator>
      </ControlField>
    );

    expect(screen.getByText('disabled')).toBeInTheViewTree();
  });
});

describe('RadioGroup', () => {
  test('selects one item at a time and skips disabled ones', async () => {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState<string | undefined>('a');

      return (
        <RadioGroup
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        >
          {['a', 'b', 'c'].map((item) => (
            <RadioGroup.Item key={item} value={item} isDisabled={item === 'c'}>
              {({ isSelected }) => <Text>{isSelected ? `${item} selected` : item}</Text>}
            </RadioGroup.Item>
          ))}
        </RadioGroup>
      );
    }
    await render(<Example />);

    await tap('b');

    expect(onChange.mock.calls).toEqual([['b']]);
    expect(screen.getByText('b selected')).toBeInTheViewTree();
    expect(screen.getByText('a')).toBeInTheViewTree();
    await expect(tap('c')).rejects.toThrow();
  });

  test('Radio reports a selection on its own', async () => {
    const onSelectedChange = vi.fn();
    await render(
      <Radio isSelected={false} onSelectedChange={onSelectedChange}>
        <Text>radio</Text>
      </Radio>
    );

    await tap('radio');

    expect(onSelectedChange).toHaveBeenCalledWith(true);
  });
});

describe('Accordion', () => {
  const Example = (props: AccordionProps & { disabledItem?: string }) => {
    const { disabledItem, ...rest } = props;

    return (
      <Accordion {...(rest as AccordionProps)}>
        {['one', 'two'].map((item) => (
          <Accordion.Item key={item} value={item} isDisabled={item === disabledItem ? true : undefined}>
            <Accordion.Trigger>
              <Text>{item}</Text>
              <Accordion.Indicator />
            </Accordion.Trigger>
            <Accordion.Content>
              <Text>{`${item} content`}</Text>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion>
    );
  };
  const shown = () => ['one', 'two'].filter((item) => screen.queryByText(`${item} content`) !== null);

  test('expands one item at a time and collapses it', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    expect(shown()).toEqual([]);

    await tap('one');
    expect(shown()).toEqual(['one']);

    await tap('two');
    expect(shown()).toEqual(['two']);

    await tap('two');
    expect(shown()).toEqual([]);
    expect(onValueChange.mock.calls).toEqual([['one'], ['two'], [undefined]]);
  });

  test('keeps several items expanded in multiple mode', async () => {
    const onValueChange = vi.fn();
    await render(<Example selectionMode="multiple" defaultValue={['one']} onValueChange={onValueChange} />);

    await tap('two');
    expect(shown()).toEqual(['one', 'two']);

    await tap('one');
    expect(shown()).toEqual(['two']);
    expect(onValueChange.mock.calls).toEqual([[['one', 'two']], [['two']]]);
  });

  test('keeps the last item expanded when not collapsible', async () => {
    await render(<Example isCollapsible={false} defaultValue="one" />);

    await tap('one');

    expect(shown()).toEqual(['one']);
  });

  test('follows a controlled value', async () => {
    const onValueChange = vi.fn();
    await render(<Example value="one" onValueChange={onValueChange} />);

    await tap('two');
    expect(onValueChange).toHaveBeenCalledWith('two');
    expect(shown()).toEqual(['one']);

    await screen.rerender(<Example value="two" onValueChange={onValueChange} />);
    expect(shown()).toEqual(['two']);
  });

  test('disables one item or all of them', async () => {
    await render(<Example disabledItem="one" />);
    await expect(tap('one')).rejects.toThrow();
    await tap('two');
    expect(shown()).toEqual(['two']);

    await screen.rerender(<Example isDisabled />);
    await expect(tap('two')).rejects.toThrow();
  });
});

describe('Accordion.Indicator', () => {
  test('turns its chevron while its item is expanded', async () => {
    await render(
      <Accordion>
        <Accordion.Item value="one">
          <Accordion.Trigger>
            <Text>One</Text>
            <Accordion.Indicator />
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion>
    );
    const rotation = () => {
      const views = allOfType('View').map((view) => nativeState(view).rotation);

      return views.find((degrees) => degrees !== undefined);
    };
    const collapsed = rotation();

    await tap('One');

    expect(rotation()).not.toBe(collapsed);
  });
});

describe('Tabs', () => {
  test('shows the content of the selected tab', async () => {
    const onValueChange = vi.fn();
    function Example() {
      const [value, setValue] = useState('general');

      return (
        <Tabs
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onValueChange(next);
          }}
        >
          <Tabs.List>
            <Tabs.ScrollView>
              <Tabs.Indicator />
              <Tabs.Trigger value="general">
                <Tabs.Label>General</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Separator betweenValues={['general', 'billing']} />
              <Tabs.Trigger value="billing">
                <Tabs.Label>Billing</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="team" isDisabled>
                {({ isSelected, isDisabled }) => <Text>{`Team ${isSelected} ${isDisabled}`}</Text>}
              </Tabs.Trigger>
            </Tabs.ScrollView>
          </Tabs.List>
          <Tabs.Content value="general">
            <Text>General content</Text>
          </Tabs.Content>
          <Tabs.Content value="billing">
            <Text>Billing content</Text>
          </Tabs.Content>
        </Tabs>
      );
    }
    await render(<Example />);
    expect(screen.getByText('General content')).toBeInTheViewTree();
    expect(screen.queryByText('Billing content')).toBeNull();

    await tap('Billing');

    expect(onValueChange.mock.calls).toEqual([['billing']]);
    expect(screen.getByText('Billing content')).toBeInTheViewTree();
    expect(screen.queryByText('General content')).toBeNull();
    await expect(tap('Team false true')).rejects.toThrow();
  });
});

describe('TagGroup', () => {
  const Example = (props: TagGroupProps) => (
    <TagGroup {...props}>
      <TagGroup.List>
        {['news', 'travel', 'food'].map((tag) => (
          <TagGroup.Item key={tag} id={tag}>
            {({ isSelected }) => (
              <>
                <TagGroup.ItemLabel>{isSelected ? `${tag} selected` : tag}</TagGroup.ItemLabel>
                <TagGroup.ItemRemoveButton>
                  <Text>{`remove ${tag}`}</Text>
                </TagGroup.ItemRemoveButton>
              </>
            )}
          </TagGroup.Item>
        ))}
      </TagGroup.List>
    </TagGroup>
  );

  test('replaces and clears a single selection', async () => {
    const onSelectionChange = vi.fn();
    await render(<Example selectionMode="single" onSelectionChange={onSelectionChange} />);

    await tap('news');
    await tap('travel');
    await tap('travel selected');

    expect(onSelectionChange.mock.calls).toEqual([[new Set(['news'])], [new Set(['travel'])], [new Set()]]);
  });

  test('adds to and removes from a multiple selection', async () => {
    const onSelectionChange = vi.fn();
    await render(
      <Example selectionMode="multiple" defaultSelectedKeys={['news']} onSelectionChange={onSelectionChange} />
    );

    await tap('food');
    await tap('news selected');

    expect(onSelectionChange.mock.calls).toEqual([[new Set(['news', 'food'])], [new Set(['food'])]]);
  });

  test('removes a tag without selecting it', async () => {
    const onRemove = vi.fn();
    const onSelectionChange = vi.fn();
    await render(<Example selectionMode="multiple" onRemove={onRemove} onSelectionChange={onSelectionChange} />);

    await tap('remove travel');

    expect(onRemove.mock.calls).toEqual([[new Set(['travel'])]]);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  test('skips disabled keys', async () => {
    await render(<Example selectionMode="single" disabledKeys={['news']} />);

    await expect(tap('news')).rejects.toThrow();
  });

  test.each([
    ['sm', 12],
    ['md', 14],
    ['lg', 16],
  ] as const)('size %s has %i point labels', async (size, fontSize) => {
    await render(<Example size={size} />);

    expect(screen.getByText('news')).toHaveProp('fontSize', fontSize);
  });

  test('draws a background behind a tag and an icon in its remove button', async () => {
    await render(
      <TagGroup onRemove={() => {}}>
        <TagGroup.List>
          <TagGroup.Item
            id="news"
            background={
              <TagGroup.ItemBackground>
                <Text>Background</Text>
              </TagGroup.ItemBackground>
            }
          >
            <TagGroup.ItemLabel>News</TagGroup.ItemLabel>
            <TagGroup.ItemRemoveButton iconProps={{ size: 20 }} />
          </TagGroup.Item>
        </TagGroup.List>
      </TagGroup>
    );

    expect(box('News').children[0]).toBe(box('Background'));
    expect(allOfType('Image')[0]).toHaveLayout({ width: 20, height: 20 });
  });

  test('renders the empty state', async () => {
    await render(
      <TagGroup>
        <TagGroup.List renderEmptyState={() => <Text>No tags</Text>} />
      </TagGroup>
    );

    expect(screen.getByText('No tags')).toBeInTheViewTree();
  });
});
