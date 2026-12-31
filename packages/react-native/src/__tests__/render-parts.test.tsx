/**
 * Every part that takes `render`, rendered with it: the element given to
 * `render` must receive the part's props. A part that stops passing them
 * (a new wrapper, props consumed on the way) fails here.
 */
import { countSubscribers } from '@heroui-native/signals/testing';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  createRef,
  useEffect,
  useImperativeHandle,
  type ComponentRef,
  type ReactElement,
  type Ref,
} from 'react';
import { Pressable, StyleSheet, View, type Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Committed, createCommitCounter } from 'test-utils';
import {
  Accordion,
  Alert,
  Avatar,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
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
import { useStore as useInputOTPStore } from '../primitives/input-otp/input-otp.hooks';
import { useStore as useMenuGroupStore } from '../primitives/menu/menu.hooks';
import { useStore as useSelectStore } from '../primitives/select/select.hooks';

jest.mock('react-native-reanimated', () => {
  const { mockLooseModule } = require('../../test-utils/mock-loose-module');
  const RN = require('react-native');
  // A distinct builder per call makes accidental sharing of custom timings visible.
  const flip = {
    createInstance: () => ({
      durationMs: 0,
      duration(ms: number) {
        this.durationMs = ms;
        return this;
      },
      easing() {
        return this;
      },
      build() {
        return () => this.durationMs;
      },
    }),
  };

  return mockLooseModule({
    FlipInXDown: flip,
    FlipOutXDown: flip,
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
    useReducedMotion: jest.fn(() => false),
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
  require('../../test-utils/mock-loose-module').mockLooseModule({
    scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) =>
      fn(...args),
    scheduleOnUI: () => {},
  })
);
jest.mock('react-native-gesture-handler', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('react-native-svg', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule({
    default: require('react-native').View,
  })
);
jest.mock('@lodev09/react-native-true-sheet', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('@lodev09/react-native-true-sheet/reanimated', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule()
);
jest.mock('react-native-safe-area-context', () =>
  require('../../test-utils/mock-loose-module').mockLooseModule({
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
  [
    'CheckboxGroup',
    <CheckboxGroup value={['a']} onValueChange={() => {}} {...part} />,
  ],
  [
    'CheckboxGroup.Item',
    <CheckboxGroup value={['a']} onValueChange={() => {}}>
      <CheckboxGroup.Item value="a" {...part} />
    </CheckboxGroup>,
  ],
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
    'Popover.Content',
    <Popover isOpen>
      <Popover.Trigger {...measuredTrigger} />
      <Popover.Portal>
        <Popover.Content {...part} />
      </Popover.Portal>
    </Popover>,
  ],
  [
    'Popover.Close',
    <Popover isOpen>
      <Popover.Trigger {...measuredTrigger} />
      <Popover.Portal>
        <Popover.Content>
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
    'Menu.Content',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content {...part} />
      </Menu.Portal>
    </Menu>,
  ],
  [
    'Menu.Close',
    <Menu isOpen>
      <Menu.Trigger {...measuredTrigger} />
      <Menu.Portal>
        <Menu.Content>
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
        <Menu.Content>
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
        <Menu.Content>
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
        <Menu.Content>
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
        <Menu.Content>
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
        <Menu.Content>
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
    'Select.Content',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content {...part} />
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Content (dialog)',
    <Select isOpen presentation="dialog">
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content {...part} />
      </Select.Portal>
    </Select>,
  ],
  [
    'Select.Item',
    <Select isOpen>
      <Select.Trigger {...measuredTrigger} />
      <Select.Portal>
        <Select.Content>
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
        <Select.Content>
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

it('attaches InputOTP part refs to their native targets and composes render refs', async () => {
  type ViewNode = ComponentRef<typeof View>;
  type TextNode = ComponentRef<typeof Text>;

  const refs = {
    group: createRef<ViewNode>(),
    slot: createRef<ViewNode>(),
    background: createRef<ViewNode>(),
    value: createRef<TextNode>(),
    caret: createRef<ViewNode>(),
    placeholder: createRef<TextNode>(),
    separator: createRef<ViewNode>(),
  };
  const renderedGroup = createRef<ViewNode>();
  const renderedSlot = createRef<ViewNode>();

  const { unmount } = await renderInProvider(
    <InputOTP maxLength={3} defaultValue="1" placeholder="abc">
      <InputOTP.Group
        ref={refs.group}
        render={<View ref={renderedGroup} testID="group" />}
      >
        <InputOTP.Slot
          index={0}
          ref={refs.slot}
          render={<View ref={renderedSlot} testID="slot" />}
          background={
            <InputOTP.SlotBackground ref={refs.background} testID="background">
              <View />
            </InputOTP.SlotBackground>
          }
        >
          <InputOTP.SlotValue ref={refs.value} testID="value" />
        </InputOTP.Slot>
        <InputOTP.Slot index={1}>
          <InputOTP.SlotCaret ref={refs.caret} testID="caret" />
        </InputOTP.Slot>
        <InputOTP.Separator ref={refs.separator} testID="separator" />
        <InputOTP.Slot index={2}>
          <InputOTP.SlotPlaceholder
            ref={refs.placeholder}
            testID="placeholder"
          />
        </InputOTP.Slot>
      </InputOTP.Group>
    </InputOTP>
  );

  expect(refs.caret.current).toBeNull();
  await fireEvent(screen.getByLabelText(/One-time passcode/), 'focus', {
    nativeEvent: {},
  });

  for (const [testID, ref] of Object.entries(refs)) {
    expect(ref.current).toHaveProperty('props.testID', testID);
  }
  expect(renderedGroup.current).toBe(refs.group.current);
  expect(renderedSlot.current).toBe(refs.slot.current);

  await unmount();
  for (const ref of [...Object.values(refs), renderedGroup, renderedSlot]) {
    expect(ref.current).toBeNull();
  }
});

it('keeps digit and caret updates local to the affected InputOTP slots', async () => {
  const commits = createCommitCounter();
  let store!: ReturnType<typeof useInputOTPStore>;
  function Probe() {
    store = useInputOTPStore();
    return null;
  }

  const { unmount } = await renderInProvider(
    <InputOTP maxLength={4} placeholder="abcd">
      <InputOTP.Group>
        <Probe />
        {[0, 1, 2, 3].map((index) => (
          <Committed key={index} id={String(index)} counter={commits}>
            <InputOTP.Slot index={index} testID={`slot-${index}`}>
              <InputOTP.SlotPlaceholder />
              <InputOTP.SlotValue />
              <InputOTP.SlotCaret testID={`caret-${index}`} />
            </InputOTP.Slot>
          </Committed>
        ))}
      </InputOTP.Group>
    </InputOTP>
  );
  const input = screen.getByLabelText(/One-time passcode/);
  expect(countSubscribers(store.slotAt(0))).toBe(1);
  await fireEvent(input, 'focus', { nativeEvent: {} });
  expect(screen.getByTestId('caret-0')).toBeOnTheScreen();
  commits.clear();

  await fireEvent.changeText(input, '1');
  expect(commits.ids()).toEqual(['0', '1']);
  expect(screen.getByTestId('slot-0').props['data-filled']).toBe(true);
  expect(screen.getByTestId('slot-1').props['data-active']).toBe(true);
  expect(screen.queryByTestId('caret-0')).toBeNull();
  expect(screen.getByTestId('caret-1')).toBeOnTheScreen();
  expect(screen.getByText('c')).toBeOnTheScreen();
  commits.clear();

  await fireEvent.changeText(input, '');
  expect(commits.ids()).toEqual(['0', '1']);
  expect(screen.getByTestId('caret-0')).toBeOnTheScreen();
  expect(screen.queryByText('1')).toBeNull();
  await unmount();
  expect(countSubscribers(store.slotAt(0))).toBe(0);
});

it('keeps default slot motion and placeholders in sync through controlled fill and clear', async () => {
  const children = [0, 1, 2, 3, 4, 5].map((index) => (
    <InputOTP.Slot key={index} index={index} testID={`digit-${index}`} />
  ));
  const tree = (value: string) => (
    <HeroUINativeProvider config={CONFIG}>
      <InputOTP maxLength={6} value={value} placeholder="abcdef">
        {children}
      </InputOTP>
    </HeroUINativeProvider>
  );
  const { rerender } = await render(tree(''));
  const input = screen.getByLabelText(/One-time passcode/);
  expect(screen.getByText('a')).toBeOnTheScreen();

  await fireEvent(input, 'focus', { nativeEvent: {} });
  expect(screen.queryByText('a')).toBeNull();
  expect(screen.getByTestId('digit-0').props['data-active']).toBe(true);

  await fireEvent.changeText(input, '123456');
  expect(screen.queryByText('6')).toBeNull();

  await rerender(tree('123456'));
  for (const digit of '123456') {
    const value = screen.getByText(digit);
    expect(value.props.entering).toBeDefined();
    expect(value.props.exiting).toBeDefined();
    expect(value.parent?.props.entering).toBeDefined();
    expect(value.parent?.props.exiting).toBeDefined();
  }
  expect(screen.queryByText('f')).toBeNull();
  expect(screen.getByTestId('digit-0').props['data-active']).toBe(false);

  await rerender(tree(''));
  expect(screen.queryByText('6')).toBeNull();
  expect(screen.getByText('f')).toBeOnTheScreen();
  expect(screen.getByTestId('digit-0').props['data-active']).toBe(true);
});

it('shares default digit flips without leaking custom timing between slots', async () => {
  await renderInProvider(
    <InputOTP maxLength={4} defaultValue="1234">
      <InputOTP.Slot index={0} />
      <InputOTP.Slot index={1}>
        <InputOTP.SlotValue animation={{ entering: { duration: 400 } }} />
      </InputOTP.Slot>
      <InputOTP.Slot index={2}>
        <InputOTP.SlotValue animation={{ entering: { duration: 100 } }} />
      </InputOTP.Slot>
      <InputOTP.Slot index={3} />
    </InputOTP>
  );

  const first = screen.getByText('1').props;
  const last = screen.getByText('4').props;
  expect(first.entering).toBe(last.entering);
  expect(first.exiting).toBe(last.exiting);
  expect(first.entering()).toBe(250);
  expect(first.exiting()).toBe(250);
  expect(screen.getByText('2').props.entering.durationMs).toBe(400);
  expect(screen.getByText('3').props.entering.durationMs).toBe(100);
});

it.each(['default', 'part', 'root', 'provider', 'reduced'])(
  'respects %s motion settings for digit presence, wrapper fade and the caret',
  async (mode) => {
    const reducedMotion = jest.mocked(useReducedMotion);
    reducedMotion.mockReturnValue(mode === 'reduced');

    try {
      const animation = mode === 'part' ? false : undefined;
      await render(
        <HeroUINativeProvider
          config={{
            ...CONFIG,
            animation: mode === 'provider' ? 'disable-all' : undefined,
          }}
        >
          <InputOTP
            maxLength={2}
            defaultValue="1"
            animation={mode === 'root' ? 'disable-all' : undefined}
          >
            <InputOTP.Slot index={0}>
              <InputOTP.SlotValue testID="digit" animation={animation} />
            </InputOTP.Slot>
            <InputOTP.Slot index={1}>
              <InputOTP.SlotCaret testID="caret" animation={animation} />
            </InputOTP.Slot>
          </InputOTP>
        </HeroUINativeProvider>
      );
      await fireEvent(screen.getByLabelText(/One-time passcode/), 'focus', {
        nativeEvent: {},
      });

      const digit = screen.getByTestId('digit');
      const caret = screen.getByTestId('caret');
      const enabled = mode === 'default';

      expect(Boolean(digit.props.entering)).toBe(enabled);
      expect(Boolean(digit.props.exiting)).toBe(enabled);
      expect(Boolean(digit.parent?.props.entering)).toBe(enabled);
      expect(Boolean(digit.parent?.props.exiting)).toBe(enabled);
      const blink = StyleSheet.flatten(caret.parent?.props.style);
      expect(blink?.animationDuration).toBe(enabled ? 500 : undefined);
      expect(blink?.animationIterationCount).toBe(
        enabled ? 'infinite' : undefined
      );
    } finally {
      reducedMotion.mockReturnValue(false);
    }
  }
);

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

it('keeps the CheckboxGroup row and its nested Checkbox in sync on the rendered element', async () => {
  const request = jest.fn();

  await renderInProvider(
    <CheckboxGroup defaultValue={['a']} isInvalid onValueChange={request}>
      <CheckboxGroup.Item testID="first" value="a">
        First
      </CheckboxGroup.Item>
      <CheckboxGroup.Item
        value="b"
        isInvalid={false}
        render={<Pressable testID="target" />}
      >
        <Checkbox testID="inner" />
      </CheckboxGroup.Item>
    </CheckboxGroup>
  );

  const row = screen.getByTestId('target');
  const inner = screen.getByTestId('inner', { includeHiddenElements: true });
  // Each option is announced once, named by its text
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  expect(
    screen.getByRole('checkbox', { name: 'First', checked: true })
  ).toBeOnTheScreen();
  expect(row.props['data-selected']).toBe(false);
  expect(row.props['data-invalid']).toBe(false);
  expect(inner.props['data-invalid']).toBe(false);
  expect(screen.getByTestId('first').props['data-invalid']).toBe(true);

  await fireEvent.press(inner);
  expect(request.mock.calls).toEqual([[['a', 'b']]]);
  expect(row.props['data-selected']).toBe(true);
  expect(inner.props['data-selected']).toBe(true);
  expect(screen.getByTestId('first').props['data-selected']).toBe(true);

  await fireEvent.press(row);
  expect(request.mock.calls[1]).toEqual([['a']]);
  expect(inner.props['data-selected']).toBe(false);
});

it('gives the CheckboxGroup disabled state to nested checkboxes, own props first', async () => {
  const request = jest.fn();
  const inner = (testID: string) =>
    screen.getByTestId(testID, { includeHiddenElements: true }).props;

  await renderInProvider(
    <CheckboxGroup isDisabled onValueChange={request}>
      <CheckboxGroup.Item value="a" isDisabled={false}>
        <Checkbox testID="inherits" />
      </CheckboxGroup.Item>
      <CheckboxGroup.Item value="b">
        <Checkbox testID="own" isSelected />
      </CheckboxGroup.Item>
    </CheckboxGroup>
  );

  expect(inner('inherits')['data-disabled']).toBe(true);
  expect(inner('inherits')['data-selected']).toBe(false);
  expect(inner('own')['data-selected']).toBe(true);
  expect(request).not.toHaveBeenCalled();
});

it('marks the label of a required CheckboxGroup, not the labels of its options', async () => {
  await renderInProvider(
    <CheckboxGroup isRequired>
      <Label testID="legend">Topics</Label>
      <CheckboxGroup.Item value="a">
        <Label testID="option">News</Label>
        <Checkbox />
      </CheckboxGroup.Item>
    </CheckboxGroup>
  );

  expect(screen.getByTestId('legend').props['data-required']).toBe(true);
  expect(screen.getByTestId('option').props['data-required']).toBe(false);
});

it('leaves a Checkbox outside a CheckboxGroup.Item alone', async () => {
  const onSelectedChange = jest.fn();
  await renderInProvider(
    <Checkbox isSelected={false} onSelectedChange={onSelectedChange} />
  );

  await fireEvent.press(screen.getByRole('checkbox'));

  expect(onSelectedChange).toHaveBeenCalledWith(true);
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

describe('Select.Trigger', () => {
  it('leaves the form field look to an element given to render', async () => {
    await renderInProvider(
      <Select>
        <Select.Trigger render={<View testID="trigger" />} />
      </Select>
    );

    // The rendered element receives the trigger's class names as a prop
    const className = String(screen.getByTestId('trigger').props.className);
    expect(className).toContain('select__trigger');
    expect(className).not.toContain('select__trigger--variant-default');
  });
});
