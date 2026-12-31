import { Ionicons } from '@expo/vector-icons';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import {
  Checkbox,
  CheckboxGroup,
  cn,
  Description,
  FieldError,
  Label,
  Separator,
  Surface,
} from 'heroui-native';
import React from 'react';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';
import { AppText } from '../../../components/app-text';
import type { UsageVariant } from '../../../components/component-presentation/types';
import { UsageVariantFlatList } from '../../../components/component-presentation/usage-variant-flatlist';

const StyledIonicons = withUniwind(Ionicons);

const BasicCheckboxGroupContent = () => {
  const { t } = useLingui();
  const [channels, setChannels] = React.useState(['email']);

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full">
        <CheckboxGroup
          value={channels}
          onValueChange={setChannels}
          variant="secondary"
        >
          <CheckboxGroup.Item value="email">
            <View className="flex-1">
              <Label>
                <Label.Text maxFontSizeMultiplier={1.4}>
                  {t`Email Notifications`}
                </Label.Text>
              </Label>
              <Description maxFontSizeMultiplier={1.4}>
                {t`Get updates via email`}
              </Description>
            </View>
            <Checkbox />
          </CheckboxGroup.Item>
          <Separator className="my-1" />
          <CheckboxGroup.Item value="push">
            <View className="flex-1">
              <Label>
                <Label.Text maxFontSizeMultiplier={1.4}>
                  {t`Push Notifications`}
                </Label.Text>
              </Label>
              <Description maxFontSizeMultiplier={1.4}>
                {t`Get instant push alerts`}
              </Description>
            </View>
            <Checkbox />
          </CheckboxGroup.Item>
          <Separator className="my-1" />
          <CheckboxGroup.Item value="digest">
            <View className="flex-1">
              <Label>
                <Label.Text maxFontSizeMultiplier={1.4}>{t`Weekly`}</Label.Text>
              </Label>
              <Description maxFontSizeMultiplier={1.4}>
                {t`Weekly digest every Monday morning`}
              </Description>
            </View>
            <Checkbox />
          </CheckboxGroup.Item>
        </CheckboxGroup>
      </Surface>
    </View>
  );
};

// ------------------------------------------------------------------------------

const CardOptionsContent = () => {
  const { t } = useLingui();
  const [selected, setSelected] = React.useState(['insurance']);

  const addOns = [
    { value: 'gift', label: t`Gift wrapping`, price: '$4.99' },
    { value: 'insurance', label: t`Shipping insurance`, price: '$2.99' },
    { value: 'priority', label: t`Priority support`, price: '$9.99' },
  ];

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <CheckboxGroup
        value={selected}
        onValueChange={setSelected}
        variant="secondary"
        className="w-full"
      >
        {addOns.map((addOn) => (
          <CheckboxGroup.Item
            key={addOn.value}
            value={addOn.value}
            className="p-4 rounded-2xl bg-surface/0 data-[selected=true]:bg-surface data-[pressed=true]:opacity-80"
          >
            <Checkbox />
            <Label className="flex-1">
              <Label.Text maxFontSizeMultiplier={1.4}>{addOn.label}</Label.Text>
            </Label>
            <AppText
              className="text-foreground font-semibold"
              maxFontSizeMultiplier={1.4}
            >
              {addOn.price}
            </AppText>
          </CheckboxGroup.Item>
        ))}
      </CheckboxGroup>
    </View>
  );
};

// ------------------------------------------------------------------------------

const MAX_TOPICS = 2;

const SelectionLimitContent = () => {
  const { t } = useLingui();
  const [topics, setTopics] = React.useState(['news']);
  const count = topics.length;
  const isLimitReached = count >= MAX_TOPICS;

  const options = [
    { value: 'news', label: t`News` },
    { value: 'travel', label: t`Travel` },
    { value: 'gaming', label: t`Gaming` },
    { value: 'shopping', label: t`Shopping` },
  ];

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full gap-6">
        <View>
          <AppText
            className="text-foreground font-semibold text-base"
            maxFontSizeMultiplier={1.4}
          >
            {t`Pick up to ${MAX_TOPICS} topics`}
          </AppText>
          <AppText className="text-muted text-sm" maxFontSizeMultiplier={1.4}>
            {t`${count} of ${MAX_TOPICS} selected`}
          </AppText>
        </View>
        <CheckboxGroup
          value={topics}
          onValueChange={setTopics}
          variant="secondary"
          className="gap-5"
        >
          {options.map((option) => (
            <CheckboxGroup.Item
              key={option.value}
              value={option.value}
              // Selected options stay enabled, so a choice can be changed
              isDisabled={isLimitReached && !topics.includes(option.value)}
            >
              {option.label}
            </CheckboxGroup.Item>
          ))}
        </CheckboxGroup>
      </Surface>
    </View>
  );
};

// ------------------------------------------------------------------------------

interface ChannelItemProps {
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  description: string;
  isDisabled?: boolean;
  /** Shown on the checkbox only: the text of the row stays calm */
  isInvalid: boolean;
}

const ChannelItem = ({
  value,
  icon,
  label,
  description,
  isDisabled,
  isInvalid,
}: ChannelItemProps) => (
  <CheckboxGroup.Item value={value} isDisabled={isDisabled} isInvalid={false}>
    <View
      className={cn(
        'size-10 items-center justify-center rounded-xl bg-default',
        isDisabled && 'opacity-disabled'
      )}
    >
      <StyledIonicons name={icon} size={18} className="text-foreground" />
    </View>
    <View className="flex-1">
      <Label>
        <Label.Text maxFontSizeMultiplier={1.4}>{label}</Label.Text>
      </Label>
      <Description maxFontSizeMultiplier={1.4}>{description}</Description>
    </View>
    <Checkbox isInvalid={isInvalid} />
  </CheckboxGroup.Item>
);

const CheckboxGroupStatesContent = () => {
  const { t } = useLingui();
  const [channels, setChannels] = React.useState(['email']);
  const isInvalid = channels.length === 0;

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full p-5">
        <CheckboxGroup
          value={channels}
          onValueChange={setChannels}
          isRequired
          isInvalid={isInvalid}
          variant="secondary"
          className="gap-5"
        >
          <View>
            <Label isInvalid={false}>
              <Label.Text maxFontSizeMultiplier={1.4}>
                {t`Notify via`}
              </Label.Text>
            </Label>
            {/* The error takes the place of the hint, so the card keeps its height */}
            <Description hideOnInvalid maxFontSizeMultiplier={1.4}>
              {t`Security alerts go to every channel you select`}
            </Description>
            <FieldError textProps={{ maxFontSizeMultiplier: 1.4 }}>
              {t`Select at least one channel`}
            </FieldError>
          </View>
          <ChannelItem
            value="email"
            icon="mail-outline"
            label={t`Email`}
            description="anna@example.com"
            isInvalid={isInvalid}
          />
          <ChannelItem
            value="push"
            icon="notifications-outline"
            label={t`Push notifications`}
            description={t`On this device`}
            isInvalid={isInvalid}
          />
          <ChannelItem
            value="sms"
            icon="chatbubble-outline"
            label={t`SMS`}
            description={t`Add a phone number first`}
            isDisabled
            isInvalid={false}
          />
        </CheckboxGroup>
      </Surface>
    </View>
  );
};

// ------------------------------------------------------------------------------

const CHECKBOX_GROUP_VARIANTS: UsageVariant[] = [
  {
    value: 'basic-checkbox-group',
    label: msg`Basic CheckboxGroup`,
    content: <BasicCheckboxGroupContent />,
  },
  {
    value: 'card-options',
    label: msg`Card options`,
    content: <CardOptionsContent />,
  },
  {
    value: 'selection-limit',
    label: msg`Selection limit`,
    content: <SelectionLimitContent />,
  },
  {
    value: 'checkbox-group-states',
    label: msg`CheckboxGroup States`,
    content: <CheckboxGroupStatesContent />,
  },
];

export default function CheckboxGroupScreen() {
  return <UsageVariantFlatList data={CHECKBOX_GROUP_VARIANTS} />;
}
