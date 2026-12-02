// Mirrors example/src/app/(home)/components/close-button.tsx from the React Native example.
import { View } from 'nitro-ui-renderer'
import { CloseButton } from 'heroui-nitro'
import { useCSSVariable } from 'uniwind'
import { GlyphIcon } from '../components/glyph-icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const BasicUsageContent = () => (
  <View className="px-5 items-center">
    <CloseButton />
  </View>
)

const CustomIconColorContent = () => {
  const [danger, accent] = useCSSVariable(['--color-danger', '--color-accent'])
  return (
    <View className="px-5 items-center">
      <View className="flex-row items-center gap-4">
        <CloseButton iconProps={{ color: typeof danger === 'string' ? danger : undefined }} />
        <CloseButton iconProps={{ color: typeof accent === 'string' ? accent : undefined }} />
        <CloseButton />
      </View>
    </View>
  )
}

const CustomChildrenContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center gap-4">
      <CloseButton>
        <GlyphIcon family="ionicons" name="arrow-back" size={20} />
      </CloseButton>
      <CloseButton>
        <GlyphIcon family="ionicons" name="close-circle" size={28} />
      </CloseButton>
      <CloseButton>
        <GlyphIcon family="ionicons" name="close" size={24} />
      </CloseButton>
    </View>
  </View>
)

const DisabledStateContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center gap-4">
      <CloseButton />
      <CloseButton isDisabled />
    </View>
  </View>
)

const CLOSE_BUTTON_VARIANTS: UsageVariant[] = [
  { value: 'basic-usage', label: 'Basic usage', Content: BasicUsageContent },
  { value: 'custom-icon-color', label: 'Custom icon color', Content: CustomIconColorContent },
  { value: 'custom-children', label: 'Custom children', Content: CustomChildrenContent },
  { value: 'disabled-state', label: 'Disabled state', Content: DisabledStateContent },
]

export function CloseButtonScreen() {
  return <UsageVariantList data={CLOSE_BUTTON_VARIANTS} />
}
