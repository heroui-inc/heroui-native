import { Text } from 'nitro-ui-renderer'
import { useCSSVariable } from 'uniwind'
import feather from '../../assets/fonts/Feather.ttf'
import ionicons from '../../assets/fonts/Ionicons.ttf'

/**
 * The icon-font glyphs the React Native example draws through @expo/vector-icons, from the
 * same .ttf files (react-native-vector-icons). Codepoints come from its glyphmaps; add one
 * here when a screen needs another glyph.
 */
const glyphs = {
  ionicons: {
    font: ionicons,
    codepoints: { 'arrow-back': 61735, 'basket-outline': 61820, close: 62026, 'close-circle': 62027, 'open-outline': 62600, reload: 62746, sunny: 62893, moon: 62560, 'shield-checkmark': 62840, 'flash-outline': 62234, 'star-outline': 62873, 'leaf-outline': 62387, 'car-sport-outline': 61925, 'car-outline': 61922, 'chevron-forward': 62011, pulse: 62710, 'arrow-forward': 61747 },
  },
  feather: { font: feather, codepoints: { 'arrow-up-right': 61719 } },
} as const

type Family = keyof typeof glyphs
type GlyphName<F extends Family> = keyof (typeof glyphs)[F]['codepoints']

type GlyphIconProps<F extends Family> = {
  family: F
  name: GlyphName<F>
  size: number
  /** A heroui-native theme color, e.g. `muted` (reads `--color-<color>`), or a hex color. */
  color?: string
}

export function GlyphIcon<F extends Family>({ family, name, size, color = 'foreground' }: GlyphIconProps<F>) {
  const isHex = color.startsWith('#')
  const theme = useCSSVariable(`--color-${isHex ? 'foreground' : color}`)
  const tint = isHex ? color : theme
  const { font, codepoints } = glyphs[family]
  const codepoint = codepoints[name as keyof typeof codepoints] as number
  return (
    <Text
      iosRenderer="label"
      font={font}
      fontSize={size}
      lineHeight={size}
      // An icon box, like the vector-icons Text: in a parent exactly `size` wide, Android
      // measures the glyph a hair wider and would otherwise draw "…" instead of the icon.
      layout={{ width: size, height: size }}
      textAlign="center"
      ellipsizeMode="clip"
      color={typeof tint === 'string' ? tint : undefined}
    >
      {String.fromCodePoint(codepoint)}
    </Text>
  )
}
