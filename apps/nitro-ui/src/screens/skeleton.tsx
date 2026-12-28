// Mirrors example/src/app/(home)/components/skeleton.tsx from the React Native example.
// NitroUI has no Reanimated layout animations: the text example's FadeInLeft uses the
// example's Entering spring, and the skeletons use their built-in fade in.
// `.card__header` aligns its children to the start. Yoga still grows a `flex-1` child of a
// shrink-wrapped row, NitroUI's layout doesn't, so the card's avatar row is `self-stretch`.
import { useState } from 'react'
import { Image, View } from 'nitro-ui-renderer'
import {
  Avatar,
  Card,
  Label,
  Radio,
  RadioGroup,
  Separator,
  Skeleton,
  SkeletonGroup,
  Text,
  type SkeletonAnimation,
} from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { WithStateToggle } from '../components/with-state-toggle'
import { Entering } from '../components/zoom-in'
import { remoteImage } from '../helpers/remote-image'

const AVATARS = 'https://img.heroui.chat/image/avatar?w=400&h=400'

const SkeletonControls = ({
  variant,
  setVariant,
}: {
  variant: SkeletonAnimation
  setVariant: (value: SkeletonAnimation) => void
}) => (
  <View>
    <RadioGroup
      value={variant}
      onValueChange={(value) => setVariant(value as SkeletonAnimation)}
      className="flex-row gap-6"
    >
      <RadioGroup.Item value="shimmer">
        <Radio />
        <Label>
          <Label.Text>Shimmer</Label.Text>
        </Label>
      </RadioGroup.Item>
      <RadioGroup.Item value="pulse">
        <Radio />
        <Label>
          <Label.Text>Pulse</Label.Text>
        </Label>
      </RadioGroup.Item>
      <RadioGroup.Item value="none">
        <Radio />
        <Label>
          <Label.Text>None</Label.Text>
        </Label>
      </RadioGroup.Item>
    </RadioGroup>
    <Separator className="my-6" />
  </View>
)

// ------------------------------------------------------------------------------

const CardSkeletonContent = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [variant, setVariant] = useState<SkeletonAnimation>('shimmer')

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1">
        <View className="flex-1 justify-center">
          <SkeletonGroup isLoading={isLoading} variant={variant} className="h-[360px]">
            <Card className="p-4">
              <Card.Header>
                <View className="flex-row items-center gap-3 mb-4 self-stretch">
                  <SkeletonGroup.Item className="size-10 rounded-full">
                    <Avatar size="sm">
                      <Avatar.Image image={remoteImage(`${AVATARS}&u=4`)} />
                      <Avatar.Fallback />
                    </Avatar>
                  </SkeletonGroup.Item>

                  <View className="flex-1 gap-1.5">
                    {isLoading ? (
                      <>
                        <SkeletonGroup.Item className="h-2.5 w-32 rounded-md" />
                        <SkeletonGroup.Item className="h-2.5 w-24 rounded-md" />
                      </>
                    ) : (
                      <View>
                        <Text className="font-semibold text-foreground">Sarah Mitchell</Text>
                        <Text className="text-sm text-muted">@mitchell</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View className="mb-4">
                  {isLoading ? (
                    <View className="gap-2">
                      <SkeletonGroup.Item className="h-3 w-full rounded-md" />
                      <SkeletonGroup.Item className="h-3 w-2/3 rounded-md" />
                    </View>
                  ) : (
                    <Text className="text-base text-foreground">Bridging the Future</Text>
                  )}
                </View>
              </Card.Header>

              <SkeletonGroup.Item className="h-48 w-full rounded-2xl">
                <View className="h-48 bg-surface-secondary rounded-2xl overflow-hidden">
                  <Image
                    image={remoteImage('https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/docs/robot1.jpeg')}
                    resizeMode="cover"
                    className="h-full w-full"
                  />
                </View>
              </SkeletonGroup.Item>
            </Card>
          </SkeletonGroup>
        </View>
        <SkeletonControls variant={variant} setVariant={setVariant} />
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const ListSkeletonContent = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [variant, setVariant] = useState<SkeletonAnimation>('shimmer')

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1">
        <View className="flex-1 justify-center">
          <View className="h-[175px] gap-3">
            {[1, 2, 3].map((item) => (
              <SkeletonGroup
                key={item}
                isLoading={isLoading}
                isSkeletonOnly
                variant={variant}
                className="flex-row items-center gap-3"
              >
                <SkeletonGroup.Item className="size-12 rounded-xl" />
                <View className="flex-1 gap-1.5">
                  <SkeletonGroup.Item className="h-4 w-full rounded-md" />
                  <SkeletonGroup.Item className="h-3 w-2/3 rounded-md" />
                </View>
              </SkeletonGroup>
            ))}
            {!isLoading ? (
              <View className="flex-1 items-center justify-center">
                <Text className="text-lg text-muted">No Data</Text>
              </View>
            ) : null}
          </View>
        </View>
        <SkeletonControls variant={variant} setVariant={setVariant} />
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const TextSkeletonsContent = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [variant, setVariant] = useState<SkeletonAnimation>('shimmer')

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1">
        <View className="flex-1 justify-center">
          <View className="gap-6 h-[100px]">
            {isLoading ? (
              <Entering key="skeleton" x={-25} opacity={0}>
                <SkeletonGroup isLoading={isLoading} variant={variant} isSkeletonOnly className="gap-2">
                  <SkeletonGroup.Item className="h-4 w-full rounded-md" />
                  <SkeletonGroup.Item className="h-4 w-3/4 rounded-md" />
                  <SkeletonGroup.Item className="h-4 w-1/2 rounded-md" />
                </SkeletonGroup>
              </Entering>
            ) : (
              <Entering key="text" x={-25} opacity={0}>
                <Text className="text-base text-foreground">
                  The new productivity dashboard makes it easy to track daily tasks and goals. You can customize
                  widgets and set smart reminders.
                </Text>
              </Entering>
            )}
          </View>
        </View>
        <SkeletonControls variant={variant} setVariant={setVariant} />
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const CircularSkeletonsContent = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [variant, setVariant] = useState<SkeletonAnimation>('shimmer')

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1">
        <View className="flex-1 justify-center">
          <View className="gap-6">
            <SkeletonGroup
              isLoading={isLoading}
              variant={variant}
              className="flex-row gap-4 items-end justify-center"
            >
              <SkeletonGroup.Item className="size-10 rounded-full">
                <Avatar size="sm">
                  <Avatar.Image image={remoteImage(`${AVATARS}&u=3`)} />
                  <Avatar.Fallback />
                </Avatar>
              </SkeletonGroup.Item>

              <SkeletonGroup.Item className="size-12 rounded-full">
                <Avatar size="md">
                  <Avatar.Image image={remoteImage(`${AVATARS}&u=5`)} />
                  <Avatar.Fallback />
                </Avatar>
              </SkeletonGroup.Item>

              <SkeletonGroup.Item className="size-16 rounded-full">
                <Avatar size="lg">
                  <Avatar.Image image={remoteImage(`${AVATARS}&u=20`)} />
                  <Avatar.Fallback />
                </Avatar>
              </SkeletonGroup.Item>
            </SkeletonGroup>
          </View>
        </View>
        <SkeletonControls variant={variant} setVariant={setVariant} />
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const CustomShimmerConfigContent = () => {
  const [isLoading, setIsLoading] = useState(true)

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1 justify-center">
        <View className="gap-3">
          <Skeleton
            className="h-16 w-full rounded-2xl"
            isLoading={isLoading}
            variant="shimmer"
            animation={{
              shimmer: {
                duration: 2000,
                highlightColor: 'rgba(59, 130, 246, 0.3)',
              },
            }}
          >
            <View className="h-16 bg-blue-500 rounded-2xl items-center justify-center">
              <Text className="text-white">Blue Shimmer</Text>
            </View>
          </Skeleton>

          <Skeleton
            className="h-16 w-full rounded-2xl"
            isLoading={isLoading}
            variant="shimmer"
            animation={{
              shimmer: {
                duration: 1000,
                speed: 2,
                highlightColor: 'rgba(34, 197, 94, 0.3)',
              },
            }}
          >
            <View className="h-16 bg-green-500 rounded-2xl items-center justify-center">
              <Text className="text-white">Fast Green Shimmer</Text>
            </View>
          </Skeleton>
        </View>
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const CustomPulseConfigContent = () => {
  const [isLoading, setIsLoading] = useState(true)

  return (
    <WithStateToggle
      isSelected={isLoading}
      onSelectedChange={setIsLoading}
      label="Loading"
      description="Toggle skeleton loading state"
    >
      <View className="flex-1 justify-center">
        <View className="gap-3">
          <Skeleton
            className="h-16 w-full rounded-2xl bg-purple-500"
            isLoading={isLoading}
            variant="pulse"
            animation={{
              pulse: {
                duration: 500,
                minOpacity: 0.2,
                maxOpacity: 0.8,
              },
            }}
          >
            <View className="h-16 bg-purple-500 rounded-2xl items-center justify-center">
              <Text className="text-white">Fast Pulse</Text>
            </View>
          </Skeleton>

          <Skeleton
            className="h-16 w-full rounded-2xl bg-orange-500"
            isLoading={isLoading}
            variant="pulse"
            animation={{
              pulse: {
                duration: 1000,
                minOpacity: 0.5,
                maxOpacity: 1,
              },
            }}
          >
            <View className="h-16 bg-orange-500 rounded-2xl items-center justify-center">
              <Text className="text-white">Slow Subtle Pulse</Text>
            </View>
          </Skeleton>
        </View>
      </View>
    </WithStateToggle>
  )
}

// ------------------------------------------------------------------------------

const SKELETON_VARIANTS: UsageVariant[] = [
  { value: 'card-skeleton', label: 'Card skeleton', Content: CardSkeletonContent },
  { value: 'list-skeleton', label: 'List skeleton', Content: ListSkeletonContent },
  { value: 'text-skeletons', label: 'Text skeletons', Content: TextSkeletonsContent },
  { value: 'circular-skeletons', label: 'Circular skeletons', Content: CircularSkeletonsContent },
  { value: 'custom-shimmer-config', label: 'Custom shimmer configuration', Content: CustomShimmerConfigContent },
  { value: 'custom-pulse-config', label: 'Custom pulse configuration', Content: CustomPulseConfigContent },
]

export function SkeletonScreen() {
  return <UsageVariantList data={SKELETON_VARIANTS} />
}
