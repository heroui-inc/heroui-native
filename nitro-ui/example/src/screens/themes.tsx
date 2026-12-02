// Mirrors example/src/app/(home)/themes/index.tsx from the React Native example.
// Its preview sections (Card, Switch, Checkbox, RadioGroup, TextField) are not ported
// yet, so this previews the palette with the components that are: Button and Text.
import { ScrollView, ScrollViewContent, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { Button, Surface, Text, usePress } from 'heroui-nitro-ui'
import { THEMES, useAppTheme, type AppTheme } from '../helpers/theme'

function ThemeCircle({ theme, isActive, onPress }: { theme: AppTheme; isActive: boolean; onPress: () => void }) {
  const gestureRecognizers = usePress({ onPress, scale: 0.95 })
  return (
    <View className="items-center" gestureRecognizers={gestureRecognizers}>
      <View layout={{ padding: 4 }}>
        {isActive && (
          <View
            className="absolute border-2 border-accent rounded-full"
            layout={{ top: 0, left: 0, width: 68, height: 68 }}
          />
        )}
        <View
          className="rounded-full overflow-hidden"
          layout={{ width: 60, height: 60 }}
          style={{
            background: {
              type: 'linear-gradient',
              colors: [...theme.gradient],
              start: { x: 0, y: 0 },
              end: { x: 1, y: 1 },
            },
          }}
        />
      </View>
      <Text className="text-xs mt-2 text-foreground font-medium">{theme.name}</Text>
    </View>
  )
}

export function ThemesScreen() {
  const { current, selectTheme } = useAppTheme()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView className="flex-1 bg-background">
      <ScrollViewContent layout={{ paddingBottom: insets.bottom + 12 }}>
        <View className="gap-12 px-5">
          <View className="flex-row justify-around pt-6">
            {THEMES.map((theme) => (
              <ThemeCircle
                key={theme.id}
                theme={theme}
                isActive={current.id === theme.id}
                onPress={() => selectTheme(theme)}
              />
            ))}
          </View>
          <Surface className="gap-4">
            <Text type="h4">{`${current.name} palette`}</Text>
            <Text color="muted">The quick brown fox jumps over the lazy dog.</Text>
            <View className="gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="tertiary">Tertiary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="danger-soft">Danger Soft</Button>
            </View>
          </Surface>
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
