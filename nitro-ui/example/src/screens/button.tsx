// Mirrors example/src/app/(home)/components/button.tsx from the React Native example.
// Not ported yet: Spinner (Disabled state), Custom styling (gradients, highlight
// animation) and the Reanimated layout-transition demo.
import { View } from 'nitro-ui-renderer'
import { Button } from 'heroui-nitro-ui'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const SizesContent = () => (
  <View className="gap-8 w-full px-8">
    <Button size="sm">Small Button</Button>
    <Button size="md">Medium Button</Button>
    <Button size="lg">Large Button</Button>
  </View>
)

const VariantsContent = () => (
  <View className="gap-6 w-full px-8">
    <Button variant="primary">Primary</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="tertiary">Tertiary</Button>
    <Button variant="outline">Outline</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="danger">Danger</Button>
    <Button variant="danger-soft">Danger Soft</Button>
  </View>
)

const DisabledStateContent = () => (
  <View className="gap-8 w-full px-8">
    <Button isDisabled>
      <Button.Label>Loading</Button.Label>
    </Button>
    <Button variant="secondary" isDisabled>
      <Button.Label>Loading</Button.Label>
    </Button>
    <Button variant="tertiary" isDisabled>
      <Icon name="circle-info-fill" size={16} color="accent" />
      <Button.Label>Access Denied</Button.Label>
    </Button>
  </View>
)

const WidthAlignmentContent = () => (
  <View className="gap-8 w-full px-8">
    <Button>Full Width Button</Button>
    <View>
      <Button variant="secondary" size="sm" className="self-start">Start</Button>
      <Button variant="secondary" size="sm" className="self-center">Center</Button>
      <Button variant="secondary" size="sm" className="self-end">End</Button>
    </View>
  </View>
)

const WithIconsContent = () => (
  <View className="gap-8 w-full px-8">
    <Button variant="primary">
      <Icon name="plus" size={16} color="accent-foreground" />
      <Button.Label>Add Member</Button.Label>
    </Button>
    <Button variant="secondary">
      <Button.Label>Download</Button.Label>
      <Icon name="arrow-down-to-square" size={16} color="accent" />
    </Button>
    <Button variant="danger">
      <Icon name="trash" size={15} color="danger-foreground" />
      <Button.Label>Delete</Button.Label>
    </Button>
  </View>
)

const IconOnlyContent = () => (
  <View className="flex-row gap-8 justify-center">
    <Button size="sm" isIconOnly>
      <Icon name="paper-clip" size={16} color="accent-foreground" />
    </Button>
    <Button size="md" variant="secondary" isIconOnly>
      <Icon name="heart-fill" size={18} color="danger" />
    </Button>
    <Button size="lg" variant="danger" isIconOnly>
      <Icon name="trash" size={18} color="danger-foreground" />
    </Button>
  </View>
)

const BUTTON_VARIANTS: UsageVariant[] = [
  { value: 'sizes', label: 'Sizes', Content: SizesContent },
  { value: 'variants', label: 'Variants', Content: VariantsContent },
  { value: 'disabled-state', label: 'Disabled state', Content: DisabledStateContent },
  { value: 'width-alignment', label: 'Width/alignment control', Content: WidthAlignmentContent },
  { value: 'with-icons', label: 'With icons', Content: WithIconsContent },
  { value: 'icon-only', label: 'Icon only', Content: IconOnlyContent },
]

export function ButtonScreen() {
  return <UsageVariantList data={BUTTON_VARIANTS} />
}
