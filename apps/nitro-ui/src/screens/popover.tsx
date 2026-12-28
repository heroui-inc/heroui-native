// Mirrors example/src/app/(home)/components/popover.tsx from the React Native example.
// The bottom-sheet presentation is not ported (see the heroui-nitro README).
import { Button, Popover, Text, type PopoverAlign, type PopoverPlacement } from 'heroui-nitro'
import { View } from 'nitro-ui-renderer'
import { useState } from 'react'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const Screen = ({ children }: { children: React.ReactNode }) => (
  <View className="flex-1 items-center justify-center px-5">{children}</View>
)

const WithTitleDescriptionContent = () => (
  <Screen>
    <Popover>
      <Popover.Trigger render={<Button variant="secondary" />}>Popover with title</Popover.Trigger>
      <Popover.Portal>
        <Popover.Overlay />
        <Popover.Content width={320} placement="top" className="gap-1 px-6 py-4">
          <View className="size-9 items-center justify-center rounded-full bg-overlay-foreground/5 mb-2">
            <Icon name="rocket" size={16} color="accent" />
          </View>
          <Popover.Title>Ready for launch</Popover.Title>
          <Popover.Description>
            Your project is configured and deployed. Share the link with your team to start collaborating.
          </Popover.Description>
          {/* Last child: NitroUI has no zIndex, so later siblings draw on top. */}
          <Popover.Close variant="ghost" className="absolute top-3 right-2.5" />
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  </Screen>
)

const ControlledContent = () => {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Screen>
      <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
        <Popover.Trigger render={<Button variant="secondary" />}>Controlled popover</Popover.Trigger>
        <Popover.Portal>
          <Popover.Overlay />
          <Popover.Content width="trigger" className="gap-3 px-5 py-4">
            <Popover.Title>Controlled</Popover.Title>
            <Popover.Description>Open state lives in the screen; Dismiss sets it to false.</Popover.Description>
            <Button size="sm" variant="tertiary" onPress={() => setIsOpen(false)}>
              Dismiss
            </Button>
          </Popover.Content>
        </Popover.Portal>
      </Popover>
      <Text className="mt-4 text-muted">isOpen: {String(isOpen)}</Text>
    </Screen>
  )
}

const PlacementPopover = ({ placement }: { placement: PopoverPlacement }) => (
  <Popover>
    <Popover.Trigger render={<Button variant="secondary" size="sm" className="w-28" />}>
      {placement.charAt(0).toUpperCase() + placement.slice(1)}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Overlay />
      <Popover.Content placement={placement} width={220} className="gap-1 px-4 py-3 border border-accent/35">
        <Popover.Title className="text-sm">Placement: {placement}</Popover.Title>
        <Popover.Description className="text-xs">The arrow points at the trigger.</Popover.Description>
        <Popover.Arrow stroke="rgba(0, 111, 238, 0.35)" />
      </Popover.Content>
    </Popover.Portal>
  </Popover>
)

const PlacementContent = () => (
  <Screen>
    <View className="items-center gap-4">
      <PlacementPopover placement="top" />
      <View className="flex-row gap-4">
        <PlacementPopover placement="left" />
        <PlacementPopover placement="right" />
      </View>
      <PlacementPopover placement="bottom" />
    </View>
  </Screen>
)

const AlignPopover = ({ align }: { align: PopoverAlign }) => (
  <Popover>
    <Popover.Trigger render={<Button variant="secondary" size="sm" className="w-24" />}>
      {align.charAt(0).toUpperCase() + align.slice(1)}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Overlay />
      <Popover.Content placement="top" align={align} width={200} className="px-4 py-3">
        <Popover.Description className="text-xs">Aligned to the {align} of the trigger.</Popover.Description>
      </Popover.Content>
    </Popover.Portal>
  </Popover>
)

const AlignmentContent = () => (
  <Screen>
    <View className="w-full gap-4 items-center">
      <AlignPopover align="start" />
      <AlignPopover align="center" />
      <AlignPopover align="end" />
    </View>
  </Screen>
)

const POPOVER_VARIANTS: UsageVariant[] = [
  { value: 'with-title-description', label: 'With title & description', Content: WithTitleDescriptionContent },
  { value: 'controlled', label: 'Controlled', Content: ControlledContent },
  { value: 'placement-options', label: 'Placement options', Content: PlacementContent },
  { value: 'alignment-options', label: 'Alignment options', Content: AlignmentContent },
]

export function PopoverScreen() {
  return <UsageVariantList data={POPOVER_VARIANTS} />
}
