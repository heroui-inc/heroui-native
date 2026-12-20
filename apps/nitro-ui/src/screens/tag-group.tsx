// Mirrors example/src/app/(home)/components/tag-group.tsx from the React Native example.
// Reanimated isn't available: RN's LinearTransition layout animations on tags and chips are dropped.
// RN uses logical spacing (ps/pe); NitroUI does not apply it yet, so these use pl/pr.
import { useMemo, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useCSSVariable } from 'uniwind'
import { Avatar, Chip, Description, FieldError, Label, TagGroup, Text, cn, type TagKey } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { remoteImage } from '../helpers/remote-image'

type CategoriesTagGroupProps = {
  /** Selection mode: single or multiple */
  selectionMode: 'single' | 'multiple'
  /** Controlled selected keys (optional for uncontrolled mode) */
  selectedKeys?: Set<TagKey>
  /** Callback when selection changes (optional for uncontrolled mode) */
  onSelectionChange?: (keys: Set<TagKey>) => void
}

/** RN's `accent-accent-soft-foreground` / `accent-field-foreground` icon color classes. */
const iconColor = (isSelected: boolean) => (isSelected ? 'accent-soft-foreground' : 'field-foreground')

/**
 * Reusable Categories TagGroup with News, Travel, and Gaming tags and icons.
 * Supports both single and multiple selection modes.
 * RN's `aria-label` is dropped: NitroUI has no accessibility props.
 */
const CategoriesTagGroup = ({ selectionMode, selectedKeys, onSelectionChange }: CategoriesTagGroupProps) => (
  <TagGroup selectionMode={selectionMode} selectedKeys={selectedKeys} onSelectionChange={onSelectionChange}>
    <TagGroup.List className="justify-center">
      <TagGroup.Item id="news">
        {({ isSelected }) => (
          <>
            <Icon name="square-article" size={16} color={iconColor(isSelected)} />
            <TagGroup.ItemLabel>News</TagGroup.ItemLabel>
          </>
        )}
      </TagGroup.Item>
      <TagGroup.Item id="travel">
        {({ isSelected }) => (
          <>
            <Icon name="globe" size={14} color={iconColor(isSelected)} />
            <TagGroup.ItemLabel>Travel</TagGroup.ItemLabel>
          </>
        )}
      </TagGroup.Item>
      <TagGroup.Item id="gaming">
        {({ isSelected }) => (
          <>
            <Icon name="rocket" size={14} color={iconColor(isSelected)} />
            <TagGroup.ItemLabel>Gaming</TagGroup.ItemLabel>
          </>
        )}
      </TagGroup.Item>
    </TagGroup.List>
  </TagGroup>
)

const BasicContent = () => (
  <View className="flex-1 px-5 items-center justify-center">
    <View className="w-full">
      <CategoriesTagGroup selectionMode="single" />
    </View>
  </View>
)

const VariantsContent = () => (
  <View className="flex-1 px-5 items-center justify-center gap-6">
    <View className="w-full gap-2">
      <Text className="text-sm text-muted text-center">Default</Text>
      <TagGroup selectionMode="single" variant="default">
        <TagGroup.List className="justify-center">
          <TagGroup.Item id="news">News</TagGroup.Item>
          <TagGroup.Item id="travel">Travel</TagGroup.Item>
          <TagGroup.Item id="gaming">Gaming</TagGroup.Item>
        </TagGroup.List>
      </TagGroup>
    </View>
    <View className="w-full gap-2">
      <Text className="text-sm text-muted text-center">Surface</Text>
      <TagGroup selectionMode="single" variant="surface">
        <TagGroup.List className="justify-center">
          <TagGroup.Item id="news">News</TagGroup.Item>
          <TagGroup.Item id="travel">Travel</TagGroup.Item>
          <TagGroup.Item id="gaming">Gaming</TagGroup.Item>
        </TagGroup.List>
      </TagGroup>
    </View>
  </View>
)

const SIZES = ['sm', 'md', 'lg'] as const

const SizesContent = () => (
  <View className="flex-1 px-5 items-center justify-center gap-6">
    {SIZES.map((size) => (
      <View key={size} className="w-full gap-2">
        <Text className="text-sm text-muted text-center">{size}</Text>
        <TagGroup selectionMode="single" size={size}>
          <TagGroup.List className="justify-center">
            <TagGroup.Item id="news">News</TagGroup.Item>
            <TagGroup.Item id="travel">Travel</TagGroup.Item>
            <TagGroup.Item id="gaming">Gaming</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
    ))}
  </View>
)

const SelectionContent = ({ selectionMode, initial }: { selectionMode: 'single' | 'multiple'; initial: TagKey[] }) => {
  const [selected, setSelected] = useState<Set<TagKey>>(() => new Set(initial))
  const selectedLabel = Array.from(selected).join(', ') || 'None'

  return (
    <View className="flex-1 px-5 items-center justify-center gap-4">
      <View className="w-full">
        <CategoriesTagGroup selectionMode={selectionMode} selectedKeys={selected} onSelectionChange={setSelected} />
      </View>
      <Text className="text-sm text-muted">{`Selected: ${selectedLabel}`}</Text>
    </View>
  )
}

const SingleSelectionContent = () => <SelectionContent selectionMode="single" initial={['news']} />

const MultipleSelectionContent = () => <SelectionContent selectionMode="multiple" initial={['news', 'travel']} />

const DISABLED_KEYS = new Set<TagKey>(['travel', 'gaming'])

const DisabledContent = () => (
  <View className="flex-1 px-5 items-center justify-center gap-6">
    <View className="w-full gap-2">
      <Text className="text-sm text-muted text-center">Individual disabled</Text>
      <TagGroup selectionMode="single">
        <TagGroup.List className="justify-center">
          <TagGroup.Item id="news">News</TagGroup.Item>
          <TagGroup.Item id="travel" isDisabled>
            Travel
          </TagGroup.Item>
          <TagGroup.Item id="gaming">Gaming</TagGroup.Item>
        </TagGroup.List>
      </TagGroup>
    </View>
    <View className="w-full gap-2">
      <Text className="text-sm text-muted text-center">Disabled keys</Text>
      <TagGroup selectionMode="single" disabledKeys={DISABLED_KEYS}>
        <TagGroup.List className="justify-center">
          <TagGroup.Item id="news">News</TagGroup.Item>
          <TagGroup.Item id="travel">Travel</TagGroup.Item>
          <TagGroup.Item id="gaming">Gaming</TagGroup.Item>
        </TagGroup.List>
      </TagGroup>
    </View>
  </View>
)

const WithErrorMessageContent = () => {
  const [selected, setSelected] = useState<Set<TagKey>>(() => new Set())
  const isInvalid = useMemo(() => Array.from(selected).length === 0, [selected])
  const selectedLabel = Array.from(selected).join(', ')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <TagGroup selectedKeys={selected} selectionMode="multiple" onSelectionChange={setSelected} isInvalid={isInvalid}>
        <Label isInvalid={false}>Amenities</Label>
        <TagGroup.List>
          <TagGroup.Item id="laundry">Laundry</TagGroup.Item>
          <TagGroup.Item id="fitness">Fitness center</TagGroup.Item>
          <TagGroup.Item id="parking">Parking</TagGroup.Item>
          <TagGroup.Item id="pool">Swimming pool</TagGroup.Item>
          <TagGroup.Item id="breakfast">Breakfast</TagGroup.Item>
        </TagGroup.List>
        <Description hideOnInvalid>{`Selected: ${selectedLabel}`}</Description>
        <FieldError>Please select at least one category</FieldError>
      </TagGroup>
    </View>
  )
}

type TagItem = { id: string; name: string }

const EmptyState = ({ children }: { children: string }) => <Text className="text-sm text-muted p-1">{children}</Text>

const WithRemoveButtonFullContent = () => {
  const [tags, setTags] = useState<TagItem[]>([
    { id: 'news', name: 'News' },
    { id: 'travel', name: 'Travel' },
    { id: 'gaming', name: 'Gaming' },
  ])
  const [frameworks, setFrameworks] = useState<TagItem[]>([
    { id: 'react', name: 'React' },
    { id: 'vue', name: 'Vue' },
    { id: 'angular', name: 'Angular' },
    { id: 'svelte', name: 'Svelte' },
  ])
  const [background, accentForeground] = useCSSVariable(['--color-background', '--color-accent-foreground'])

  const onRemoveTags = (keys: Set<TagKey>) => {
    setTags((prev) => prev.filter((tag) => !keys.has(tag.id)))
  }

  const onRemoveFrameworks = (keys: Set<TagKey>) => {
    setFrameworks((prev) => prev.filter((framework) => !keys.has(framework.id)))
  }

  return (
    <View className="flex-1 px-5 justify-center gap-8">
      <TagGroup selectionMode="single" onRemove={onRemoveTags}>
        <Label>Default Remove Button</Label>
        <TagGroup.List renderEmptyState={() => <EmptyState>No categories found</EmptyState>}>
          {tags.map((tag) => (
            <TagGroup.Item key={tag.id} id={tag.id}>
              <TagGroup.ItemLabel>{tag.name}</TagGroup.ItemLabel>
              <TagGroup.ItemRemoveButton />
            </TagGroup.Item>
          ))}
        </TagGroup.List>
        <Description>Tap the X to remove tags</Description>
      </TagGroup>

      <TagGroup selectionMode="single" onRemove={onRemoveFrameworks}>
        <Label>Custom Remove Button</Label>
        <TagGroup.List renderEmptyState={() => <EmptyState>No frameworks found</EmptyState>}>
          {frameworks.map((fw) => (
            <TagGroup.Item key={fw.id} id={fw.id}>
              {({ isSelected }) => {
                const color = isSelected ? accentForeground : background
                return (
                  <>
                    <TagGroup.ItemLabel>{fw.name}</TagGroup.ItemLabel>
                    <TagGroup.ItemRemoveButton
                      className={cn('p-0.5 bg-muted', isSelected && 'bg-accent-soft-foreground')}
                      iconProps={{ color: typeof color === 'string' ? color : undefined }}
                    />
                  </>
                )
              }}
            </TagGroup.Item>
          ))}
        </TagGroup.List>
        <Description>Custom remove button styles</Description>
      </TagGroup>
    </View>
  )
}

type User = {
  id: string
  name: string
  avatar: string
  fallback: string
}

const AVATARS = 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars'

const INITIAL_USERS: User[] = [
  { avatar: `${AVATARS}/blue.jpg`, fallback: 'F', id: 'fred', name: 'Fred' },
  { avatar: `${AVATARS}/green.jpg`, fallback: 'M', id: 'michael', name: 'Michael' },
  { avatar: `${AVATARS}/purple.jpg`, fallback: 'J', id: 'jane', name: 'Jane' },
  { avatar: `${AVATARS}/red.jpg`, fallback: 'A', id: 'alice', name: 'Alice' },
  { avatar: `${AVATARS}/orange.jpg`, fallback: 'B', id: 'bob', name: 'Bob' },
]

/** RN's Avatar also takes `alt`; NitroUI's has no accessibility props. */
const UserAvatar = ({ user }: { user: User }) => (
  <Avatar size="sm" className="size-4">
    <Avatar.Image image={remoteImage(user.avatar)} />
    <Avatar.Fallback textProps={{ className: 'text-xs' }}>{user.fallback}</Avatar.Fallback>
  </Avatar>
)

const WithAvatarAndRemoveButtonContent = () => {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS)
  const [selectedKeys, setSelectedKeys] = useState<Set<TagKey>>(() => new Set(['fred', 'michael']))

  const onRemove = (keys: Set<TagKey>) => {
    setUsers((prev) => prev.filter((user) => !keys.has(user.id)))
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      keys.forEach((k) => next.delete(k))
      return next
    })
  }

  return (
    <View className="flex-1 px-5 justify-center gap-8">
      <TagGroup selectedKeys={selectedKeys} selectionMode="multiple" onRemove={onRemove} onSelectionChange={setSelectedKeys}>
        <Label>Team Members</Label>
        <TagGroup.List renderEmptyState={() => <EmptyState>No team members</EmptyState>}>
          {users.map((user) => (
            <TagGroup.Item key={user.id} id={user.id} className="pl-1.5 pr-2">
              <UserAvatar user={user} />
              <TagGroup.ItemLabel>{user.name}</TagGroup.ItemLabel>
              <TagGroup.ItemRemoveButton />
            </TagGroup.Item>
          ))}
        </TagGroup.List>
        <Description>Select team members for your project</Description>
      </TagGroup>

      {Array.from(selectedKeys).length > 0 && (
        <View className="gap-2">
          <Text className="text-sm font-medium text-muted">Selected:</Text>
          <View className="flex-row flex-wrap gap-2">
            {Array.from(selectedKeys).map((key) => {
              const user = users.find((u) => u.id === key)

              if (!user) return null

              return (
                <Chip key={`${user.id}-selected`} variant="secondary" color="success" className="pl-1.5 pr-2">
                  <UserAvatar user={user} />
                  <Chip.Label>{user.name}</Chip.Label>
                </Chip>
              )
            })}
          </View>
        </View>
      )}
    </View>
  )
}

const TAG_GROUP_VARIANTS: UsageVariant[] = [
  { value: 'basic', label: 'Basic', Content: BasicContent },
  { value: 'variants', label: 'Variants', Content: VariantsContent },
  { value: 'sizes', label: 'Sizes', Content: SizesContent },
  { value: 'single-selection', label: 'Single selection', Content: SingleSelectionContent },
  { value: 'multiple-selection', label: 'Multiple selection', Content: MultipleSelectionContent },
  { value: 'disabled', label: 'Disabled', Content: DisabledContent },
  { value: 'with-error-message', label: 'With error message', Content: WithErrorMessageContent },
  { value: 'with-remove-button-full', label: 'With remove button', Content: WithRemoveButtonFullContent },
  { value: 'with-avatar-and-remove-button', label: 'With avatar and remove button', Content: WithAvatarAndRemoveButtonContent },
]

export function TagGroupScreen() {
  return <UsageVariantList data={TAG_GROUP_VARIANTS} />
}
