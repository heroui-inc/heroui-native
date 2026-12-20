// Mirrors example/src/app/(home)/components/spinner.tsx from the React Native example.
import { View } from 'nitro-ui-renderer'
import { Spinner, Text } from 'heroui-nitro'
import { GlyphIcon } from '../components/glyph-icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const SizesContent = () => (
  <View className="flex-1 items-center justify-center">
    <View className="flex-row gap-4">
      <Spinner size="sm" color="default" />
      <Spinner size="md" color="default" />
      <Spinner size="lg" color="default" />
    </View>
  </View>
)

const ColorsContent = () => (
  <View className="flex-1 items-center justify-center">
    <View className="flex-row gap-4">
      <Spinner size="md" color="default" />
      <Spinner size="md" color="success" />
      <Spinner size="md" color="warning" />
      <Spinner size="md" color="danger" />
    </View>
  </View>
)

const CustomColorsContent = () => (
  <View className="flex-1 items-center justify-center">
    <View className="flex-row gap-4">
      <Spinner size="md" color="#8B5CF6" />
      <Spinner size="md" color="#EC4899" />
      <Spinner size="md" color="#10B981" />
    </View>
  </View>
)

const CustomContentContent = () => (
  <View className="flex-1 items-center justify-center">
    <View className="flex-row gap-4">
      <Spinner size="md" color="default">
        <Spinner.Indicator animation={{ rotation: { speed: 0.7 } }}>
          <GlyphIcon family="ionicons" name="reload" size={24} />
        </Spinner.Indicator>
      </Spinner>
      <Spinner size="lg" color="default">
        <Spinner.Indicator animation={{ rotation: { speed: 0.7 } }}>
          <Text className="text-xl">⏳</Text>
        </Spinner.Indicator>
      </Spinner>
    </View>
  </View>
)

const SPEEDS = [0.5, 1, 2]

const AnimationSpeedContent = () => (
  <View className="flex-1 items-center justify-center">
    <View className="flex-row gap-4">
      {SPEEDS.map((speed) => (
        <View key={speed} className="items-center">
          <Spinner size="md" color="default">
            <Spinner.Indicator animation={{ rotation: { speed } }} />
          </Spinner>
          <Text className="text-xs text-muted mt-2">{`${speed}x`}</Text>
        </View>
      ))}
    </View>
  </View>
)

const SPINNER_VARIANTS: UsageVariant[] = [
  { value: 'sizes', label: 'Sizes', Content: SizesContent },
  { value: 'colors', label: 'Colors', Content: ColorsContent },
  { value: 'custom-colors', label: 'Custom colors', Content: CustomColorsContent },
  { value: 'custom-content', label: 'With custom content', Content: CustomContentContent },
  { value: 'animation-speed', label: 'Animation speed', Content: AnimationSpeedContent },
]

export function SpinnerScreen() {
  return <UsageVariantList data={SPINNER_VARIANTS} />
}
