// Mirrors example/src/app/(home)/components/typography.tsx from the React Native example.
// heroui-native's `Typography.Heading` / `.Paragraph` / `.Code` are `Text` with a `type` here.
import { View } from 'nitro-ui-renderer'
import { Text } from 'heroui-nitro-ui'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const TypesContent = () => (
  <View className="px-5 gap-4">
    <Text type="h1">Heading 1</Text>
    <Text type="h2">Heading 2</Text>
    <Text type="h3">Heading 3</Text>
    <Text type="h4">Heading 4</Text>
    <Text type="h5">Heading 5</Text>
    <Text type="h6">Heading 6</Text>
    <Text type="body">Body text</Text>
    <Text type="body-sm">Small body text</Text>
    <Text type="body-xs">Extra-small body text</Text>
    <Text type="code">const x = 42;</Text>
  </View>
)

const HeadingsContent = () => (
  <View className="px-5 gap-4">
    <Text type="h1">Page Title</Text>
    <Text type="h2">Section Title</Text>
    <Text type="h3">Subsection</Text>
    <Text type="h4">Group Title</Text>
    <Text type="h5">Label Heading</Text>
    <Text type="h6">Small Heading</Text>
  </View>
)

const ParagraphsContent = () => (
  <View className="px-5 gap-4">
    <Text>
      This is a default body paragraph. It uses the base font size and normal weight for comfortable reading.
    </Text>
    <Text type="body-sm">
      This is a smaller paragraph, useful for captions, footnotes, or secondary descriptions.
    </Text>
    <Text type="body-xs">Extra-small text for disclaimers or fine print.</Text>
  </View>
)

const CodeContent = () => (
  <View className="px-5 gap-4">
    <Text type="code">npm install heroui-native</Text>
    <Text type="code">{'const greeting = "Hello, world!";'}</Text>
    <Text type="code">{'export default function App() { }'}</Text>
  </View>
)

const TYPOGRAPHY_VARIANTS: UsageVariant[] = [
  { value: 'types', label: 'Types', Content: TypesContent },
  { value: 'headings', label: 'Headings', Content: HeadingsContent },
  { value: 'paragraphs', label: 'Paragraphs', Content: ParagraphsContent },
  { value: 'code', label: 'Code', Content: CodeContent },
]

export function TypographyScreen() {
  return <UsageVariantList data={TYPOGRAPHY_VARIANTS} />
}
