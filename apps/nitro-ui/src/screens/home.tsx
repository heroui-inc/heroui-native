// Mirrors example/src/app/(home)/index.tsx (cards) and the header from
// example/src/app/(home)/_layout.tsx in the React Native example.
// Not ported: the Showcases card (no showcase screens yet), the settings sheet,
// and the Reanimated entering animations.
import { Image, ScrollView, ScrollViewContent, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { Card, Chip, Text, cn, usePress } from 'heroui-nitro'
import homeComponentsDark from '../../assets/images/home-components-dark.png'
import homeComponentsLight from '../../assets/images/home-components-light.png'
import homeThemesDark from '../../assets/images/home-themes-dark.png'
import homeThemesLight from '../../assets/images/home-themes-light.png'
import logoDark from '../../assets/logo-dark.png'
import logoLight from '../../assets/logo-light.png'
import nitroMark from '../../assets/icons/nitro-ui-mark.svg'
import { GlyphIcon } from '../components/glyph-icon'
import { Icon } from '../components/icon'
import { COMPONENTS } from '../helpers/components'
import { THEMES, useAppTheme } from '../helpers/theme'
import type { RootNavigation } from '../navigation'

type HomeCardProps = {
  title: string
  footer: string
  count: number
  imageLight: typeof homeComponentsLight
  imageDark: typeof homeComponentsDark
  onPress: () => void
}

function HomeCard({ title, footer, count, imageLight, imageDark, onPress }: HomeCardProps) {
  const { isDark } = useAppTheme()
  // RN: <AnimatedPressable> around the card, default press feedback.
  const gestureRecognizers = usePress({ onPress, scale: 0.98 })
  return (
    <View gestureRecognizers={gestureRecognizers}>
      <Card
        className={cn('p-0 border border-zinc-200 overflow-hidden', isDark && 'border-zinc-900')}
        // RN uses `shadow-none`; the Surface shadow is applied natively here, so clear it directly.
        style={{ boxShadow: undefined }}
      >
        <View className="absolute inset-0">
          <Image
            image={imageLight}
            resizeMode="cover"
            className="absolute inset-0 w-full h-full"
            style={{ opacity: isDark ? 0 : 0.4 }}
          />
          <Image
            image={imageDark}
            resizeMode="cover"
            className="absolute inset-0 w-full h-full"
            style={{ opacity: isDark ? 0.4 : 0 }}
          />
        </View>
        <View className="gap-4">
          <Card.Header className="p-3">
            <Chip size="sm" className="self-start bg-background/25">
              <Chip.Label className="text-foreground/85">{`${count} total`}</Chip.Label>
            </Chip>
          </Card.Header>
          <Card.Body className="h-16" />
          <Card.Footer className="px-3 pb-3 flex-row items-end gap-4">
            <View className="flex-1">
              <Card.Title className="text-2xl text-foreground/85">{title}</Card.Title>
              {/* RN uses ps-0.5; logical padding is not applied on NitroUI yet. */}
              <Card.Description className="text-foreground/65 pl-0.5">{footer}</Card.Description>
            </View>
            <View className="size-9 rounded-3xl bg-background/25 items-center justify-center">
              <GlyphIcon family="feather" name="arrow-up-right" size={20} />
            </View>
          </Card.Footer>
        </View>
      </Card>
    </View>
  )
}

/** RN shows these in the native header (logo title, theme toggle). NitroUI headers take a title string only. */
function HomeHeader() {
  const { isDark, toggleTheme } = useAppTheme()
  const toggleRecognizers = usePress({ onPress: toggleTheme, scale: 0.9 })
  return (
    <View className="flex-row items-center justify-center h-11">
      <View className="flex-row items-center gap-2.5">
        <Image image={isDark ? logoLight : logoDark} resizeMode="contain" layout={{ width: 80, height: 24 }} />
        <Text className="text-muted text-lg">×</Text>
        {/* NitroUI's mark (margelo/nitro-ui) */}
        <Image image={nitroMark} resizeMode="contain" layout={{ width: 46, height: 21 }} />
      </View>
      <View
        className="absolute right-0 size-11 items-center justify-center rounded-full bg-surface"
        gestureRecognizers={toggleRecognizers}
      >
        <Icon name={isDark ? 'sun' : 'moon'} size={20} color="foreground" />
      </View>
    </View>
  )
}

export function HomeScreen() {
  const navigation = useNavigation<RootNavigation>()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      // The header is in the content (no native bar), so the top inset is padded explicitly.
      contentInsetAdjustmentBehavior="never"
    >
      <ScrollViewContent layout={{ paddingTop: insets.top, paddingBottom: insets.bottom + 32 }}>
        <View className="px-5">
          <HomeHeader />
          <Text className="text-muted text-base text-center my-4">v0.0.1</Text>
          <View className="gap-6">
            <HomeCard
              title="Components"
              footer="Explore all components"
              count={COMPONENTS.length}
              imageLight={homeComponentsLight}
              imageDark={homeComponentsDark}
              onPress={() => navigation.navigate('Components')}
            />
            <HomeCard
              title="Themes"
              footer="Try different themes"
              count={THEMES.length}
              imageLight={homeThemesLight}
              imageDark={homeThemesDark}
              onPress={() => navigation.navigate('Themes')}
            />
          </View>
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
