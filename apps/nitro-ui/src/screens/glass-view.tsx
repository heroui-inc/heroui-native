// The React Native example has no GlassView screen. This one puts glass cards over colored
// shapes: iOS blurs them; Android paints the fallback token flattened over the background.
import { GlassView, Text } from 'heroui-nitro'
import { ScrollView, ScrollViewContent, View, useSafeAreaInsets } from 'nitro-ui-renderer'

const CARDS = [
  { label: 'overlay (default)', fallbackColor: undefined },
  { label: 'surface', fallbackColor: 'surface' },
  { label: 'field', fallbackColor: 'field' },
  { label: 'accent-soft', fallbackColor: 'accent-soft' },
]

export function GlassViewScreen() {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView className="flex-1 bg-background">
      <ScrollViewContent className="px-6 pt-6" layout={{ paddingBottom: insets.bottom + 24 }}>
        <View className="absolute size-56 rounded-full bg-accent" layout={{ top: 40, left: -40 }} />
        <View className="absolute size-48 rounded-full bg-success" layout={{ top: 260, right: -30 }} />
        <View className="absolute size-40 rounded-full bg-warning" layout={{ bottom: 120, left: 40 }} />
        <View className="gap-4">
          {CARDS.map((card) => (
            <View key={card.label} className="h-24 rounded-3xl overflow-hidden justify-center px-5">
              <GlassView fallbackColor={card.fallbackColor} />
              <Text className="text-base font-medium text-foreground">{card.label}</Text>
            </View>
          ))}
          <View className="h-24 rounded-3xl overflow-hidden justify-center px-5">
            <GlassView intensity={80} />
            <Text className="text-base font-medium text-foreground">intensity 80 (iOS)</Text>
          </View>
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
