// Mirrors example/src/app/(home)/components/scroll-shadow.tsx from the React Native example.
// The horizontal variant uses a ScrollView, not a LegendList. RN shows the two variants as pages
// with the pager's scrolling off; NitroUI's List can't turn its scrolling off, and on Android it
// takes vertical drags from a ScrollView inside it, so both variants share one page here.
import { ScrollShadow, Surface, Text } from 'heroui-nitro'
import { useEffect, useState } from 'react'
import { ScrollView, ScrollViewContent, View, useRootContext, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useHeaderInset } from '../helpers/header-inset'

const SECTIONS = [
  {
    title: 'Consectetur Adipiscing Elit',
    body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  },
  {
    title: 'Sed Ut Perspiciatis',
    body: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.',
  },
  {
    title: 'At Vero Eos Et Accusamus',
    body: 'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi, id est laborum et dolorum fuga.',
  },
  {
    title: 'Nam Libero Tempore',
    body: 'Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus, omnis voluptas assumenda est, omnis dolor repellendus. Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet.',
  },
  {
    title: 'Itaque Earum Rerum',
    body: 'Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  },
  {
    title: 'Neque Porro Quisquam',
    body: 'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem.',
  },
]

const VerticalContent = () => (
  <View className="flex-1 px-8">
    <ScrollShadow className="flex-1" size={60}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScrollViewContent>
          <Text className="mb-6 text-3xl font-bold text-foreground">Lorem Ipsum Dolor Sit Amet</Text>
          {SECTIONS.map((section) => (
            <View key={section.title}>
              <Text className="mb-3 text-xl font-semibold text-foreground">{section.title}</Text>
              <Text className="mb-4 text-base leading-6 text-foreground">{section.body}</Text>
            </View>
          ))}
        </ScrollViewContent>
      </ScrollView>
    </ScrollShadow>
  </View>
)

// --------------------------------------------------

const CARD_SIZE = 128
const CARD_GAP = 20
const CARD_COUNT = 10
// NitroUI sizes scroll content to the viewport (see heroui-nitro CONTRIBUTING.md), so the row gets its full width.
const ROW_WIDTH = CARD_COUNT * CARD_SIZE + (CARD_COUNT - 1) * CARD_GAP + 2 * CARD_GAP

const HorizontalContent = () => (
  <View className="h-40 w-full">
    <ScrollShadow className="flex-1" orientation="horizontal">
      <ScrollView layout={{ flexDirection: 'row' }} showsHorizontalScrollIndicator={false}>
        <ScrollViewContent className="flex-row gap-5 px-5 py-4" layout={{ minWidth: ROW_WIDTH }}>
          {Array.from({ length: CARD_COUNT }, (_, index) => (
            <Surface key={index} variant="tertiary" className="size-32" />
          ))}
        </ScrollViewContent>
      </ScrollView>
    </ScrollShadow>
  </View>
)

// --------------------------------------------------

/** Whether the screen is wider than tall, kept up to date on rotation. */
function useIsLandscape() {
  const controller = useRootContext()
  const read = () => {
    const { width, height } = controller.view.getFrame()
    return width > height
  }
  const [isLandscape, setLandscape] = useState(read)
  useEffect(() => controller.addOnSizeChangedListener(() => setLandscape(read())).remove, [controller])
  return isLandscape
}

export function ScrollShadowScreen() {
  const insets = useSafeAreaInsets()
  const headerInset = useHeaderInset()
  const isLandscape = useIsLandscape()
  // In landscape the two demos sit side by side, so the vertical one keeps its height.
  return (
    <View
      className={isLandscape ? 'flex-1 flex-row bg-background' : 'flex-1 bg-background gap-6'}
      layout={{ paddingTop: headerInset + (isLandscape ? 16 : 24), paddingBottom: insets.bottom + 24 }}
    >
      <View className="flex-1 gap-3">
        <Text className="px-8 text-sm text-muted">Vertical</Text>
        <VerticalContent />
      </View>
      <View className={isLandscape ? 'flex-1 gap-3 justify-center' : 'gap-3'}>
        <Text className="px-8 text-sm text-muted">Horizontal</Text>
        <HorizontalContent />
      </View>
    </View>
  )
}
