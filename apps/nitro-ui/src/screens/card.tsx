// Mirrors example/src/app/(home)/components/card.tsx from the React Native example.
import { Image, View } from 'nitro-ui-renderer'
import { Button, Card, Text, cn, usePress, type SurfaceVariant } from 'heroui-nitro'
import { GlyphIcon } from '../components/glyph-icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { remoteImage } from '../helpers/remote-image'

const ASSETS = 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/docs'

const BasicCardContent = () => (
  <View className="px-5">
    <Card>
      <View className="gap-4">
        <Card.Body className="mb-4">
          <View className="gap-1 mb-2">
            <Card.Title className="text-pink-400">$450</Card.Title>
            <Card.Title>Living room Sofa</Card.Title>
          </View>
          <Card.Description>
            This sofa is perfect for modern tropical spaces, baroque inspired spaces.
          </Card.Description>
        </Card.Body>
        <Card.Footer className="gap-3">
          <Button variant="primary">Buy now</Button>
          <Button variant="ghost">
            <Button.Label>Add to cart</Button.Label>
            <GlyphIcon family="ionicons" name="basket-outline" size={16} color="muted" />
          </Button>
        </Card.Footer>
      </View>
    </Card>
  </View>
)

const CommunityCard = ({ image, title, members, handle, dot }: {
  image: string
  title: string
  members: string
  handle: string
  dot: string
}) => (
  <Card className="flex-1 aspect-[1/1.3]">
    <View className="flex-1 gap-4">
      <Card.Header>
        <Image image={remoteImage(image)} resizeMode="cover" className="h-16 aspect-square rounded-xl" />
      </Card.Header>
      <Card.Body className="flex-1">
        <Card.Title numberOfLines={1}>{title}</Card.Title>
        <Card.Description className="text-sm" numberOfLines={1}>{members}</Card.Description>
      </Card.Body>
      <Card.Footer className="flex-row items-center gap-2">
        <View className={`size-3 rounded-full ${dot}`} />
        <Text className="text-sm font-medium text-foreground" numberOfLines={1}>{handle}</Text>
      </Card.Footer>
    </View>
  </Card>
)

const CardWithImageContent = () => (
  <View className="px-5">
    <View className="flex-row gap-4">
      <CommunityCard image={`${ASSETS}/demo1.jpg`} title="Indie Hackers" members="148 members" handle="@indiehackers" dot="bg-rose-400" />
      <CommunityCard image={`${ASSETS}/demo2.jpg`} title="AI Builders" members="362 members" handle="@aibuilders" dot="bg-emerald-400" />
    </View>
  </View>
)

const ViewDetails = () => {
  const gestureRecognizers = usePress({ scale: 0.97 })
  return (
    <View className="flex-row items-center gap-1 self-start" gestureRecognizers={gestureRecognizers}>
      <Text className="text-sm font-medium text-accent" numberOfLines={1}>View Details</Text>
      <GlyphIcon family="ionicons" name="open-outline" size={12} color="accent" />
    </View>
  )
}

const EventCard = ({ image, title, time }: { image: string; title: string; time: string }) => (
  <Card className="flex-row gap-4 p-4" variant="tertiary">
    <Image image={remoteImage(image)} resizeMode="cover" className="h-28 aspect-square rounded-2xl" />
    <View className="flex-1 gap-4">
      <Card.Body className="flex-1">
        <Card.Title numberOfLines={1}>{title}</Card.Title>
        <Card.Description numberOfLines={2} className="text-sm">{time}</Card.Description>
      </Card.Body>
      <Card.Footer>
        <ViewDetails />
      </Card.Footer>
    </View>
  </Card>
)

const HorizontalCardWithImageContent = () => (
  <View className="px-5">
    <View className="w-full gap-4">
      <EventCard image={`${ASSETS}/avocado.jpeg`} title="Avocado Hackathon" time="Today, 6:30 PM" />
      <EventCard image={`${ASSETS}/oranges.jpeg`} title="Sound Electro" time="Wed, 4:30 PM" />
    </View>
  </View>
)

const BackgroundImageCardContent = () => (
  <View className="px-5">
    <Card className="w-full aspect-square overflow-hidden">
      <Image image={remoteImage(`${ASSETS}/neo2.jpeg`)} resizeMode="cover" className="absolute inset-0" />
      {/* RN: <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.5)']} style={StyleSheet.absoluteFill} /> */}
      <View
        className="absolute inset-0"
        style={{ background: { type: 'linear-gradient', colors: ['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.5)'] } }}
      />
      <View className="flex-1 gap-4">
        <Card.Body className="flex-1">
          <Card.Title className="text-base text-zinc-50 uppercase mb-0.5">Neo</Card.Title>
          <Card.Description className="text-zinc-50 font-medium text-base">Home robot</Card.Description>
        </Card.Body>
        <Card.Footer className="gap-3">
          <View className="flex-1 flex-row items-center justify-between">
            <View>
              <Text className="text-base text-white">Available soon</Text>
              <Text className="text-base text-zinc-300">Get notified</Text>
            </View>
            <Button size="sm" className="bg-white">
              <Button.Label className="text-black">Notify me</Button.Label>
            </Button>
          </View>
        </Card.Footer>
      </View>
    </Card>
  </View>
)

const CardItem = ({ variant, title, description, className }: {
  variant: SurfaceVariant
  title: string
  description: string
  className?: string
}) => (
  <Card variant={variant} className={cn('gap-2', className)}>
    <Text className="text-foreground font-medium">{title}</Text>
    <Text className="text-muted">{description}</Text>
  </Card>
)

const VariantsContent = () => (
  <View className="gap-2 w-full px-5">
    <CardItem
      variant="default"
      title="Default"
      description="Standard card appearance (surface-secondary). The default card variant for most use cases"
    />
    <CardItem
      variant="secondary"
      title="Secondary"
      description="Medium prominence (surface-tertiary). Use to draw moderate attention."
    />
    <CardItem
      variant="tertiary"
      title="Tertiary"
      description="Higher prominence (surface-tertiary). Use for important content."
    />
    <CardItem
      variant="transparent"
      title="Transparent"
      description="Minimal prominence with transparent background. Use for less important content or nested cards."
      className="border border-border"
    />
  </View>
)

const CARD_VARIANTS: UsageVariant[] = [
  { value: 'basic-card', label: 'Basic card', Content: BasicCardContent },
  { value: 'card-with-image', label: 'Card with image', Content: CardWithImageContent },
  { value: 'horizontal-card-with-image', label: 'Horizontal card with image', Content: HorizontalCardWithImageContent },
  { value: 'background-image-card', label: 'Background image card', Content: BackgroundImageCardContent },
  { value: 'variants', label: 'Variants', Content: VariantsContent },
]

export function CardScreen() {
  return <UsageVariantList data={CARD_VARIANTS} />
}
