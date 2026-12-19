// Mirrors example/src/app/(home)/components/surface.tsx from the React Native example.
import { View } from 'nitro-ui-renderer'
import { Surface, Text, cn, type SurfaceVariant } from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

type SurfaceItemProps = {
  variant: SurfaceVariant
  title: string
  description: string
  className?: string
}

const SurfaceItem = ({ variant, title, description, className }: SurfaceItemProps) => (
  <Surface variant={variant} className={cn('gap-2', className)}>
    <Text className="text-foreground font-medium">{title}</Text>
    <Text className="text-muted">{description}</Text>
  </Surface>
)

const VariantsContent = () => (
  <View className="gap-4 w-full px-5">
    <SurfaceItem
      variant="default"
      title="Surface Content"
      description="This is a default surface variant. It uses bg-surface styling."
    />
    <SurfaceItem
      variant="secondary"
      title="Surface Content"
      description="This is a secondary surface variant. It uses bg-surface-secondary styling."
    />
    <SurfaceItem
      variant="tertiary"
      title="Surface Content"
      description="This is a tertiary surface variant. It uses bg-surface-tertiary styling."
    />
    <SurfaceItem
      variant="transparent"
      title="Surface Content"
      description="This is a transparent surface variant. It uses bg-transparent styling."
      className="border border-border"
    />
  </View>
)

const SURFACE_VARIANTS: UsageVariant[] = [{ value: 'variants', label: 'Variants', Content: VariantsContent }]

export function SurfaceScreen() {
  return <UsageVariantList data={SURFACE_VARIANTS} />
}
