jest.mock('../../../helpers/internal/hooks', () => ({}));

import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderModes } from 'test-utils';
import { DialogContent, Item, ItemIndicator, ItemLabel, Root } from '../select';

const first = { value: 'a', label: 'Apple' };
const second = { value: 'b', label: 'Berry' };
const options = [first, second].map((option) => (
  <Item key={option.value} {...option}>
    <ItemLabel />
    <ItemIndicator testID={option.value} />
  </Item>
));
const row = (name: string) => screen.getByRole('option', { name });

describe.each(renderModes)('Select accessibility (%s)', (_mode, renderIn) => {
  it('exposes one option per label and updates the checked state and indicators', async () => {
    await renderIn(<Root defaultValue={first}>{options}</Root>);
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(row('Apple').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('a').props.role).toBe('presentation');
    expect(screen.queryByTestId('b')).toBeNull();

    await fireEvent.press(row('Berry'));
    expect(row('Berry').props.accessibilityState.checked).toBe(true);
    expect(row('Apple').props.accessibilityState.checked).toBe(false);
    expect(screen.queryByTestId('a')).toBeNull();
    expect(screen.getByTestId('b')).toBeOnTheScreen();
  });

  it('closes the dialog after a single selection and keeps multiple options reachable', async () => {
    await renderIn(
      <>
        <Root isDefaultOpen presentation="dialog">
          <DialogContent testID="single">
            <Item {...first}>
              <ItemLabel />
            </Item>
          </DialogContent>
        </Root>
        <Root isDefaultOpen presentation="dialog" selectionMode="multiple">
          <DialogContent testID="multiple">
            <Item {...second}>
              <ItemLabel />
            </Item>
          </DialogContent>
        </Root>
      </>
    );
    const single = screen.getByTestId('single');
    const multiple = screen.getByTestId('multiple');
    expect(single.props.nativeID).toBeTruthy();
    expect(single.props.nativeID).not.toBe(multiple.props.nativeID);
    expect(single.props['aria-labelledby']).toBe(
      single.props.nativeID + '_label'
    );
    await fireEvent.press(row('Apple'));
    expect(screen.queryByRole('option', { name: 'Apple' })).toBeNull();
    await fireEvent.press(row('Berry'));
    expect(row('Berry').props.accessibilityState.checked).toBe(true);
  });
});

it('announces disabled items and prevents updates when disabled at either level', async () => {
  const change = jest.fn();
  const itemPress = jest.fn();
  const tree = (isDisabled: boolean) => (
    <Root isDisabled={isDisabled} onValueChange={change}>
      <Item {...first} disabled onPress={itemPress}>
        <ItemLabel />
      </Item>
      <Item {...second} onPress={itemPress}>
        <ItemLabel />
      </Item>
    </Root>
  );
  const { rerender } = await render(tree(false));
  expect(row('Apple')).toBeDisabled();
  expect(row('Berry')).not.toBeDisabled();
  await fireEvent.press(row('Apple'));
  await rerender(tree(true));
  expect(row('Berry')).toBeDisabled();
  await fireEvent.press(row('Berry'));
  expect(itemPress).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
});

it('mounts indicators only for accepted controlled selections', async () => {
  const tree = (value: (typeof first)[]) => (
    <Root selectionMode="multiple" value={value}>
      {options}
    </Root>
  );
  const { rerender } = await render(tree([first]));

  await fireEvent.press(row('Berry'));
  expect(row('Berry').props.accessibilityState.checked).toBe(false);
  expect(screen.queryByTestId('b', { includeHiddenElements: true })).toBeNull();

  await rerender(tree([first, second]));
  expect(row('Apple').props.accessibilityState.checked).toBe(true);
  expect(row('Berry').props.accessibilityState.checked).toBe(true);
  expect(screen.getByTestId('b')).toBeOnTheScreen();

  await rerender(tree([first]));
  expect(screen.queryByTestId('b', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId('a')).toBeOnTheScreen();
});

it('respects closeOnPress overrides and a parent rejecting the close request', async () => {
  const change = jest.fn();
  await render(
    <Root
      selectionMode="multiple"
      isOpen
      onOpenChange={change}
      presentation="dialog"
    >
      <DialogContent>
        <Item {...first} closeOnPress>
          <ItemLabel />
        </Item>
      </DialogContent>
    </Root>
  );
  await fireEvent.press(row('Apple'));
  expect(change.mock.calls).toEqual([[false]]);
  expect(row('Apple').props.accessibilityState.checked).toBe(true);
});
