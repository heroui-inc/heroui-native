// Mirrors example/src/app/(home)/components/menu.tsx from the React Native example, with this
// app's icons. The bottom-sheet presentation is not ported (see the heroui-nitro README).
import { Button, Menu, Separator, SubMenu, Text, type MenuKey } from 'heroui-nitro'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { WithStateToggle } from '../components/with-state-toggle'

const Screen = ({ children }: { children: ReactNode }) => (
  <View className="flex-1 px-5">
    <View className="h-1/2 items-center justify-center">{children}</View>
  </View>
)

// Sized to the items (`flex: 0`; NitroUI's ScrollView defaults to `flex: 1`, which collapses it here). It shrinks
// and scrolls when Menu.Content caps its height to the room beside the trigger, as in landscape.
const MenuScroll = ({ children }: { children: ReactNode }) => (
  <ScrollView layout={{ flex: 0, flexShrink: 1 }}>
    <ScrollViewContent>{children}</ScrollViewContent>
  </ScrollView>
)

const IconItem = ({ icon, title, variant }: { icon: IconName; title: string; variant?: 'danger' }) => (
  <Menu.Item variant={variant}>
    <Icon name={icon} size={16} color={variant === 'danger' ? 'danger' : 'muted'} />
    <Menu.ItemTitle>{title}</Menu.ItemTitle>
  </Menu.Item>
)

const DescribedItem = ({
  icon,
  title,
  description,
  variant,
}: {
  icon: IconName
  title: string
  description: string
  variant?: 'danger'
}) => (
  <Menu.Item className="items-start" variant={variant}>
    <View className="mt-1">
      <Icon name={icon} size={16} color={variant === 'danger' ? 'danger' : 'muted'} />
    </View>
    <View className="flex-1">
      <Menu.ItemTitle>{title}</Menu.ItemTitle>
      <Menu.ItemDescription>{description}</Menu.ItemDescription>
    </View>
  </Menu.Item>
)

const BasicUsageContent = () => (
  <Screen>
    <Menu>
      <Menu.Trigger render={<Button variant="secondary" />}>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content width={260}>
          <MenuScroll>
            <Menu.Label className="mb-1">Actions</Menu.Label>
            <View className="gap-1">
              <DescribedItem icon="plus" title="New file" description="Create a new file" />
              <DescribedItem icon="paper-clip" title="Copy link" description="Copy the file link" />
              <DescribedItem icon="square-article" title="Edit file" description="Make changes to the file" />
            </View>
            <Separator className="mx-2 mt-2 mb-3 opacity-75" />
            <Menu.Label className="mb-1">Danger zone</Menu.Label>
            <DescribedItem icon="trash" title="Delete file" description="Move to trash" variant="danger" />
          </MenuScroll>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  </Screen>
)

const Shortcut = ({ children }: { children: string }) => <Text className="text-sm text-muted">{children}</Text>

const SectionsContent = () => {
  const [shouldCloseOnSelect, setShouldCloseOnSelect] = useState(false)
  const [textStyles, setTextStyles] = useState<Set<MenuKey>>(() => new Set(['bold', 'italic']))
  const [alignment, setAlignment] = useState<Set<MenuKey>>(() => new Set(['left']))

  return (
    <WithStateToggle
      isSelected={shouldCloseOnSelect}
      onSelectedChange={setShouldCloseOnSelect}
      label="Should Close On Select"
      description="Toggle should close on select"
    >
      <Screen>
        <Menu>
          <Menu.Trigger render={<Button variant="secondary" />}>Styles</Menu.Trigger>
          <Menu.Portal>
            <Menu.Overlay />
            <Menu.Content width={250}>
              <MenuScroll>
                <Menu.Label className="mb-1">Text Style</Menu.Label>
                <Menu.Group
                  selectionMode="multiple"
                  selectedKeys={textStyles}
                  onSelectionChange={setTextStyles}
                  shouldCloseOnSelect={shouldCloseOnSelect}
                >
                  <Menu.Item id="bold">
                    <Menu.ItemIndicator />
                    <Menu.ItemTitle>Bold</Menu.ItemTitle>
                    <Shortcut>⌘ B</Shortcut>
                  </Menu.Item>
                  <Menu.Item id="italic">
                    <Menu.ItemIndicator />
                    <Menu.ItemTitle>Italic</Menu.ItemTitle>
                    <Shortcut>⌘ I</Shortcut>
                  </Menu.Item>
                  <Menu.Item id="underline">
                    <Menu.ItemIndicator />
                    <Menu.ItemTitle>Underline</Menu.ItemTitle>
                    <Shortcut>⌘ U</Shortcut>
                  </Menu.Item>
                </Menu.Group>
                <Separator className="mx-2 my-2 opacity-75" />
                <Menu.Label className="mb-1">Text Alignment</Menu.Label>
                <Menu.Group
                  selectionMode="single"
                  selectedKeys={alignment}
                  onSelectionChange={setAlignment}
                  shouldCloseOnSelect={shouldCloseOnSelect}
                  disallowEmptySelection
                >
                  <Menu.Item id="left">
                    <Menu.ItemIndicator variant="dot" />
                    <Menu.ItemTitle>Left</Menu.ItemTitle>
                    <Shortcut>⌥ A</Shortcut>
                  </Menu.Item>
                  <Menu.Item id="center">
                    <Menu.ItemIndicator variant="dot" />
                    <Menu.ItemTitle>Center</Menu.ItemTitle>
                    <Shortcut>⌥ H</Shortcut>
                  </Menu.Item>
                  <Menu.Item id="right">
                    <Menu.ItemIndicator variant="dot" />
                    <Menu.ItemTitle>Right</Menu.ItemTitle>
                    <Shortcut>⌥ D</Shortcut>
                  </Menu.Item>
                </Menu.Group>
              </MenuScroll>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </Screen>
    </WithStateToggle>
  )
}

const SubMenuTriggerRow = ({ icon, title }: { icon?: IconName; title: string }) => (
  <SubMenu.Trigger textValue={title}>
    {icon ? <Icon name={icon} size={16} color="muted" /> : <SubMenu.TriggerIndicator />}
    <Text className="flex-1 text-base font-medium text-foreground">{title}</Text>
    {icon && <SubMenu.TriggerIndicator />}
  </SubMenu.Trigger>
)

const SubMenuExampleContent = () => (
  <Screen>
    <Menu>
      <Menu.Trigger render={<Button variant="secondary" />}>Editor Menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content width={240}>
          <MenuScroll>
            <IconItem icon="plus" title="New Space" />
            <Separator variant="thick" className="-mx-[6px] mt-1 opacity-25" />
            <SubMenu>
              <SubMenuTriggerRow title="Focus" />
              <SubMenu.Content>
                <IconItem icon="bell" title="Zen Mode" />
                <IconItem icon="person" title="Reader Mode" />
                <IconItem icon="lock" title="Lock Tab" />
              </SubMenu.Content>
            </SubMenu>
            <Separator variant="thick" className="-mx-[6px] mb-1 opacity-25" />
            <IconItem icon="square-article" title="Heading 1" />
            <IconItem icon="list-ul" title="List" />
            <IconItem icon="check" title="Task List" />
            <Separator className="mx-2 my-1 opacity-75" />
            <IconItem icon="globe" title="Add Wikilink" />
            <IconItem icon="palette" title="Configure Menu" />
          </MenuScroll>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  </Screen>
)

const TwoSubMenusContent = () => (
  <Screen>
    <Menu>
      <Menu.Trigger render={<Button variant="secondary" />}>Project</Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content width={250}>
          <MenuScroll>
            <IconItem icon="plus" title="New Project" />
            <IconItem icon="square-article" title="Rename" />
            <Separator className="mx-2 my-1 opacity-75" />
            <SubMenu>
              <SubMenuTriggerRow icon="person" title="Share" />
              <SubMenu.Content>
                <IconItem icon="paper-clip" title="Copy Link" />
                <IconItem icon="bell" title="Email" />
                <IconItem icon="globe" title="Social" />
              </SubMenu.Content>
            </SubMenu>
            <SubMenu>
              <SubMenuTriggerRow icon="arrow-down-to-square" title="Export" />
              <SubMenu.Content>
                <IconItem icon="lock" title="PDF" />
                <IconItem icon="palette" title="Image" />
                <IconItem icon="square-article" title="Markdown" />
              </SubMenu.Content>
            </SubMenu>
            <Separator className="mx-2 my-1 opacity-75" />
            <IconItem icon="trash" title="Delete Project" variant="danger" />
          </MenuScroll>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  </Screen>
)

const PlacementsContent = () => (
  <View className="flex-1 items-center justify-center gap-6">
    {(['top', 'bottom'] as const).map((placement) => (
      <Menu key={placement}>
        <Menu.Trigger render={<Button variant="secondary" size="sm" />}>
          {placement === 'top' ? 'Top' : 'Bottom'}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Overlay />
          <Menu.Content placement={placement} width={220}>
            <IconItem icon="person" title="Profile" />
            <IconItem icon="bell" title="Notifications" />
            <IconItem icon="lock" title="Privacy" />
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    ))}
  </View>
)

const MENU_VARIANTS: UsageVariant[] = [
  { value: 'basic-usage', label: 'Basic usage', Content: BasicUsageContent },
  { value: 'sections', label: 'Sections', Content: SectionsContent },
  { value: 'sub-menu', label: 'Sub Menu', Content: SubMenuExampleContent },
  {
    value: 'two-sub-menus',
    label: 'Two Sub Menus',
    Content: TwoSubMenusContent,
  },
  { value: 'placements', label: 'Placements', Content: PlacementsContent },
]

export function MenuScreen() {
  return <UsageVariantList data={MENU_VARIANTS} />
}
