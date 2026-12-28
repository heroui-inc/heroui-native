// Mirrors example/src/app/(home)/components/separator.tsx from the React Native example.
import { View } from 'nitro-ui-renderer'
import { Separator, Surface, Text } from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const SeparatorInActionContent = () => (
  <View className="px-5 items-center">
    <Surface variant="secondary" className="px-6 py-7">
      <Text className="text-base font-medium text-foreground">HeroUI Native</Text>
      <Text className="text-sm text-muted">A modern React Native component library.</Text>
      <Separator className="my-4" />
      <View className="flex-row items-center h-5">
        <Text className="text-sm text-foreground">Components</Text>
        <Separator orientation="vertical" className="mx-3" />
        <Text className="text-sm text-foreground">Themes</Text>
        <Separator orientation="vertical" className="mx-3" />
        <Text className="text-sm text-foreground">Examples</Text>
      </View>
    </Surface>
  </View>
)

const Labeled = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View>
    <Text className="text-sm text-muted mb-2">{label}</Text>
    {children}
  </View>
)

const VariantsContent = () => (
  <View className="gap-8 w-full px-5">
    <Labeled label="Thin (default)">
      <Separator variant="thin" />
    </Labeled>
    <Labeled label="Thick">
      <Separator variant="thick" />
    </Labeled>
  </View>
)

const OrientationContent = () => (
  <View className="gap-8 w-full px-5">
    <Labeled label="Horizontal (default)">
      <Separator />
    </Labeled>
    <Labeled label="Vertical">
      <View className="h-20 w-full flex-row justify-center">
        <Separator orientation="vertical" />
      </View>
    </Labeled>
  </View>
)

const CustomThicknessContent = () => (
  <View className="gap-8 w-full px-5">
    <Labeled label="Default (hairline width)">
      <Separator />
    </Labeled>
    <Labeled label="1px">
      <Separator thickness={1} />
    </Labeled>
    <Labeled label="2px">
      <Separator thickness={2} />
    </Labeled>
    <Labeled label="5px">
      <Separator thickness={5} />
    </Labeled>
    <Labeled label="10px">
      <Separator thickness={10} />
    </Labeled>
  </View>
)

const CustomColorsContent = () => (
  <View className="gap-8 w-full px-5">
    <Labeled label="Custom Background Color">
      <Separator className="bg-accent" thickness={2} />
    </Labeled>
    <Labeled label="Success Color">
      <Separator className="bg-success" thickness={2} />
    </Labeled>
    <Labeled label="Warning Color">
      <Separator className="bg-warning" thickness={2} />
    </Labeled>
    <Labeled label="Danger Color">
      <Separator className="bg-danger" thickness={2} />
    </Labeled>
  </View>
)

const SEPARATOR_VARIANTS: UsageVariant[] = [
  { value: 'separator-in-action', label: 'Separator in action', Content: SeparatorInActionContent },
  { value: 'variants', label: 'Variants', Content: VariantsContent },
  { value: 'orientation', label: 'Orientation', Content: OrientationContent },
  { value: 'custom-thickness', label: 'Custom thickness', Content: CustomThicknessContent },
  { value: 'custom-colors', label: 'Custom colors', Content: CustomColorsContent },
]

export function SeparatorScreen() {
  return <UsageVariantList data={SEPARATOR_VARIANTS} />
}
