// Mirrors example/src/app/(home)/components/pressable-feedback.tsx from the React Native example.
// The ripples grow from the center (NitroUI's gestures don't report the touch point). The last
// variant shows Highlight, Scale and `render`, since NitroUI's Button has no highlight feedback.
import { Image, View } from 'nitro-ui-renderer'
import { Button, Card, PressableFeedback, Text } from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { remoteImage } from '../helpers/remote-image'

const ASSETS = 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/docs'

const BackgroundImageCardContent = () => (
  <View className="flex-1 items-center justify-center px-5">
    <PressableFeedback className="w-full aspect-square" animation={{ scale: { value: 0.995 } }}>
      <Card className="flex-1 overflow-hidden">
        <Image image={remoteImage(`${ASSETS}/neo2.jpeg`)} resizeMode="cover" className="absolute inset-0" />
        <View
          className="absolute inset-0"
          style={{ background: { type: 'linear-gradient', colors: ['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)'] } }}
        />
        <PressableFeedback.Ripple animation={{ backgroundColor: { value: 'white' }, opacity: { value: [0, 0.3, 0] } }} />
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
    </PressableFeedback>
  </View>
)

// --------------------------------------------------

const CommunityCard = ({
  image,
  title,
  members,
  handle,
  dot,
  rippleColor,
  rippleOpacity,
}: {
  image: string
  title: string
  members: string
  handle: string
  dot: string
  rippleColor: string
  rippleOpacity?: [number, number, number]
}) => (
  <PressableFeedback className="flex-1 aspect-[1/1.3]" animation={{ scale: { value: 0.995 } }}>
    <Card className="flex-1 overflow-hidden">
      <View className="flex-1 gap-4">
        <Card.Header>
          <Image image={remoteImage(image)} resizeMode="cover" className="h-16 aspect-square rounded-xl" />
        </Card.Header>
        <Card.Body className="flex-1">
          <Card.Title numberOfLines={1}>{title}</Card.Title>
          <Card.Description className="text-sm" numberOfLines={1}>
            {members}
          </Card.Description>
        </Card.Body>
        <Card.Footer className="flex-row items-center gap-2">
          <View className={`size-3 rounded-full ${dot}`} />
          <Text className="text-sm font-medium text-foreground" numberOfLines={1}>
            {handle}
          </Text>
        </Card.Footer>
      </View>
      <PressableFeedback.Ripple
        animation={{ backgroundColor: { value: rippleColor }, opacity: rippleOpacity && { value: rippleOpacity } }}
      />
    </Card>
  </PressableFeedback>
)

const CardWithImageContent = () => (
  <View className="flex-1 items-center justify-center px-5">
    <View className="w-full flex-row gap-4">
      <CommunityCard
        image={`${ASSETS}/demo1.jpg`}
        title="Indie Hackers"
        members="148 members"
        handle="@indiehackers"
        dot="bg-rose-400"
        rippleColor="#fecdd3"
        rippleOpacity={[0, 0.2, 0]}
      />
      <CommunityCard
        image={`${ASSETS}/demo2.jpg`}
        title="AI Builders"
        members="362 members"
        handle="@aibuilders"
        dot="bg-emerald-400"
        rippleColor="#67e8f9"
      />
    </View>
  </View>
)

// --------------------------------------------------

const HighlightContent = () => (
  <View className="flex-1 justify-center gap-4 px-8">
    <PressableFeedback className="rounded-2xl bg-surface px-5 py-4">
      <PressableFeedback.Highlight />
      <Text className="text-base text-foreground">Highlight with the root's scale</Text>
    </PressableFeedback>
    <PressableFeedback className="rounded-2xl bg-surface px-5 py-4" animation={false}>
      <PressableFeedback.Highlight animation={{ opacity: { value: [0, 0.2] } }} />
      <Text className="text-base text-foreground">Highlight only, stronger</Text>
    </PressableFeedback>
    <PressableFeedback className="rounded-2xl bg-surface px-5 py-4" animation={false}>
      <PressableFeedback.Scale animation={{ value: 0.9 }} className="self-start">
        <Text className="text-base text-foreground">Only this label scales</Text>
      </PressableFeedback.Scale>
    </PressableFeedback>
    <PressableFeedback render={<Button variant="secondary" />}>Rendered as a Button</PressableFeedback>
  </View>
)

// --------------------------------------------------

const PRESSABLE_FEEDBACK_VARIANTS: UsageVariant[] = [
  { value: 'background-image-card', label: 'Background image card', Content: BackgroundImageCardContent },
  { value: 'card-with-image', label: 'Card with image', Content: CardWithImageContent },
  { value: 'highlight', label: 'Highlight, Scale and render', Content: HighlightContent },
]

export function PressableFeedbackScreen() {
  return <UsageVariantList data={PRESSABLE_FEEDBACK_VARIANTS} />
}
