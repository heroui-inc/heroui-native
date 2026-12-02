// Mirrors example/src/app/(home)/components/chip.tsx from the React Native example.
// RN uses logical spacing (ps/pe/me); NitroUI does not apply it yet, so these use pl/pr/mr.
import { View, type ColorValue } from 'nitro-ui-renderer'
import { Chip, type ChipColor, type ChipVariant } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const SizesContent = () => (
  <View className="flex-row items-center justify-center gap-4 px-5">
    <Chip size="sm">Small</Chip>
    <Chip size="md">Medium</Chip>
    <Chip size="lg">Large</Chip>
  </View>
)

const VariantsContent = () => (
  <View className="items-center gap-4 px-5">
    <Chip variant="primary" className="self-center">Primary</Chip>
    <Chip variant="secondary" className="self-center">Secondary</Chip>
    <Chip variant="tertiary" className="self-center">Tertiary</Chip>
    <Chip variant="soft" className="self-center">Soft</Chip>
  </View>
)

const COLOR_ROWS: { color: ChipColor; label: string }[][] = [
  [
    { color: 'accent', label: 'Accent' },
    { color: 'default', label: 'Default' },
    { color: 'success', label: 'Success' },
  ],
  [
    { color: 'warning', label: 'Warning' },
    { color: 'danger', label: 'Danger' },
  ],
]

/** RN repeats this layout once per variant (Primary/Secondary/Tertiary/Soft variant colors). */
const variantColors = (variant: ChipVariant) => () => (
  <View className="items-center px-5">
    <View className="gap-4">
      {COLOR_ROWS.map((row, index) => (
        <View key={index} className="flex-row gap-4 justify-center">
          {row.map(({ color, label }) => (
            <Chip key={color} variant={variant} color={color}>
              {label}
            </Chip>
          ))}
        </View>
      ))}
    </View>
  </View>
)

const Dot = ({ className }: { className: string }) => <View className={`size-1.5 mr-1.5 rounded-full ${className}`} />

const WithStartContentContent = () => (
  <View className="items-center px-5">
    <View className="gap-8">
      <View className="flex-row flex-wrap gap-4 justify-center">
        <Chip variant="tertiary">
          <Icon name="bell-fill" size={11} color="accent-soft-foreground" />
          <Chip.Label>Featured</Chip.Label>
        </Chip>
        <Chip size="md" variant="secondary" color="success">
          <Icon name="plus" size={12} color="success-soft-foreground" />
          <Chip.Label>New</Chip.Label>
        </Chip>
        <Chip size="lg" variant="tertiary" color="warning">
          <Icon name="star-fill" size={11} color="warning-soft-foreground" />
          <Chip.Label>Premium</Chip.Label>
        </Chip>
      </View>
      <View className="flex-row flex-wrap gap-4 justify-center">
        <Chip size="md" variant="secondary">
          <Dot className="bg-accent" />
          <Chip.Label>Information</Chip.Label>
        </Chip>
        <Chip size="md" variant="secondary" color="success">
          <Dot className="bg-success-soft-foreground" />
          <Chip.Label>Completed</Chip.Label>
        </Chip>
        <Chip size="md" variant="secondary" color="warning">
          <Dot className="bg-warning-soft-foreground" />
          <Chip.Label>Pending</Chip.Label>
        </Chip>
        <Chip size="md" variant="secondary" color="danger">
          <Dot className="bg-danger-soft-foreground" />
          <Chip.Label>Failed</Chip.Label>
        </Chip>
      </View>
    </View>
  </View>
)

const WithEndContentContent = () => (
  <View className="items-center px-5">
    <View className="flex-row flex-wrap gap-4 justify-center">
      <Chip size="sm" variant="secondary">
        <Chip.Label className="text-muted">Close</Chip.Label>
        <Icon name="x-mark" size={12} color="muted" />
      </Chip>
      <Chip size="md" variant="primary" color="danger" className="pr-1.5">
        <Chip.Label>Remove</Chip.Label>
        <Icon name="x-mark" size={14} color="danger-foreground" />
      </Chip>
      <Chip size="lg" variant="secondary" color="default" className="pr-1.5 p-0.5 pl-2 gap-2">
        <Chip.Label className="text-muted">Clear</Chip.Label>
        <View className="rounded-full p-1 bg-muted/20">
          <Icon name="x-mark" size={12} color="muted" />
        </View>
      </Chip>
    </View>
  </View>
)

type Point = { x: number; y: number }

/** RN: `<LinearGradient style={StyleSheet.absoluteFill} />` behind the label. */
const Gradient = ({ colors, start, end }: { colors: ColorValue[]; start: Point; end: Point }) => (
  <View
    className="absolute inset-0"
    style={{ background: { type: 'linear-gradient', colors, start, end } }}
  />
)

const CustomStylingContent = () => (
  <View className="items-center px-5">
    <View className="flex-row flex-wrap gap-4 justify-center">
      <Chip className="bg-purple-600 px-6">
        <Chip.Label className="text-background text-base">Custom</Chip.Label>
      </Chip>
      <Chip variant="secondary" className="border-purple-600 bg-purple-100 rounded-sm">
        <Chip.Label className="text-purple-800">Purple</Chip.Label>
      </Chip>
      <Chip className="overflow-hidden">
        <Gradient colors={['#ec4899', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
        <Chip.Label className="text-white font-semibold">Gradient</Chip.Label>
      </Chip>
      <Chip size="lg" className="overflow-hidden">
        <Gradient colors={['#10b981', '#3b82f6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <Chip.Label className="text-white font-bold">Premium</Chip.Label>
      </Chip>
      <Chip className="overflow-hidden">
        <Gradient colors={['#f59e0b', '#ef4444']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} />
        <Chip.Label className="text-white font-semibold">Hot</Chip.Label>
      </Chip>
    </View>
  </View>
)

const CHIP_VARIANTS: UsageVariant[] = [
  { value: 'sizes', label: 'Sizes', Content: SizesContent },
  { value: 'variants', label: 'Variants', Content: VariantsContent },
  { value: 'primary-variant-colors', label: 'Primary variant colors', Content: variantColors('primary') },
  { value: 'secondary-variant-colors', label: 'Secondary variant colors', Content: variantColors('secondary') },
  { value: 'tertiary-variant-colors', label: 'Tertiary variant colors', Content: variantColors('tertiary') },
  { value: 'soft-variant-colors', label: 'Soft variant colors', Content: variantColors('soft') },
  { value: 'with-start-content', label: 'With start content', Content: WithStartContentContent },
  { value: 'with-end-content', label: 'With end content', Content: WithEndContentContent },
  { value: 'custom-styling', label: 'Custom styling', Content: CustomStylingContent },
]

export function ChipScreen() {
  return <UsageVariantList data={CHIP_VARIANTS} />
}
