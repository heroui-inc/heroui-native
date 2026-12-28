import { createRef, useEffect } from 'react';
import {
  BottomSheet,
  Button,
  Dialog,
  Menu,
  Popover,
  Select,
  SubMenu,
  Text,
  useBottomSheetAnimation,
  type BottomSheetRef,
  type MenuGroupProps,
  type PopoverPlacement,
  type SelectOption,
} from './setup/components';
import { latestNativeView } from './setup/native';
import {
  act,
  allOfType,
  box,
  nativeState,
  pressDown,
  render,
  screen,
  themeColor,
  userEvent,
  waitFor,
} from './setup/render';

const tap = (text: string) => userEvent.tap(screen.getByText(text));

type OpenProps = { isOpen?: boolean; isDefaultOpen?: boolean; onOpenChange?: (isOpen: boolean) => void };

describe.each([
  ['Popover', Popover],
  ['Dialog', Dialog],
] as const)('%s', (_name, Overlay) => {
  // The two share this API; the parts' own props differ.
  const Root = Overlay as typeof Popover;

  const Example = ({ closeOnPress, ...props }: OpenProps & { closeOnPress?: boolean }) => (
    <Root {...props}>
      <Root.Trigger render={<Button />}>
        <Text>Open</Text>
      </Root.Trigger>
      <Root.Portal>
        <Root.Overlay closeOnPress={closeOnPress}>
          <Text>Backdrop</Text>
        </Root.Overlay>
        <Root.Content>
          <Root.Title>Title</Root.Title>
          <Root.Description>Description</Root.Description>
          <Root.Close>
            <Text>Close</Text>
          </Root.Close>
        </Root.Content>
      </Root.Portal>
    </Root>
  );

  test('opens from its trigger and closes from its close button', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    expect(screen.queryByText('Title')).toBeNull();

    await tap('Open');
    expect(screen.getByText('Title')).toBeInTheViewTree();
    expect(screen.getByText('Description')).toBeInTheViewTree();

    await tap('Close');
    expect(screen.queryByText('Title')).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  test('closes from its overlay', async () => {
    await render(<Example isDefaultOpen />);

    await tap('Backdrop');

    expect(screen.queryByText('Title')).toBeNull();
  });

  test('stays open with closeOnPress={false}', async () => {
    await render(<Example isDefaultOpen closeOnPress={false} />);

    await expect(tap('Backdrop')).rejects.toThrow();
    expect(screen.getByText('Title')).toBeInTheViewTree();
  });

  test('follows a controlled isOpen', async () => {
    const onOpenChange = vi.fn();
    await render(<Example isOpen onOpenChange={onOpenChange} />);

    await tap('Close');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText('Title')).toBeInTheViewTree();

    await screen.rerender(<Example isOpen={false} onOpenChange={onOpenChange} />);
    expect(screen.queryByText('Title')).toBeNull();
  });
});

describe('Android Back', () => {
  /** What the system asks our overlay; true means it handled the press. */
  const back = async () => {
    let isHandled = false;
    await act(() => {
      isHandled = latestNativeView('OverlayView')!.onBackPress();
    });

    return isHandled;
  };

  test('closes an open popover, then goes to the app', async () => {
    await render(
      <Popover isDefaultOpen>
        <Popover.Trigger>
          <Text>Open</Text>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content>
            <Text>Content</Text>
          </Popover.Content>
        </Popover.Portal>
      </Popover>
    );

    expect(await back()).toBe(true);
    expect(screen.queryByText('Content')).toBeNull();
    expect(await back()).toBe(false);
  });
});

describe('Popover.Arrow', () => {
  const Example = ({ placement }: { placement: PopoverPlacement }) => (
    <Popover isDefaultOpen>
      <Popover.Trigger>
        <Text>Open</Text>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content placement={placement}>
          <Popover.Arrow width={20} fill="red" />
          <Text>Content</Text>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );

  // The arrow sits on the content's edge that faces the trigger.
  test.each([
    ['bottom', { top: -9, width: 20, height: 10 }],
    ['top', { bottom: -9, width: 20, height: 10 }],
  ] as const)('points at the trigger from the %s', async (placement, layout) => {
    await render(<Example placement={placement} />);
    const square = allOfType('View').find((view) => view.props.style?.background === 'red')!;

    expect(square.parent).toHaveLayout(layout);
    expect(square.parent!.parent).toBe(box('Content'));
  });
});

describe('Menu', () => {
  const Example = ({ onPress, ...group }: MenuGroupProps & { onPress?: () => void }) => (
    <Menu isDefaultOpen>
      <Menu.Trigger>
        <Text>Open</Text>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content>
          <Menu.Item onPress={onPress}>Rename</Menu.Item>
          <Menu.Group {...group}>
            {['left', 'right'].map((id) => (
              <Menu.Item key={id} id={id}>
                {({ isSelected }) => <Menu.ItemTitle>{isSelected ? `${id} selected` : id}</Menu.ItemTitle>}
              </Menu.Item>
            ))}
          </Menu.Group>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  );

  test('runs an item and closes', async () => {
    const onPress = vi.fn();
    await render(<Example onPress={onPress} />);

    await tap('Rename');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Rename')).toBeNull();
  });

  test('selects one item of a single group and closes', async () => {
    const onSelectionChange = vi.fn();
    await render(<Example selectionMode="single" onSelectionChange={onSelectionChange} />);

    await tap('right');
    expect(onSelectionChange.mock.calls).toEqual([[new Set(['right'])]]);
    expect(screen.queryByText('Rename')).toBeNull();

    await tap('Open');
    expect(screen.getByText('left')).toBeInTheViewTree();
  });

  test('toggles items of a multiple group and stays open', async () => {
    const onSelectionChange = vi.fn();
    await render(<Example selectionMode="multiple" onSelectionChange={onSelectionChange} />);

    await tap('left');
    await tap('right');
    await tap('left selected');

    expect(onSelectionChange.mock.calls).toEqual([
      [new Set(['left'])],
      [new Set(['left', 'right'])],
      [new Set(['right'])],
    ]);
  });

  test('keeps the last selection with disallowEmptySelection', async () => {
    const onSelectionChange = vi.fn();
    await render(
      <Example
        selectionMode="single"
        defaultSelectedKeys={['left']}
        disallowEmptySelection
        shouldCloseOnSelect={false}
        onSelectionChange={onSelectionChange}
      />
    );

    await tap('left selected');

    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(screen.getByText('left selected')).toBeInTheViewTree();
  });

  test('skips disabled keys', async () => {
    await render(<Example selectionMode="single" disabledKeys={['left']} />);

    await expect(tap('left')).rejects.toThrow();
  });
});

describe('Menu parts', () => {
  const Example = ({ variant, forceMount }: { variant?: 'checkmark' | 'dot'; forceMount?: boolean }) => (
    <Menu isDefaultOpen>
      <Menu.Trigger>
        <Text>Open</Text>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content>
          <Menu.Label>Actions</Menu.Label>
          <Menu.Item isSelected onSelectedChange={() => {}}>
            <Menu.ItemIndicator variant={variant} forceMount={forceMount} />
            <Menu.ItemTitle>Selected</Menu.ItemTitle>
          </Menu.Item>
          <Menu.Item variant="danger">
            <Menu.ItemIndicator variant={variant} forceMount={forceMount} />
            <Menu.ItemTitle>Delete</Menu.ItemTitle>
            <Menu.ItemDescription>Forever</Menu.ItemDescription>
          </Menu.Item>
          <Menu.Close>
            <Text>Close</Text>
          </Menu.Close>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  );

  test('show a label, a description and a danger title', async () => {
    await render(<Example />);

    expect(screen.getByText('Actions')).toHaveProp('color', themeColor('muted'));
    expect(screen.getByText('Forever')).toHaveProp('color', themeColor('muted'));
    expect(screen.getByText('Delete')).toHaveProp('color', themeColor('danger'));
  });

  test('mark only the selected item, with a check or a dot', async () => {
    await render(<Example />);
    expect(allOfType('Image', box('Selected'))).toHaveLength(1);
    expect(allOfType('Image', box('Delete'))).toHaveLength(0);

    await screen.rerender(<Example variant="dot" />);
    expect(allOfType('Image')).toHaveLength(0);
    expect(
      allOfType('View', box('Selected')).filter((view) => view.props.style?.background === themeColor('muted'))
    ).toHaveLength(1);
  });

  test('forceMount={false} leaves no room for a missing mark', async () => {
    await render(<Example />);
    const withRoom = box('Delete').children.length;

    await screen.rerender(<Example forceMount={false} />);

    expect(box('Delete').children).toHaveLength(withRoom - 1);
  });

  test('close the menu with Menu.Close', async () => {
    await render(<Example />);

    await tap('Close');

    expect(screen.queryByText('Actions')).toBeNull();
  });

  test('highlight an item while it is pressed', async () => {
    const opacities: number[] = [];
    await render(<Example />);
    const highlight = box('Selected').children[0] as ReturnType<typeof box>;

    const press = await pressDown(screen.getByText('Selected'));
    opacities.push(nativeState(highlight).opacity);
    await press.cancel();
    opacities.push(nativeState(highlight).opacity);

    expect(opacities).toEqual([1, 0]);
  });

  test('an item in a group needs an id', async () => {
    await expect(
      render(
        <Menu isDefaultOpen>
          <Menu.Trigger>
            <Text>Open</Text>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content>
              <Menu.Group>
                <Menu.Item>Rename</Menu.Item>
              </Menu.Group>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      )
    ).rejects.toThrow('requires an `id`');
  });
});

describe('SubMenu', () => {
  const Example = ({ onPress }: { onPress?: () => void }) => (
    <Menu isDefaultOpen>
      <Menu.Trigger>
        <Text>Open</Text>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content>
          <Menu.Item>Rename</Menu.Item>
          <SubMenu>
            <SubMenu.Trigger>
              <Text>Share</Text>
              <SubMenu.TriggerIndicator />
            </SubMenu.Trigger>
            <SubMenu.Content>
              <Menu.Item onPress={onPress}>Copy link</Menu.Item>
            </SubMenu.Content>
          </SubMenu>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  );

  test('opens in place and blocks the items behind it', async () => {
    await render(<Example />);
    expect(screen.queryByText('Copy link')).toBeNull();

    await tap('Share');

    // The open sub-menu draws its trigger again, in the panel over the menu.
    expect(screen.getAllByText('Share')).toHaveLength(2);
    expect(screen.getByText('Copy link')).toBeInTheViewTree();
    await expect(tap('Rename')).rejects.toThrow();
  });

  test('turns its chevron and closes from its trigger', async () => {
    await render(<Example />);
    const rotations = () => allOfType('Image').map((icon) => nativeState(icon.parent!).rotation);
    expect(rotations()).toEqual([0]);

    await tap('Share');
    expect(rotations()).toEqual([90, 90]);

    await userEvent.tap(screen.getAllByText('Share').at(-1)!);
    expect(screen.queryByText('Copy link')).toBeNull();
    expect(rotations()).toEqual([0]);
    expect(screen.getByText('Rename')).toBeInTheViewTree();
  });

  test('closes with the whole menu when an item is pressed', async () => {
    const onPress = vi.fn();
    await render(<Example onPress={onPress} />);

    await tap('Share');
    await tap('Copy link');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Copy link')).toBeNull();
    expect(screen.queryByText('Rename')).toBeNull();
  });
});

describe('Select', () => {
  const Items = () => (
    <>
      <Select.ListLabel>Fruit</Select.ListLabel>
      <Select.Item value="apple" label="Apple" />
      <Select.Item value="pear" label="Pear" />
      <Select.Item value="plum" label="Plum" isDisabled />
    </>
  );
  const Trigger = () => (
    <Select.Trigger>
      <Select.Value placeholder="Pick a fruit" />
      <Select.TriggerIndicator />
    </Select.Trigger>
  );

  test('shows the picked label and closes', async () => {
    const onValueChange = vi.fn();
    await render(
      <Select onValueChange={onValueChange}>
        <Trigger />
        <Select.Portal>
          <Select.Overlay />
          <Select.Content>
            <Items />
          </Select.Content>
        </Select.Portal>
      </Select>
    );

    await tap('Pick a fruit');
    await expect(tap('Plum')).rejects.toThrow();
    await tap('Pear');

    expect(onValueChange.mock.calls).toEqual([[{ value: 'pear', label: 'Pear' }]]);
    expect(screen.queryByText('Fruit')).toBeNull();
    expect(screen.getByText('Pear')).toBeInTheViewTree();
    expect(screen.queryByText('Pick a fruit')).toBeNull();
  });

  test('toggles options and stays open in multiple mode, as a dialog', async () => {
    const onValueChange = vi.fn<(value: SelectOption[]) => void>();
    await render(
      <Select selectionMode="multiple" presentation="dialog" isDefaultOpen onValueChange={onValueChange}>
        <Trigger />
        <Select.Portal>
          <Select.Overlay />
          <Select.Content presentation="dialog">
            <Items />
          </Select.Content>
        </Select.Portal>
      </Select>
    );
    const option = (label: string) => screen.getAllByText(label).at(-1)!;

    await userEvent.tap(option('Apple'));
    await userEvent.tap(option('Pear'));
    await userEvent.tap(option('Apple'));

    expect(onValueChange.mock.calls.map(([value]) => value.map((item) => item?.value))).toEqual([
      ['apple'],
      ['apple', 'pear'],
      ['pear'],
    ]);
    expect(screen.getByText('Fruit')).toBeInTheViewTree();
  });

  test('takes no presses while disabled', async () => {
    await render(
      <Select isDisabled>
        <Trigger />
      </Select>
    );

    await expect(tap('Pick a fruit')).rejects.toThrow();
  });
});

describe('Select parts', () => {
  const Example = ({ presentation = 'popover' }: { presentation?: 'popover' | 'dialog' }) => (
    <Select isDefaultOpen defaultValue={{ value: 'apple', label: 'Apple' }}>
      <Select.Trigger variant="unstyled">
        <Text>Open</Text>
        <Select.TriggerIndicator iconProps={{ size: 10 }} />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content presentation={presentation as 'popover'}>
          <Select.Close>
            <Text>Close</Text>
          </Select.Close>
          {['Apple', 'Pear'].map((label) => (
            <Select.Item key={label} value={label.toLowerCase()} label={label}>
              <Select.ItemLabel />
              <Select.ItemDescription>{`About ${label}`}</Select.ItemDescription>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Portal>
    </Select>
  );

  test('mark only the selected option', async () => {
    await render(<Example />);

    expect(allOfType('Image', box('Apple'))).toHaveLength(1);
    expect(allOfType('Image', box('Apple'))[0]).toHaveStyle({ tintColor: themeColor('accent-soft-foreground') });
    expect(allOfType('Image', box('Pear'))).toHaveLength(0);
    expect(screen.getByText('About Pear')).toHaveProp('color', themeColor('muted'));
  });

  test('turn the chevron back when Select.Close closes it', async () => {
    await render(<Example />);
    const rotation = () => nativeState(allOfType('Image', box('Open'))[0]!.parent!).rotation;
    const open = rotation();

    await tap('Close');

    expect(screen.queryByText('Apple')).toBeNull();
    expect(rotation()).not.toBe(open);
  });

  test('reject a content presentation other than the root one', async () => {
    await expect(render(<Example presentation="dialog" />)).rejects.toThrow('must match');
  });
});

describe('BottomSheet', () => {
  test('presents from its ref and dismisses from its close button', async () => {
    const ref = createRef<BottomSheetRef>();
    await render(
      <BottomSheet ref={ref} lazy>
        <BottomSheet.Content>
          <BottomSheet.Title>Share</BottomSheet.Title>
          <BottomSheet.Close>
            <Text>Close</Text>
          </BottomSheet.Close>
        </BottomSheet.Content>
      </BottomSheet>
    );
    const { sheet } = screen.root!.props;
    expect(screen.queryByText('Share')).toBeNull();

    // A lazy sheet presents after the render this starts, so waiting for it inside `act` would hang.
    await act(() => void ref.current!.present());
    await waitFor(() => expect(sheet.isPresented).toBe(true));
    expect(screen.getByText('Share')).toBeInTheViewTree();

    await tap('Close');
    expect(sheet.isPresented).toBe(false);
  });

  test('moves a sticky footer out of the content', async () => {
    await render(
      <BottomSheet>
        <BottomSheet.Content>
          <Text>Body</Text>
          <BottomSheet.Footer isSticky>
            <Text>Footer</Text>
          </BottomSheet.Footer>
        </BottomSheet.Content>
      </BottomSheet>
    );

    expect(screen.getAllByText('Footer')).toHaveLength(1);
    expect(screen.getByText('Body').parent).not.toContainElement(screen.getByText('Footer'));
  });

  test('lays out its parts, with room for the grabber Android draws over them', async () => {
    const Example = ({ isSticky }: { isSticky?: boolean }) => (
      <BottomSheet>
        <BottomSheet.Content>
          <BottomSheet.Header isSticky={isSticky}>
            <BottomSheet.Title>Title</BottomSheet.Title>
          </BottomSheet.Header>
          <BottomSheet.Body>
            <BottomSheet.Description>Description</BottomSheet.Description>
          </BottomSheet.Body>
        </BottomSheet.Content>
      </BottomSheet>
    );
    const paddingTop = process.env.TEST_PLATFORM === 'ios' ? 20 : 32;
    await render(<Example />);
    expect(box('Title').parent).toBe(box('Description').parent);
    expect(box('Title').parent).toHaveLayout({ paddingTop });
    expect(screen.getByText('Description')).toHaveProp('color', themeColor('muted'));

    // A sticky header pads the top itself.
    await screen.rerender(<Example isSticky />);
    expect(box('Title')).toHaveLayout({ paddingTop });
    expect(box('Description').parent).toHaveLayout({ paddingTop: 0 });
  });

  test('gives its color, detents and events to the native sheet', async () => {
    const onDidPresent = vi.fn();
    await render(
      <BottomSheet detents={[0.5, 1]} grabber={false} onDidPresent={onDidPresent}>
        <Text>Content</Text>
      </BottomSheet>
    );

    expect(screen.root).toHaveProp('backgroundColor', themeColor('overlay'));
    expect(screen.root).toHaveProp('grabber', false);
    expect(screen.root).toHaveProp('detents', [0.5, 1]);
    expect(screen.root).toHaveProp('onDidPresent', onDidPresent);
  });

  test('useBottomSheetAnimation follows the sheet, only while something listens', async () => {
    const onProgress = vi.fn();
    const onPosition = vi.fn();
    function Follower() {
      const { progress, animatedPosition } = useBottomSheetAnimation();
      useEffect(() => {
        const removers = [progress.addListener(onProgress), animatedPosition.addListener(onPosition)];

        return () => removers.forEach((remove) => remove());
      }, [progress, animatedPosition]);

      return null;
    }
    const Example = ({ isFollowed }: { isFollowed: boolean }) => (
      <BottomSheet>{isFollowed ? <Follower /> : <Text>Content</Text>}</BottomSheet>
    );
    await render(<Example isFollowed />);
    const move = (index: number, position: number) =>
      act(() => screen.root!.props.onPositionChange({ nativeEvent: { index, position, detent: 0.5 } }));

    await move(-0.5, 300);
    await move(1, 100);
    expect(onProgress.mock.calls).toEqual([[0.5], [1]]);
    expect(onPosition.mock.calls).toEqual([[300], [100]]);

    await screen.rerender(<Example isFollowed={false} />);
    expect(screen.root!.props.onPositionChange).toBeUndefined();
  });

  test('its parts throw outside a sheet', async () => {
    await expect(render(<BottomSheet.Content />)).rejects.toThrow('outside BottomSheet');
  });
});
