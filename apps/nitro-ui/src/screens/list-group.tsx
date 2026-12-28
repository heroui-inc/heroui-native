// Mirrors example/src/app/(home)/components/list-group.tsx from the React Native example.
// Not ported yet: "With pressable feedback" (PressableFeedback) and "Custom suffix"
// (ControlField with a Switch).
import { View } from 'nitro-ui-renderer'
import { ListGroup, Separator, Text } from 'heroui-nitro'
import { useCSSVariable } from 'uniwind'
import { Icon, type IconName } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const Row = ({ icon, title, description, suffixColor }: {
  icon: IconName
  title: string
  description: string
  suffixColor?: string
}) => (
  <ListGroup.Item>
    <ListGroup.ItemPrefix>
      <Icon name={icon} size={20} color="foreground" />
    </ListGroup.ItemPrefix>
    <ListGroup.ItemContent>
      <ListGroup.ItemTitle>{title}</ListGroup.ItemTitle>
      <ListGroup.ItemDescription>{description}</ListGroup.ItemDescription>
    </ListGroup.ItemContent>
    <ListGroup.ItemSuffix iconProps={suffixColor === undefined ? undefined : { size: 18, color: suffixColor }} />
  </ListGroup.Item>
)

const BasicContent = () => {
  const muted = useCSSVariable('--color-muted')
  return (
    <View className="px-5">
      {/* RN uses ms-2; logical spacing is not applied on NitroUI yet. */}
      <Text className="text-sm text-muted mb-2 ml-2">Account</Text>
      <ListGroup className="mb-6">
        <Row icon="person" title="Personal Info" description="Name, email, phone number" />
        <Separator className="mx-4" />
        <Row icon="credit-card" title="Payment Methods" description="Visa ending in 4829" />
      </ListGroup>
      <Text className="text-sm text-muted mb-2 ml-2">Preferences</Text>
      <ListGroup>
        <Row icon="palette" title="Appearance" description="Theme, font size, display" />
        <Separator className="mx-4" />
        <Row
          icon="bell"
          title="Notifications"
          description="Alerts, sounds, badges"
          suffixColor={typeof muted === 'string' ? muted : undefined}
        />
      </ListGroup>
    </View>
  )
}

const LIST_GROUP_VARIANTS: UsageVariant[] = [{ value: 'basic', label: 'Basic', Content: BasicContent }]

export function ListGroupScreen() {
  return <UsageVariantList data={LIST_GROUP_VARIANTS} />
}
