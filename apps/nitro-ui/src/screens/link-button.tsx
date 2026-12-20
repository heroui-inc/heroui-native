// Mirrors example/src/app/(home)/components/link-button.tsx from the React Native example.
// Not ported yet: the "Terms & Privacy" page, which needs ControlField + Checkbox and a
// native alert (React Native's Alert.alert has no NitroUI equivalent yet).
import { View } from 'nitro-ui-renderer'
import { LinkButton } from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const DisabledStateContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center gap-4">
      <LinkButton>Enabled</LinkButton>
      <LinkButton isDisabled>Disabled</LinkButton>
    </View>
  </View>
)

const LINK_BUTTON_VARIANTS: UsageVariant[] = [
  { value: 'disabled-state', label: 'Disabled state', Content: DisabledStateContent },
]

export function LinkButtonScreen() {
  return <UsageVariantList data={LINK_BUTTON_VARIANTS} />
}
