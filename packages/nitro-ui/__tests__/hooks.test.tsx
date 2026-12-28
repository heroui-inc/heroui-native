import type { ReactNode } from 'react';
import * as HeroUI from './setup/components';
import { render } from './setup/render';

/** Runs a hook where a custom part would, and gives what it returned last. */
async function runHook<T>(useHook: () => T, wrap: (part: ReactNode) => ReactNode = (part) => part) {
  let result: T | undefined;
  function Part() {
    result = useHook();

    return null;
  }
  await render(<>{wrap(<Part />)}</>);

  return result;
}

const {
  Accordion,
  Alert,
  Avatar,
  Button,
  Checkbox,
  Chip,
  ControlField,
  Dialog,
  InputGroup,
  InputOTP,
  Label,
  Menu,
  Popover,
  Radio,
  RadioGroup,
  SearchField,
  Select,
  SkeletonGroup,
  Slider,
  Spinner,
  SubMenu,
  Surface,
  Switch,
  Tabs,
  TagGroup,
  TextField,
} = HeroUI;

const inMenu = (children: ReactNode) => (
  <Menu isDefaultOpen>
    <Menu.Trigger>
      <></>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Content>{children}</Menu.Content>
    </Menu.Portal>
  </Menu>
);

type Case = [name: keyof typeof HeroUI, wrap: (part: ReactNode) => ReactNode, state: object];

const cases: Case[] = [
  ['useAccordion', (part) => <Accordion variant="surface">{part}</Accordion>, { variant: 'surface' }],
  [
    'useAccordionItem',
    (part) => (
      <Accordion defaultValue="a">
        <Accordion.Item value="a">{part}</Accordion.Item>
      </Accordion>
    ),
    { value: 'a', isExpanded: true },
  ],
  ['useAlert', (part) => <Alert status="danger">{part}</Alert>, { status: 'danger' }],
  [
    'useAvatar',
    (part) => (
      <Avatar size="lg" color="danger">
        {part}
      </Avatar>
    ),
    { size: 'lg', color: 'danger' },
  ],
  [
    'useButton',
    (part) => (
      <Button size="lg" isDisabled>
        {part}
      </Button>
    ),
    { size: 'lg', isDisabled: true },
  ],
  [
    'useCheckbox',
    (part) => (
      <Checkbox isSelected isInvalid>
        {part}
      </Checkbox>
    ),
    { isSelected: true, isInvalid: true },
  ],
  [
    'useChip',
    (part) => (
      <Chip variant="soft" color="success">
        {part}
      </Chip>
    ),
    { variant: 'soft', color: 'success' },
  ],
  [
    'useControlField',
    (part) => (
      <ControlField isSelected isDisabled>
        {part}
      </ControlField>
    ),
    { isSelected: true, isDisabled: true },
  ],
  ['useDialog', (part) => <Dialog isOpen>{part}</Dialog>, { isOpen: true }],
  ['useInputGroup', (part) => <InputGroup isDisabled>{part}</InputGroup>, { isDisabled: true }],
  [
    'useInputOTP',
    (part) => (
      <InputOTP maxLength={2} value="1">
        {part}
      </InputOTP>
    ),
    { value: '1', maxLength: 2 },
  ],
  [
    'useInputOTPSlot',
    (part) => (
      <InputOTP maxLength={2} value="1">
        <InputOTP.Slot index={0}>{part}</InputOTP.Slot>
      </InputOTP>
    ),
    { slot: { index: 0, char: '1' }, isActive: false },
  ],
  ['useLabel', (part) => <Label isRequired>{part}</Label>, { isRequired: true, isDisabled: false }],
  ['useMenu', inMenu, { isOpen: true, openSubMenuId: null }],
  [
    'useMenuItem',
    (part) =>
      inMenu(
        <Menu.Item id="a" isSelected variant="danger">
          {part}
        </Menu.Item>
      ),
    { id: 'a', isSelected: true, variant: 'danger' },
  ],
  ['usePopover', (part) => <Popover isOpen>{part}</Popover>, { isOpen: true }],
  ['useRadio', (part) => <Radio isSelected>{part}</Radio>, { isSelected: true, isDisabled: false }],
  [
    'useRadioGroup',
    (part) => (
      <RadioGroup value="a" onValueChange={() => {}}>
        {part}
      </RadioGroup>
    ),
    { value: 'a' },
  ],
  [
    'useRadioGroupItem',
    (part) => (
      <RadioGroup value="a" onValueChange={() => {}}>
        <RadioGroup.Item value="a">{part}</RadioGroup.Item>
      </RadioGroup>
    ),
    { isSelected: true },
  ],
  [
    'useSearchField',
    (part) => (
      <SearchField value="shoes" isDisabled>
        {part}
      </SearchField>
    ),
    { value: 'shoes', isDisabled: true },
  ],
  [
    'useSelect',
    (part) => <Select value={{ value: 'a', label: 'A' }}>{part}</Select>,
    { value: { value: 'a', label: 'A' }, selectionMode: 'single', isOpen: false },
  ],
  [
    'useSelectItem',
    (part) => (
      <Select value={{ value: 'a', label: 'A' }}>
        <Select.Item value="a" label="A">
          {part}
        </Select.Item>
      </Select>
    ),
    { value: 'a', label: 'A', isSelected: true },
  ],
  [
    'useSkeletonGroupContext',
    (part) => (
      <SkeletonGroup isLoading={false} variant="pulse">
        {part}
      </SkeletonGroup>
    ),
    { isLoading: false, variant: 'pulse' },
  ],
  [
    'useSlider',
    (part) => (
      <Slider value={30} step={5}>
        {part}
      </Slider>
    ),
    { values: [30], step: 5 },
  ],
  [
    'useSpinner',
    (part) => (
      <Spinner size="lg" color="danger">
        {part}
      </Spinner>
    ),
    { size: 'lg', color: 'danger', isLoading: true },
  ],
  ['useSubMenu', (part) => inMenu(<SubMenu isDisabled>{part}</SubMenu>), { isOpen: false, isDisabled: true }],
  ['useSurface', (part) => <Surface variant="tertiary">{part}</Surface>, { variant: 'tertiary' }],
  ['useSwitch', (part) => <Switch isSelected>{part}</Switch>, { isSelected: true }],
  [
    'useTabs',
    (part) => (
      <Tabs value="a" onValueChange={() => {}}>
        {part}
      </Tabs>
    ),
    { value: 'a' },
  ],
  [
    'useTabsTrigger',
    (part) => (
      <Tabs value="a" onValueChange={() => {}}>
        <Tabs.Trigger value="a">{part}</Tabs.Trigger>
      </Tabs>
    ),
    { isSelected: true },
  ],
  ['useTagGroup', (part) => <TagGroup selectionMode="multiple">{part}</TagGroup>, { selectionMode: 'multiple' }],
  [
    'useTagGroupItem',
    (part) => (
      <TagGroup selectionMode="single" selectedKeys={['a']}>
        <TagGroup.Item id="a">{part}</TagGroup.Item>
      </TagGroup>
    ),
    { id: 'a', isSelected: true },
  ],
  ['useTextField', (part) => <TextField isInvalid>{part}</TextField>, { isInvalid: true, isRequired: false }],
];

test.each(cases)('%s gives a custom part the state around it', async (name, wrap, state) => {
  expect(await runHook(HeroUI[name] as () => unknown, wrap)).toMatchObject(state);
});

test.each([
  'useAccordion',
  'useAccordionItem',
  'useInputOTP',
  'useInputOTPSlot',
  'useMenu',
  'useMenuItem',
  'usePopover',
  'useRadio',
  'useRadioGroup',
  'useSelect',
  'useSelectItem',
  'useSkeletonGroupContext',
  'useSlider',
  'useSubMenu',
  'useTabs',
  'useTabsTrigger',
  'useTagGroup',
  'useTagGroupItem',
] as const)('%s throws outside its component', async (name) => {
  await expect(runHook(HeroUI[name] as () => unknown)).rejects.toThrow();
});

test('useIsOnSurface ignores a transparent Surface', async () => {
  const { useIsOnSurface } = HeroUI;

  expect(await runHook(useIsOnSurface)).toBe(false);
  expect(await runHook(useIsOnSurface, (part) => <Surface>{part}</Surface>)).toBe(true);
  expect(await runHook(useIsOnSurface, (part) => <Surface variant="transparent">{part}</Surface>)).toBe(false);
});

test('useIsGlassTheme is false in the default theme', async () => {
  expect(await runHook(HeroUI.useIsGlassTheme)).toBe(false);
});
