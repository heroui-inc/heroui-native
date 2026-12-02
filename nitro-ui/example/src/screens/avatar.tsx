// Mirrors example/src/app/(home)/components/avatar.tsx from the React Native example.
// NitroUI's Avatar.Image takes `image` (an ImageLoader) instead of RN's `source`.
// RN uses logical spacing (-ms-4, inset-e); NitroUI does not apply it yet, so these use -ml/right.
import { View } from 'nitro-ui-renderer'
import { Avatar, Text, cn, type AvatarColor } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { remoteImage, sizedRemoteImage } from '../helpers/remote-image'

const AVATARS = 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars'
const COLORS: { color: AvatarColor; initials: string }[] = [
  { color: 'accent', initials: 'AC' },
  { color: 'default', initials: 'DF' },
  { color: 'success', initials: 'SC' },
  { color: 'warning', initials: 'WR' },
  { color: 'danger', initials: 'DG' },
]

const SizesContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center justify-center gap-4">
      <Avatar size="sm">
        <Avatar.Image image={remoteImage(`${AVATARS}/blue.jpg`)} />
        <Avatar.Fallback />
      </Avatar>
      <Avatar size="md">
        <Avatar.Image image={remoteImage(`${AVATARS}/purple.jpg`)} />
        <Avatar.Fallback>MD</Avatar.Fallback>
      </Avatar>
      <Avatar size="lg">
        <Avatar.Image image={remoteImage(`${AVATARS}/red.jpg`)} />
        <Avatar.Fallback>LG</Avatar.Fallback>
      </Avatar>
    </View>
  </View>
)

/** RN repeats this layout for the default/soft variants, with initials or the default icon. */
const fallbackRow = (variant: 'default' | 'soft', withText: boolean) => () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center justify-center gap-3">
      {COLORS.map(({ color, initials }) => (
        <Avatar key={color} variant={variant} color={color}>
          <Avatar.Image image={undefined} />
          <Avatar.Fallback>{withText ? initials : undefined}</Avatar.Fallback>
        </Avatar>
      ))}
    </View>
  </View>
)

const CustomFallbackContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center justify-center gap-4">
      <Avatar>
        <Avatar.Fallback>
          <Icon name="star-fill" size={20} color="warning" />
        </Avatar.Fallback>
      </Avatar>
      <Avatar>
        <Avatar.Fallback>
          <View
            className="flex-1 w-full h-full items-center justify-center"
            style={{
              background: { type: 'linear-gradient', colors: ['#ec4899', '#a855f7'], start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
            }}
          >
            <Text className="text-white font-medium">GB</Text>
          </View>
        </Avatar.Fallback>
      </Avatar>
      <Avatar>
        <Avatar.Fallback>
          <Icon name="person-fill" size={20} color="muted" />
        </Avatar.Fallback>
      </Avatar>
    </View>
  </View>
)

const GROUP = [
  { id: 1, image: `${AVATARS}/blue.jpg`, name: 'John Doe' },
  { id: 2, image: `${AVATARS}/green.jpg`, name: 'Kate Wilson' },
  { id: 3, image: `${AVATARS}/purple.jpg`, name: 'Emily Chen' },
  { id: 4, image: `${AVATARS}/orange.jpg`, name: 'Michael Brown' },
]

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')

const GroupMember = ({ user, first }: { user: (typeof GROUP)[number]; first: boolean }) => (
  <Avatar className={cn('border-background border-2', !first && '-ml-4')}>
    <Avatar.Image image={remoteImage(user.image)} />
    <Avatar.Fallback classNames={{ container: 'bg-warning', text: 'text-warning-foreground' }}>
      {initials(user.name)}
    </Avatar.Fallback>
  </Avatar>
)

const AvatarGroupContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row mb-6">
      {GROUP.map((user, index) => (
        <GroupMember key={user.id} user={user} first={index === 0} />
      ))}
    </View>
    <View className="flex-row">
      {GROUP.slice(0, 3).map((user, index) => (
        <GroupMember key={user.id} user={user} first={index === 0} />
      ))}
      <Avatar className="border-background border-2 -ml-4">
        <Avatar.Fallback>+2</Avatar.Fallback>
      </Avatar>
    </View>
  </View>
)

const CHAT_AVATAR = 'https://img.heroui.chat/image/avatar?w=400&h=400'

const CustomStylesContent = () => (
  <View className="px-5 items-center">
    <View className="flex-row items-center justify-center gap-4">
      <Avatar className="h-16 w-16">
        <Avatar.Image image={sizedRemoteImage(`${CHAT_AVATAR}&u=3`, 64)} />
        <Avatar.Fallback>XL</Avatar.Fallback>
      </Avatar>
      <Avatar className="rounded-lg">
        <Avatar.Image image={sizedRemoteImage(`${CHAT_AVATAR}&u=5`, 48)} />
        <Avatar.Fallback className="rounded-lg">SQ</Avatar.Fallback>
      </Avatar>
      <Avatar className="p-[2.5px]" size="lg">
        <View
          className="absolute inset-0"
          style={{ background: { type: 'linear-gradient', colors: ['#ec4899', '#f59e0b'], start: { x: 0, y: 0 }, end: { x: 1, y: 0 } } }}
        />
        <Avatar.Image
          className="border-[0.5px] border-background rounded-full"
          image={sizedRemoteImage(`${CHAT_AVATAR}&u=20`, 64)}
        />
        <Avatar.Fallback className="border-none">GB</Avatar.Fallback>
      </Avatar>
      <View className="relative">
        <Avatar size="lg">
          <Avatar.Image image={sizedRemoteImage(`${CHAT_AVATAR}&u=23`, 64)} />
          <Avatar.Fallback>ON</Avatar.Fallback>
        </Avatar>
        <View className="absolute bottom-0.5 right-0.5 size-3.5 rounded-full bg-green-500 border border-background" />
      </View>
    </View>
  </View>
)

const AVATAR_VARIANTS: UsageVariant[] = [
  { value: 'sizes', label: 'Sizes', Content: SizesContent },
  { value: 'default-text-fallback', label: 'Default text fallback', Content: fallbackRow('default', true) },
  { value: 'soft-text-fallback', label: 'Soft text fallback', Content: fallbackRow('soft', true) },
  { value: 'default-icon-fallback', label: 'Default icon fallback', Content: fallbackRow('default', false) },
  { value: 'soft-icon-fallback', label: 'Soft icon fallback', Content: fallbackRow('soft', false) },
  { value: 'custom-fallback', label: 'Custom fallback', Content: CustomFallbackContent },
  { value: 'avatar-group', label: 'Avatar group', Content: AvatarGroupContent },
  { value: 'custom-styles', label: 'Custom styles', Content: CustomStylesContent },
]

export function AvatarScreen() {
  return <UsageVariantList data={AVATAR_VARIANTS} />
}
