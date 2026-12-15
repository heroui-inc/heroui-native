import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import {
  Avatar,
  Chip,
  cn,
  Description,
  FieldError,
  Label,
  TagGroup,
  useThemeColor,
} from 'heroui-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { AppText } from '../../../components/app-text';
import type { UsageVariant } from '../../../components/component-presentation/types';
import { UsageVariantFlatList } from '../../../components/component-presentation/usage-variant-flatlist';
import { GlobeIcon } from '../../../components/icons/globe';
import { RocketIcon } from '../../../components/icons/rocket';
import { SquareArticleIcon } from '../../../components/icons/square-article';

const AnimatedTagGroupItem = Animated.createAnimatedComponent(TagGroup.Item);
const AnimatedChip = Animated.createAnimatedComponent(Chip);

// ------------------------------------------------------------------------------

/** Tag values shown as disabled in the Disabled example. */
// eslint-disable-next-line lingui/no-unlocalized-strings -- These tag values identify data.
const DISABLED_TAGS = ['travel', 'gaming'];

type CategoriesTagGroupProps = (
  | {
      /** One tag at a time */
      selectionMode: 'single';
      /** Controlled selected tag (optional for uncontrolled mode) */
      value?: string;
      /** Called when the selected tag changes */
      onValueChange?: (value: string | undefined) => void;
    }
  | {
      /** Any number of tags */
      selectionMode: 'multiple';
      /** Controlled selected tags (optional for uncontrolled mode) */
      value?: string[];
      /** Called when the selected tags change */
      onValueChange?: (value: string[]) => void;
    }
) & {
  /** Accessible label for the tag group */
  ariaLabel?: string;
};

/**
 * Reusable Categories TagGroup with News, Travel, and Gaming tags and icons.
 * Supports both single and multiple selection modes.
 */
const CategoriesTagGroup: React.FC<CategoriesTagGroupProps> = ({
  ariaLabel,
  ...selection
}) => {
  const { t } = useLingui();

  const getColorClassName = (isSelected: boolean) => {
    return cn(
      isSelected ? 'accent-accent-soft-foreground' : 'accent-field-foreground'
    );
  };

  return (
    <TagGroup aria-label={ariaLabel ?? t`Categories`} {...selection}>
      <TagGroup.List className="justify-center">
        <TagGroup.Item value="news">
          {({ isSelected }) => (
            <>
              <SquareArticleIcon
                size={16}
                colorClassName={getColorClassName(isSelected)}
              />
              <TagGroup.ItemLabel>{t`News`}</TagGroup.ItemLabel>
            </>
          )}
        </TagGroup.Item>
        <TagGroup.Item value="travel">
          {({ isSelected }) => (
            <>
              <GlobeIcon
                size={14}
                colorClassName={getColorClassName(isSelected)}
              />
              <TagGroup.ItemLabel>{t`Travel`}</TagGroup.ItemLabel>
            </>
          )}
        </TagGroup.Item>
        <TagGroup.Item value="gaming">
          {({ isSelected }) => (
            <>
              <RocketIcon
                size={14}
                colorClassName={getColorClassName(isSelected)}
              />
              <TagGroup.ItemLabel>{t`Gaming`}</TagGroup.ItemLabel>
            </>
          )}
        </TagGroup.Item>
      </TagGroup.List>
    </TagGroup>
  );
};

// ------------------------------------------------------------------------------

const BasicContent = () => {
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="w-full">
        <CategoriesTagGroup selectionMode="single" />
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------

const VariantsContent = () => {
  const { t } = useLingui();

  return (
    <View className="flex-1 px-5 items-center justify-center gap-6">
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">{t`Default`}</AppText>
        <TagGroup selectionMode="single" variant="default">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">{t`Surface`}</AppText>
        <TagGroup selectionMode="single" variant="surface">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------

const SizesContent = () => {
  const { t } = useLingui();

  return (
    <View className="flex-1 px-5 items-center justify-center gap-6">
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">sm</AppText>
        <TagGroup selectionMode="single" size="sm">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">md</AppText>
        <TagGroup selectionMode="single" size="md">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">lg</AppText>
        <TagGroup selectionMode="single" size="lg">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------

const SingleSelectionContent = () => {
  const { t } = useLingui();
  const [selected, setSelected] = useState<string | undefined>('news');

  const selectedLabel = selected ?? t`None`;

  return (
    <View className="flex-1 px-5 items-center justify-center gap-4">
      <View className="w-full">
        <CategoriesTagGroup
          selectionMode="single"
          value={selected}
          onValueChange={setSelected}
        />
      </View>
      <AppText className="text-sm text-muted">
        {t`Selected: ${selectedLabel}`}
      </AppText>
    </View>
  );
};

// ------------------------------------------------------------------------------

const MultipleSelectionContent = () => {
  const { t } = useLingui();
  const [selected, setSelected] = useState<string[]>(['news', 'travel']);

  const selectedLabel = selected.join(', ') || t`None`;

  return (
    <View className="flex-1 px-5 items-center justify-center gap-4">
      <View className="w-full">
        <CategoriesTagGroup
          selectionMode="multiple"
          value={selected}
          onValueChange={setSelected}
        />
      </View>
      <AppText className="text-sm text-muted">
        {t`Selected: ${selectedLabel}`}
      </AppText>
    </View>
  );
};

// ------------------------------------------------------------------------------

const DisabledContent = () => {
  const { t } = useLingui();

  return (
    <View className="flex-1 px-5 items-center justify-center gap-6">
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">
          {t`Individual disabled`}
        </AppText>
        <TagGroup selectionMode="single">
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel" isDisabled>
              {t`Travel`}
            </TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
      <View className="w-full gap-2">
        <AppText className="text-sm text-muted text-center">
          {t`Disabled keys`}
        </AppText>
        <TagGroup selectionMode="single" disabledValues={DISABLED_TAGS}>
          <TagGroup.List className="justify-center">
            <TagGroup.Item value="news">{t`News`}</TagGroup.Item>
            <TagGroup.Item value="travel">{t`Travel`}</TagGroup.Item>
            <TagGroup.Item value="gaming">{t`Gaming`}</TagGroup.Item>
          </TagGroup.List>
        </TagGroup>
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------

const WithErrorMessageContent = () => {
  const { t } = useLingui();
  const [selected, setSelected] = useState<string[]>([]);

  const isInvalid = useMemo(() => selected.length === 0, [selected]);

  const selectedLabel = selected.join(', ');

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <TagGroup
        selectionMode="multiple"
        value={selected}
        onValueChange={setSelected}
        isInvalid={isInvalid}
      >
        <Label isInvalid={false}>{t`Amenities`}</Label>
        <TagGroup.List>
          <TagGroup.Item value="laundry">{t`Laundry`}</TagGroup.Item>
          <TagGroup.Item value="fitness">{t`Fitness center`}</TagGroup.Item>
          <TagGroup.Item value="parking">{t`Parking`}</TagGroup.Item>
          <TagGroup.Item value="pool">{t`Swimming pool`}</TagGroup.Item>
          <TagGroup.Item value="breakfast">{t`Breakfast`}</TagGroup.Item>
        </TagGroup.List>
        <Description hideOnInvalid>{t`Selected: ${selectedLabel}`}</Description>
        <FieldError>{t`Please select at least one category`}</FieldError>
      </TagGroup>
    </View>
  );
};

// ------------------------------------------------------------------------------

type TagItem = { id: string; name: string };

const WithRemoveButtonFullContent = () => {
  const { t } = useLingui();
  const [tags, setTags] = useState<TagItem[]>([
    { id: 'news', name: 'News' },
    { id: 'travel', name: 'Travel' },
    { id: 'gaming', name: 'Gaming' },
  ]);

  const [frameworks, setFrameworks] = useState<TagItem[]>([
    { id: 'react', name: 'React' },
    { id: 'vue', name: 'Vue' },
    { id: 'angular', name: 'Angular' },
    { id: 'svelte', name: 'Svelte' },
  ]);

  const themeColorBackground = useThemeColor('background');
  const themeColorAccentForeground = useThemeColor('accent-foreground');

  const onRemoveTags = (value: string) => {
    setTags((prev) => prev.filter((tag) => tag.id !== value));
  };

  const onRemoveFrameworks = (value: string) => {
    setFrameworks((prev) => prev.filter((framework) => framework.id !== value));
  };

  return (
    <View className="flex-1 px-5 justify-center gap-8">
      <TagGroup selectionMode="single" onRemove={onRemoveTags}>
        <Label>{t`Default Remove Button`}</Label>
        <TagGroup.List
          renderEmptyState={() => (
            <AppText className="text-sm text-muted p-1">
              {t`No categories found`}
            </AppText>
          )}
        >
          {tags.map((tag) => (
            <AnimatedTagGroupItem
              key={tag.id}
              value={tag.id}
              layout={LinearTransition.springify()}
            >
              <TagGroup.ItemLabel>{tag.name}</TagGroup.ItemLabel>
              <TagGroup.ItemRemoveButton />
            </AnimatedTagGroupItem>
          ))}
        </TagGroup.List>
        <Description>{t`Tap the X to remove tags`}</Description>
      </TagGroup>

      <TagGroup selectionMode="single" onRemove={onRemoveFrameworks}>
        <Label>{t`Custom Remove Button`}</Label>
        <TagGroup.List
          renderEmptyState={() => (
            <AppText className="text-sm text-muted p-1">
              {t`No frameworks found`}
            </AppText>
          )}
        >
          {frameworks.map((framework) => (
            <AnimatedTagGroupItem
              key={framework.id}
              value={framework.id}
              layout={LinearTransition.springify()}
            >
              {({ isSelected }) => (
                <>
                  <TagGroup.ItemLabel>{framework.name}</TagGroup.ItemLabel>
                  <TagGroup.ItemRemoveButton
                    className={cn(
                      'p-0.5 bg-muted',
                      isSelected && 'bg-accent-soft-foreground'
                    )}
                    iconProps={{
                      color: isSelected
                        ? themeColorAccentForeground
                        : themeColorBackground,
                    }}
                  />
                </>
              )}
            </AnimatedTagGroupItem>
          ))}
        </TagGroup.List>
        <Description>{t`Custom remove button styles`}</Description>
      </TagGroup>
    </View>
  );
};

// ------------------------------------------------------------------------------

type User = {
  id: string;
  name: string;
  avatar: string;
  fallback: string;
};

const INITIAL_USERS: User[] = [
  {
    avatar:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars/blue.jpg',
    fallback: 'F',
    id: 'fred',
    name: 'Fred',
  },
  {
    avatar:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars/green.jpg',
    fallback: 'M',
    id: 'michael',
    name: 'Michael',
  },
  {
    avatar:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars/purple.jpg',
    fallback: 'J',
    id: 'jane',
    name: 'Jane',
  },
  {
    avatar:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars/red.jpg',
    fallback: 'A',
    id: 'alice',
    name: 'Alice',
  },
  {
    avatar:
      'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/avatars/orange.jpg',
    fallback: 'B',
    id: 'bob',
    name: 'Bob',
  },
];

const WithAvatarAndRemoveButtonContent = () => {
  const { t } = useLingui();
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [selected, setSelected] = useState<string[]>(['fred', 'michael']);

  const onRemove = (value: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== value));
    setSelected((prev) => prev.filter((id) => id !== value));
  };

  return (
    <View className="flex-1 px-5 justify-center gap-8">
      <TagGroup
        selectionMode="multiple"
        value={selected}
        onValueChange={setSelected}
        onRemove={onRemove}
      >
        <Label>{t`Team Members`}</Label>
        <TagGroup.List
          items={users}
          renderItem={({ item: user }) => (
            <AnimatedTagGroupItem
              value={user.id}
              className="ps-1.5 pe-2"
              layout={LinearTransition.springify()}
            >
              <Avatar size="sm" alt={user.name} className="size-4">
                <Avatar.Image source={{ uri: user.avatar }} />
                <Avatar.Fallback>
                  <AppText className="text-xs">{user.fallback}</AppText>
                </Avatar.Fallback>
              </Avatar>
              <TagGroup.ItemLabel>{user.name}</TagGroup.ItemLabel>
              <TagGroup.ItemRemoveButton />
            </AnimatedTagGroupItem>
          )}
          renderEmptyState={() => (
            <AppText className="text-sm text-muted p-1">
              {t`No team members`}
            </AppText>
          )}
        />
        <Description>{t`Select team members for your project`}</Description>
      </TagGroup>

      {selected.length > 0 && (
        <View className="gap-2">
          <AppText className="text-sm font-medium text-muted">
            {t`Selected:`}
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            {selected.map((id) => {
              const user = users.find((candidate) => candidate.id === id);

              if (!user) return null;

              return (
                <AnimatedChip
                  key={`${user.id}-selected`}
                  variant="secondary"
                  color="success"
                  className="ps-1.5 pe-2"
                  layout={LinearTransition.springify()}
                >
                  <Avatar size="sm" alt={user.name} className="size-4">
                    <Avatar.Image source={{ uri: user.avatar }} />
                    <Avatar.Fallback>
                      <AppText className="text-xs">{user.fallback}</AppText>
                    </Avatar.Fallback>
                  </Avatar>
                  <Chip.Label>{user.name}</Chip.Label>
                </AnimatedChip>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------

const TAG_GROUP_VARIANTS: UsageVariant[] = [
  {
    value: 'basic',
    label: msg`Basic`,
    content: <BasicContent />,
  },
  {
    value: 'variants',
    label: msg`Variants`,
    content: <VariantsContent />,
  },
  {
    value: 'sizes',
    label: msg`Sizes`,
    content: <SizesContent />,
  },
  {
    value: 'single-selection',
    label: msg`Single selection`,
    content: <SingleSelectionContent />,
  },
  {
    value: 'multiple-selection',
    label: msg`Multiple selection`,
    content: <MultipleSelectionContent />,
  },
  {
    value: 'disabled',
    label: msg`Disabled`,
    content: <DisabledContent />,
  },
  {
    value: 'with-error-message',
    label: msg`With error message`,
    content: <WithErrorMessageContent />,
  },
  {
    value: 'with-remove-button-full',
    label: msg`With remove button`,
    content: <WithRemoveButtonFullContent />,
  },
  {
    value: 'with-avatar-and-remove-button',
    label: msg`With avatar and remove button`,
    content: <WithAvatarAndRemoveButtonContent />,
  },
];

export default function TagGroupScreen() {
  return <UsageVariantFlatList data={TAG_GROUP_VARIANTS} />;
}
