// Mirrors example/src/app/(home)/components/accordion.tsx from the React Native example.
// RN springs the items' layout as one opens; NitroUI has no layout animations, so the items
// below move at once while the content fades. The default variant's trigger uses a plain
// trigger (no PressableFeedback highlight). "Custom entering animation" and "With depth
// effect" need Reanimated layout animations and are left out.
import { View } from 'nitro-ui-renderer'
import { Accordion, Text, useAccordionItem } from 'heroui-nitro'
import { Icon, type IconName } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { Entering } from '../components/zoom-in'

const ICON_SIZE = 16

const accordionData: { id: string; title: string; icon: IconName; content: string }[] = [
  {
    id: '1',
    title: 'How do I place an order?',
    icon: 'shopping-bag',
    content:
      "Add items to your cart, then open checkout to pay by card or wallet. We'll email your confirmation within a few minutes.",
  },
  {
    id: '2',
    title: 'Can I modify or cancel my order?',
    icon: 'receipt',
    content:
      "You can change or cancel an order free of charge within two hours of placing it. After that your parcel may already be packed, so contact support and we'll help where we can.",
  },
  {
    id: '3',
    title: 'How much does shipping cost?',
    icon: 'box',
    content: "Standard delivery is free on orders over $50. Below that it's a flat $4.99.",
  },
  {
    id: '4',
    title: 'Do you ship internationally?',
    icon: 'planet-earth',
    content:
      'We deliver to more than 60 countries, usually within 7 to 14 business days. Any customs duties are calculated and shown at checkout before you pay.',
  },
]

type Item = (typeof accordionData)[number]

const TriggerContent = ({ item }: { item: Item }) => (
  <View className="flex-row items-center flex-1 gap-3">
    <Icon name={item.icon} size={ICON_SIZE} color="muted" />
    <Text className="text-foreground text-base flex-1">{item.title}</Text>
  </View>
)

const ContentText = ({ text }: { text: string }) => (
  <Text className="text-muted text-base/relaxed px-7">{text}</Text>
)

const Items = ({ items, indicator }: { items: Item[]; indicator?: () => React.ReactNode }) =>
  items.map((item) => (
    <Accordion.Item key={item.id} value={item.id}>
      <Accordion.Trigger>
        <TriggerContent item={item} />
        <Accordion.Indicator>{indicator?.()}</Accordion.Indicator>
      </Accordion.Trigger>
      <Accordion.Content>
        <ContentText text={item.content} />
      </Accordion.Content>
    </Accordion.Item>
  ))

const CustomIndicator = () => {
  const { isExpanded } = useAccordionItem()
  return (
    <View className="size-5 items-center justify-center">
      <Entering key={isExpanded ? 'minus' : 'plus'} scale={0}>
        <Icon name={isExpanded ? 'minus' : 'plus'} size={14} color="muted" />
      </Entering>
    </View>
  )
}

const Screen = ({ children }: { children: React.ReactNode }) => (
  <View className="flex-1 items-center justify-center px-5">{children}</View>
)

const DefaultVariantContent = () => (
  <Screen>
    <Accordion defaultValue="2" className="w-full">
      {Items({ items: accordionData })}
    </Accordion>
  </Screen>
)

const SurfaceVariantContent = () => (
  <Screen>
    <Accordion variant="surface" className="w-full">
      {Items({ items: accordionData })}
    </Accordion>
  </Screen>
)

const MultipleSelectionContent = () => (
  <Screen>
    <Accordion selectionMode="multiple" variant="surface" defaultValue={['1', '3']} className="w-full">
      {Items({ items: accordionData.slice(0, 3) })}
    </Accordion>
  </Screen>
)

const WithoutSeparatorsContent = () => (
  <Screen>
    <Accordion hideSeparator className="w-full">
      {Items({ items: accordionData.slice(0, 3) })}
    </Accordion>
  </Screen>
)

const CustomIndicatorContent = () => (
  <Screen>
    <Accordion variant="surface" className="w-full">
      {Items({ items: accordionData.slice(0, 2), indicator: () => <CustomIndicator /> })}
    </Accordion>
  </Screen>
)

const ACCORDION_VARIANTS: UsageVariant[] = [
  { value: 'default-variant', label: 'Default variant', Content: DefaultVariantContent },
  { value: 'surface-variant', label: 'Surface variant', Content: SurfaceVariantContent },
  { value: 'multiple-selection', label: 'Multiple selection', Content: MultipleSelectionContent },
  { value: 'without-separators', label: 'Without separators', Content: WithoutSeparatorsContent },
  { value: 'custom-indicator', label: 'Custom indicator', Content: CustomIndicatorContent },
]

export function AccordionScreen() {
  return <UsageVariantList data={ACCORDION_VARIANTS} />
}
