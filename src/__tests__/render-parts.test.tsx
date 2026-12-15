/**
 * Every part that takes `render`, rendered with it: the element given to
 * `render` must receive the part's props. A part that stops passing them
 * (a new wrapper, props consumed on the way) fails here.
 */
import { countSubscribers } from '@heroui-native/store-core/testing';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  useEffect,
  useImperativeHandle,
  type ReactElement,
  type Ref,
} from 'react';
import { Pressable, View } from 'react-native';
import {
  Accordion,
  Alert,
  Avatar,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  Chip,
  CloseButton,
  Dialog,
  HeroUINativeProvider,
  InputOTP,
  Label,
  LinkButton,
  ListGroup,
  Menu,
  Popover,
  PressableFeedback,
  Radio,
  RadioGroup,
  SearchField,
  Select,
  Slider,
  SubMenu,
  Surface,
  Switch,
  Tabs,
  TagGroup,
  Toast,
  useMenuItem,
  useSelectItem,
  useTagGroupItem,
  useToast,
  type ToastComponentProps,
} from '../index';
import { useStore as useMenuGroupStore } from '../primitives/menu/menu.hooks';
import { useStore as useSelectStore } from '../primitives/select/select.hooks';

/**
 * A stand-in for a native module, good enough to render through: hooks
 * return an inert value, components render their children, presets and
 * builders return themselves, everything else is a no-op.
 */
function mockLooseModule(overrides: Record<string, unknown> = {}) {
  const React = require('react');
  const RN = require('react-native');
  const noop = () => {};
  // What React reads off a component type: a builder must not answer these
  const reactStatics = [
    'then',
    '$$typeof',
    'contextTypes',
    'contextType',
    'childContextTypes',
    'getDerivedStateFromProps',
    'getDerivedStateFromError',
    'defaultProps',
    'displayName',
    'propTypes',
    'render',
  ];
  const shared = (value: unknown) => ({
    value,
    get: () => value,
    set: noop,
    modify: noop,
    addListener: noop,
    removeListener: noop,
  });
  // A preset, a gesture, an easing: every call returns the builder, and it
  // renders its children when used as a component
  const builder: any = new Proxy(function () {}, {
    get: (_target, key) =>
      typeof key !== 'string' || reactStatics.includes(key)
        ? undefined
        : () => builder,
    apply: (_target, _self, args) => {
      const props = args[0];
      const isProps =
        props !== null && typeof props === 'object' && !Array.isArray(props);
      // Called as a component: render the children
      return isProps
        ? React.createElement(React.Fragment, null, props.children)
        : builder;
    },
    construct: () => builder,
  });
  const PassThrough = React.forwardRef(
    (props: { children?: unknown }, ref: unknown) =>
      React.createElement(RN.View, { ...props, ref })
  );
  const api: Record<string, unknown> = { __esModule: true, ...overrides };
  const module: any = new Proxy(api, {
    get(target, key) {
      if (key in target) return target[key as string];
      if (key === 'default') return module;
      if (typeof key !== 'string') return undefined;
      if (/^use[A-Z]/.test(key)) return () => shared(0);
      if (
        /(View|Provider|Detector|Sheet|Svg|Path|Circle|Rect|G|Defs|Stop|Gradient|Mask)$/.test(
          key
        )
      ) {
        return PassThrough;
      }
      if (/^[A-Z]/.test(key)) return builder;
      return noop;
    },
  });
  return module;
}

jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  return mockLooseModule({
    createAnimatedComponent: (Component: unknown) => Component,
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useAnimatedRef: () => ({ current: null }),
    useAnimatedReaction: () => {},
    useReducedMotion: () => false,
    withTiming: (value: unknown) => value,
    withSpring: (value: unknown) => value,
    withDelay: (_delay: number, value: unknown) => value,
    withRepeat: (value: unknown) => value,
    interpolate: (value: unknown) => value,
    interpolateColor: () => 'transparent',
    runOnJS: (fn: unknown) => fn,
    runOnUI: (fn: unknown) => fn,
    css: { keyframes: (frames: unknown) => frames },
    cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
    linear: (...points: number[]) => `linear(${points.length})`,
  });
});

jest.mock('react-native-worklets', () =>
  mockLooseModule({
    scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) =>
      fn(...args),
    scheduleOnUI: () => {},
  })
);
jest.mock('react-native-gesture-handler', () => mockLooseModule());
jest.mock('react-native-svg', () =>
  mockLooseModule({ default: require('react-native').View })
);
jest.mock('@lodev09/react-native-true-sheet', () => mockLooseModule());
jest.mock('@lodev09/react-native-true-sheet/reanimated', () =>
  mockLooseModule()
);
jest.mock('react-native-safe-area-context', () =>
  mockLooseModule({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  })
);

/** The element given to `render`: a view that keeps the props it got */
function Target(props: Record<string, unknown>) {
  return <View {...props} testID="target" />;
}

/**
 * A trigger that can be measured: a popover renders its portal only once it
 * knows where its trigger is, and views have no layout under Jest.
 */
function MeasuredTrigger({
  ref,
  ...props
}: Record<string, unknown> & { ref?: Ref<unknown> }) {
  useImperativeHandle(ref, () => ({
    measure: (callback: (...frame: number[]) => void) =>
      callback(0, 0, 100, 40, 10, 10),
  }));
  return <View {...props} />;
}

const measuredTrigger = { render: <MeasuredTrigger /> };

/** Shows one toast that stays, rendered by `children` */
function ShowToast({
  children,
}: {
  children: (props: ToastComponentProps) => ReactElement;
}) {
  const { toast } = useToast();
  useEffect(() => {
    toast.show({ component: children, duration: 'persistent' });
    // Shown once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** What marks the part under test: it has to arrive on the target */
const part = { 'data-probe': 'part', 'render': <Target /> };

const CONFIG = { devInfo: { stylingPrinciples: false } };

/** Each part with `render`, inside what it needs around it */
const PARTS: Array<[name: string, ui: ReactElement]> = [
  // Surfaces and pressables
  ['Surface', <Surface {...part} />],
  ['Card', <Card {...part} />],
  ['PressableFeedback', <PressableFeedback {...part} />],
  ['Button', <Button {...part}>Label</Button>],
  ['CloseButton', <CloseButton {...part} />],
  ['LinkButton', <LinkButton {...part}>Label</LinkButton>],
  ['Chip', <Chip {...part}>Label</Chip>],
  ['Label', <Label {...part}>Label</Label>],
  [
    'ListGroup.Item',
    <ListGroup>
      <ListGroup.Item {...part} />
    </ListGroup>,
  ],

  // Alert and Avatar
  ['Alert', <Alert {...part} />],
  [
    'Alert.Content',
    <Alert>
      <Alert.Content {...part} />
    </Alert>,
  ],
  ['Avatar', <Avatar alt="avatar" {...part} />],
  [
    'Avatar.Image',
    <Avatar alt="avatar">
      <Avatar.Image source={{ uri: 'https://example.com/a.png' }} {...part} />
    </Avatar>,
  ],
  [
    'Avatar.Fallback',
    <Avatar alt="avatar">
      <Avatar.Fallback {...part}>A</Avatar.Fallback>
    </Avatar>,
  ],

  // Controls
  ['Checkbox', <Checkbox {...part} />],
  ['Switch', <Switch {...part} />],
  ['RadioGroup', <RadioGroup value="a" onValueChange={() => {}} {...part} />],
  [
    'RadioGroup.Item',
    <RadioGroup value="a" onValueChange={() => {}}>
      <RadioGroup.Item value="a" {...part} />
    </RadioGroup>,
  ],
  [
    'Radio',
    <RadioGroup value="a" onValueChange={() => {}}>
      <RadioGroup.Item value="a">
        <Radio {...part} />
      </RadioGroup.Item>
    </RadioGroup>,
  ],
  ['Slider', <Slider defaultValue={30} {...part} />],
  [
    'InputOTP.Group',
    <InputOTP maxLength={2}>
      <InputOTP.Group {...part} />
    </InputOTP>,
  ],
  [
    'InputOTP.Slot',
    <InputOTP maxLength={2}>
      <InputOTP.Group>
        <InputOTP.Slot index={0} {...part} />
      </InputOTP.Group>
    </InputOTP>,
  ],
  [
    'SearchField.ClearButton',
    <SearchField value="query" onChange={() => {}}>
      <SearchField.Group>
        <SearchField.ClearButton {...part} />
      </SearchField.Group>
    </SearchField>,
  ],

  // Collections
  ['Accordion', <Accordion {...part} />],
  [
    'Accordion.Item',
    <Accordion>
      <Accordion.Item value="a" {...part} />
    </Accordion>,
  ],
  [
    'Accordion.Trigger',
    <Accordion>
      <Accordion.Item value="a">
        <Accordion.Trigger {...part} />
      </Accordion.Item>
    </Accordion>,
  ],
  [
    'Accordion.Content',
    <Accordion defaultValue="a">
      <Accordion.Item value="a">
        <Accordion.Content {...part} />
      </Accordion.Item>
    </Accordion>,
  ],
  ['Tabs', <Tabs value="a" onValueChange={() => {}} {...part} />],
  [
    'Tabs.List',
    <Tabs value="a" onValueChange={() => {}}>
      <Tabs.List {...part} />
    </Tabs>,
  ],
  [
    'Tabs.Trigger',
    <Tabs value="a" onValueChange={() => {}}>
      <Tabs.List>
        <Tabs.Trigger value="a" {...part} />
      </Tabs.List>
    </Tabs>,
  ],
  [
    'Tabs.Content',
    <Tabs value="a" onValueChange={() => {}}>
      <Tabs.Content value="a" {...part} />
    </Tabs>,
  ],
  ['TagGroup', <TagGroup aria-label="tags" {...part} />],
  [
    'TagGroup.Item',
    <TagGroup aria-label="tags">
      <TagGroup.List>
        <TagGroup.Item value="a" {...part} />
      </TagGroup.List>
    </TagGroup>,
  ],
  [
    'TagGroup.ItemRemoveButton',
    <TagGroup aria-label="tags" onRemove={() => {}}>
      <TagGroup.List>
        <TagGroup.Item value="a">
          <TagGroup.ItemRemoveButton {...part} />
        </TagGroup.Item>
      </TagGroup.List>
    </TagGroup>,
  ],

  // Dialog
  ['Dialog', <Dialog {...part} />],
  [
    'Dialog.Trigger',
    <Dialog>
      <Dialog.Trigger {...part} />
    </Dialog>,
  ],
  [
    'Dialog.Overlay',
    <Dialog isOpen>
      <Dialog.Portal>
        <Dialog.Overlay {...part} />
      </Dialog.Portal>
    </Dialog>,
  ],
  [
    'Dialog.Content',
    <Dialog isOpen>
      <Dialog.Portal>
        <Dialog.Content {...part} />
      </Dialog.Portal>
    </Dialog>,
  ],
  [
    'Dialog.Close',
    <Dialog isOpen>
      <Dialog.Portal>
        <Dialog.Content>
          <Dialog.Close {...part} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>,
  ],

  // Popover
  ['Popover', <Popover {...part} />],
  [
    'Popover.Trigger',
    <Popover>
      <Popover.Trigger {...part} />
    </Popover>,
  ],
  [
    'Popover.Overlay',
    <Popover isOpen>
      <Popover.Trigger {...measuredTrigger} />
      <Popover.Portal>
        <Popover.Overlay {...part} />
      </Popover.Portal>
    </Popover>,
  ],
  [
    'Popover.Content',
    <Popover isOpen>
      <Popover.Trigger {...measuredTrigger} />
      <Popover.Portal>
        <Popover.Content presentation="popover" {...part} />
      </Popover.Portal>
    </Popover>,
  ],
  [
    'Popover.Close',
    <Popover isOpen>
      <Popover.Trigger {...measuredTrigger} />
      <Popover.Portal>
        <Popover.Content presentation="popover">
          <Popover.Close {...part} />
        </Popover.Content>
      </Popover.Portal>
    </Popover>,
  ],

  // Menu
  ['Menu', <Menu {...part} />],
  [
    'Menu.Trigger',
    <Menu>
      <Menu.Trigger {...part} />
    </Menu>,
  ],
  [
    'Menu.Overlay',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Overlay {...part} />
      </Menu.Portal>
    </Menu>,
  ],
  [
    'Menu.Content',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover" {...part} />
      </Menu.Portal>
    </Menu>,
  ],
  [
    'Menu.Close',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <Menu.Close {...part} />
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],
  [
    'Menu.Group',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <Menu.Group {...part} />
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],
  [
    'Menu.Item',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <Menu.Item {...part} />
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],
  [
    'SubMenu',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <SubMenu {...part} />
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],
  [
    'SubMenu.Trigger',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <SubMenu>
            <SubMenu.Trigger textValue="more" {...part} />
          </SubMenu>
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],
  [
    'SubMenu.Content',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content presentation="popover">
          <SubMenu isOpen>
            <SubMenu.Content {...part} />
          </SubMenu>
        </Menu.Content>
      </Menu.Portal>
    </Menu>,
  ],

  // Select
  ['Select', <Select {...part} />],
  [
    'Select.Trigger',
    <Select>
      <Select.Trigger {...part} />
    </Select>,
  ],
  [
    'Select.Overlay',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Overlay {...part} />
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Content',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content presentation="popover" {...part} />
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Content (dialog)',
    <Select isOpen presentation="dialog">
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content presentation="dialog" {...part} />
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Item',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content presentation="popover">
          <Select.Item value="a" label="A" {...part} />
        </Select.Content>
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Close',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content presentation="popover">
          <Select.Close {...part} />
        </Select.Content>
      </Select.Portal>
    </Select>,
  ],

  // Toast
  ['Toast', <ShowToast>{(props) => <Toast {...props} {...part} />}</ShowToast>],
  [
    'Toast.Action',
    <ShowToast>
      {(props) => (
        <Toast {...props}>
          <Toast.Action {...part}>Undo</Toast.Action>
        </Toast>
      )}
    </ShowToast>,
  ],
  [
    'Toast.Close',
    <ShowToast>
      {(props) => (
        <Toast {...props}>
          <Toast.Close {...part} />
        </Toast>
      )}
    </ShowToast>,
  ],

  // Bottom sheet
  [
    'BottomSheet.Close',
    <BottomSheet>
      <BottomSheet.Content>
        <BottomSheet.Close {...part} />
      </BottomSheet.Content>
    </BottomSheet>,
  ],
];

/**
 * Text parts and decoration always render their own element: `render` is
 * not in their types, and a value passed anyway changes nothing.
 */
const OWN_ELEMENT_PARTS: Array<[name: string, ui: ReactElement]> = [
  [
    'Alert.Title',
    <Alert>
      <Alert.Title {...(part as object)}>Title</Alert.Title>
    </Alert>,
  ],
  [
    'Switch.Thumb',
    <Switch>
      <Switch.Thumb {...(part as object)} />
    </Switch>,
  ],
  [
    'Tabs.Label',
    <Tabs value="a" onValueChange={() => {}}>
      <Tabs.List>
        <Tabs.Trigger value="a">
          <Tabs.Label {...(part as object)}>Label</Tabs.Label>
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs>,
  ],
];

const renderInProvider = (ui: ReactElement) =>
  render(<HeroUINativeProvider config={CONFIG}>{ui}</HeroUINativeProvider>);

let warn: jest.SpyInstance;
beforeEach(() => {
  // The stand-ins above have no stylesheet and no worklet easings, which the
  // library warns about; the warnings of `render` itself are checked below
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
});

it('updates a TagGroup child that reads selection without rerendering static siblings', async () => {
  const renderStatic = jest.fn();

  function StaticContent() {
    renderStatic();
    return null;
  }

  function Selection() {
    const { isSelected } = useTagGroupItem();

    return (
      <TagGroup.ItemLabel>
        {isSelected ? 'Selected' : 'News'}
      </TagGroup.ItemLabel>
    );
  }

  await renderInProvider(
    <TagGroup selectionMode="single">
      <TagGroup.List>
        <TagGroup.Item value="news" testID="news">
          <StaticContent />
          <Selection />
        </TagGroup.Item>
      </TagGroup.List>
    </TagGroup>
  );

  expect(renderStatic).toHaveBeenCalled();
  renderStatic.mockClear();

  await fireEvent.press(screen.getByTestId('news'));
  expect(screen.getByText('Selected')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('news'));
  expect(screen.getByText('News')).toBeTruthy();
  expect(renderStatic).not.toHaveBeenCalled();
});

it('shares one Select subscription across composed items and their parts', async () => {
  let store!: ReturnType<typeof useSelectStore>;
  let snapshot!: ReturnType<typeof useSelectItem>;
  function Details() {
    store = useSelectStore();
    snapshot = useSelectItem();
    return null;
  }
  await renderInProvider(
    <Select selectionMode="multiple">
      <Select.Value placeholder="Choose" testID="value" />
      <Select.Item
        value=""
        label="None"
        render={<Pressable testID="item" />}
        animation={false}
      >
        <Details />
        <Select.ItemLabel testID="label" />
        <Select.ItemDescription testID="description">
          No selection
        </Select.ItemDescription>
        <Select.ItemIndicator testID="indicator">
          <View />
        </Select.ItemIndicator>
      </Select.Item>
      <Select.Item value="locked" label="Locked" testID="locked" disabled />
    </Select>
  );

  const item = screen.getByTestId('item');
  expect(countSubscribers(store.selected.at(''))).toBe(1);
  expect(screen.getByTestId('value').props['data-placeholder']).toBe(true);
  expect(screen.getByTestId('locked').props['data-disabled']).toBe(true);
  expect(screen.queryByTestId('indicator')).toBeNull();
  await fireEvent(item, 'pressIn');
  expect(snapshot.isPressed).toBe(true);
  await fireEvent(item, 'pressOut');
  await fireEvent.press(item);
  expect(snapshot).toEqual({
    itemValue: '',
    label: 'None',
    isSelected: true,
    isDisabled: false,
    isPressed: false,
  });
  expect(screen.getByTestId('value').props['data-placeholder']).toBe(false);
  for (const testID of ['item', 'label', 'description', 'indicator']) {
    const element = screen.getByTestId(testID);
    expect(element.props['data-selected']).toBe(true);
    expect(element.props['data-disabled']).toBe(false);
  }
  expect(countSubscribers(store.selected.at(''))).toBe(1);
});

it('shares effective Menu.Group state with the composed item and all its parts', async () => {
  let store!: ReturnType<typeof useMenuGroupStore>;
  let snapshot!: ReturnType<typeof useMenuItem>;
  function Probe() {
    store = useMenuGroupStore();
    snapshot = useMenuItem();
    return null;
  }

  await renderInProvider(
    <Menu>
      <Menu.Group selectionMode="multiple" disabledValues={['locked']}>
        <Menu.Item
          value="news"
          render={<Pressable testID="item" />}
          variant="danger"
          animation={false}
        >
          <Probe />
          <Menu.ItemTitle testID="title">News</Menu.ItemTitle>
          <Menu.ItemDescription testID="description">
            Latest
          </Menu.ItemDescription>
          <Menu.ItemIndicator testID="indicator">
            <View />
          </Menu.ItemIndicator>
        </Menu.Item>
        <Menu.Item value="locked" testID="locked">
          Locked
        </Menu.Item>
      </Menu.Group>
    </Menu>
  );

  const item = screen.getByTestId('item');
  expect(countSubscribers(store.selected.at('news'))).toBe(1);
  expect(item.props['data-selected']).toBe(false);
  expect(screen.getByTestId('locked').props['data-disabled']).toBe(true);
  await fireEvent.press(item);
  expect(snapshot).toEqual({
    value: 'news',
    isSelected: true,
    isDisabled: false,
    variant: 'danger',
  });

  for (const testID of ['item', 'title', 'description', 'indicator']) {
    const element = screen.getByTestId(testID);
    expect(element.props['data-selected']).toBe(true);
    expect(element.props['data-disabled']).toBe(false);
  }

  await fireEvent.press(item);
  expect(snapshot.isSelected).toBe(false);
  expect(screen.queryByTestId('indicator')).toBeNull();
});

it('shares TagGroup state with rendered items, labels and remove buttons', async () => {
  const remove = jest.fn();
  await renderInProvider(
    <TagGroup selectionMode="multiple" disabledValues={['b']} onRemove={remove}>
      <TagGroup.List>
        <TagGroup.Item value="a" render={<Pressable testID="tag" />}>
          <TagGroup.ItemLabel testID="label">News</TagGroup.ItemLabel>
          <TagGroup.ItemRemoveButton render={<Pressable testID="remove" />} />
        </TagGroup.Item>
        <TagGroup.Item value="b" testID="disabled">
          Travel
        </TagGroup.Item>
      </TagGroup.List>
    </TagGroup>
  );

  const tag = screen.getByTestId('tag');
  expect(tag.props['data-selected']).toBe(false);
  expect(screen.getByTestId('disabled').props['data-disabled']).toBe(true);
  await fireEvent.press(tag);

  for (const testID of ['tag', 'label', 'remove']) {
    const element = screen.getByTestId(testID, { includeHiddenElements: true });
    expect(element.props['data-selected']).toBe(true);
    expect(element.props['data-disabled']).toBe(false);
  }

  await fireEvent.press(screen.getByTestId('remove'));
  expect(remove).toHaveBeenCalledWith('a');
  expect(tag.props['data-selected']).toBe(true);
});

it('keeps the RadioGroup row and its nested Radio in sync on the rendered element', async () => {
  const request = jest.fn();

  await renderInProvider(
    <RadioGroup defaultValue="a" isInvalid onValueChange={request}>
      <RadioGroup.Item testID="first" value="a">
        First
      </RadioGroup.Item>
      <RadioGroup.Item
        value="b"
        isInvalid={false}
        render={<Pressable testID="target" />}
      >
        <Radio testID="inner" />
      </RadioGroup.Item>
    </RadioGroup>
  );

  const row = screen.getByTestId('target');
  const inner = screen.getByTestId('inner', { includeHiddenElements: true });
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  expect(row.props['data-selected']).toBe(false);
  expect(row.props['data-invalid']).toBe(false);
  expect(screen.getByTestId('first').props['data-invalid']).toBe(true);

  await fireEvent.press(inner);

  expect(request.mock.calls).toEqual([['b']]);
  expect(row.props['data-selected']).toBe(true);
  expect(inner.props['data-selected']).toBe(true);
  expect(screen.getByTestId('first').props['data-selected']).toBe(false);
});

describe.each(PARTS)('%s', (_name, ui) => {
  it('gives its props to the element given to render', async () => {
    await renderInProvider(ui);

    // A part can be hidden from accessibility (a radio inside its item)
    const element = await screen.findByTestId('target', {
      includeHiddenElements: true,
    });

    expect(element.props['data-probe']).toBe('part');
    // The ref reached the element too, or the host would have warned
    expect(
      warn.mock.calls.filter(([message]) =>
        String(message).includes('`render`')
      )
    ).toEqual([]);
  });
});

describe.each(OWN_ELEMENT_PARTS)('%s', (_name, ui) => {
  it('renders its own element', async () => {
    await renderInProvider(ui);

    expect(
      screen.queryByTestId('target', { includeHiddenElements: true })
    ).toBeNull();
  });
});
