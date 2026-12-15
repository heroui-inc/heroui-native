jest.mock('../../../helpers/internal/hooks', () =>
  jest.requireActual('../../../helpers/internal/hooks/use-controllable-state')
);

import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderModes } from 'test-utils';
import { Group, Item, ItemIndicator, ItemTitle, Label, Root } from '../menu';

const row = (name: string) => screen.getByRole('menuitem', { name });
const rows = ['News', 'Travel'].map((value) => (
  <Item key={value} value={value}>
    <ItemTitle>{value}</ItemTitle>
    <ItemIndicator testID={value} />
  </Item>
));

describe.each(renderModes)('Menu accessibility (%s)', (_mode, renderIn) => {
  it('moves the checked state and indicator between named items', async () => {
    await renderIn(
      <Root>
        <Group testID="group" selectionMode="single" defaultValue="News">
          {rows}
        </Group>
      </Root>
    );
    expect(screen.getByTestId('group').props.role).toBe('group');
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    expect(row('News').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('News').props.role).toBe('presentation');
    expect(screen.queryByTestId('Travel')).toBeNull();

    await fireEvent.press(row('Travel'));
    expect(row('Travel').props.accessibilityState.checked).toBe(true);
    expect(row('News').props.accessibilityState.checked).toBe(false);
    expect(screen.queryByTestId('News')).toBeNull();
    expect(screen.getByTestId('Travel')).toBeOnTheScreen();
  });
});

it('exposes accepted external selections, including multiple checked items', async () => {
  const tree = (value: string[]) => (
    <Root>
      <Group selectionMode="multiple" value={value}>
        {rows}
      </Group>
    </Root>
  );
  const { rerender } = await render(tree(['News']));
  await fireEvent.press(row('Travel'));
  expect(row('Travel').props.accessibilityState.checked).toBe(false);
  await rerender(tree(['News', 'Travel']));
  expect(row('News').props.accessibilityState.checked).toBe(true);
  expect(row('Travel').props.accessibilityState.checked).toBe(true);
});

it('distinguishes actions from standalone toggles and hides forced indicators', async () => {
  await render(
    <Root>
      <Group>{rows}</Group>
      <Item>
        <ItemTitle>Action</ItemTitle>
      </Item>
      <Item onSelectedChange={jest.fn()}>
        <ItemTitle>Toggle</ItemTitle>
        <ItemIndicator forceMount testID="forced" />
      </Item>
    </Root>
  );
  expect(row('News').props.accessibilityState.checked).toBeUndefined();
  expect(row('Action').props.accessibilityState.checked).toBeUndefined();
  expect(row('Toggle').props.accessibilityState.checked).toBe(false);
  expect(screen.queryByTestId('forced')).toBeNull();
  expect(
    screen.getByTestId('forced', { includeHiddenElements: true })
  ).toBeOnTheScreen();
});

it.each(['item', 'group', 'value'])(
  'announces disabled by %s and ignores presses',
  async (source) => {
    const press = jest.fn();
    await render(
      <Root>
        <Group
          selectionMode="single"
          isDisabled={source === 'group'}
          disabledValues={source === 'value' ? ['x'] : []}
        >
          <Item value="x" onPress={press} isDisabled={source === 'item'}>
            <ItemTitle>Action</ItemTitle>
          </Item>
        </Group>
      </Root>
    );
    expect(row('Action')).toBeDisabled();
    await fireEvent.press(row('Action'));
    expect(press).not.toHaveBeenCalled();
  }
);

it('renders the section heading as accessible text outside the items', async () => {
  await render(
    <Root>
      <Group selectionMode="multiple">
        <Label>Channels</Label>
        {rows}
      </Group>
    </Root>
  );

  expect(screen.getByRole('header', { name: 'Channels' })).toBeOnTheScreen();
  expect(screen.getAllByRole('menuitem')).toHaveLength(2);
});
