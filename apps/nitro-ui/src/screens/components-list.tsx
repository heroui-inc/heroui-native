// Mirrors example/src/app/(home)/components/index.tsx from the React Native example
// (a ListGroup of components, each row pushes its screen).
import { Fragment } from 'react'
import { ScrollView, ScrollViewContent, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { ListGroup, Separator, usePress } from 'heroui-nitro'
import { COMPONENTS, type ComponentRoute } from '../helpers/components'
import type { RootNavigation } from '../navigation'

/** RN: <PressableFeedback animation={false}><PressableFeedback.Scale><ListGroup.Item disabled>… */
function ComponentRow({ title, onPress }: { title: string; onPress: () => void }) {
  const gestureRecognizers = usePress({ onPress, scale: 0.98 })
  return (
    <View gestureRecognizers={gestureRecognizers}>
      <ListGroup.Item disabled>
        <ListGroup.ItemContent>
          <ListGroup.ItemTitle className="font-normal">{title}</ListGroup.ItemTitle>
        </ListGroup.ItemContent>
        <ListGroup.ItemSuffix />
      </ListGroup.Item>
    </View>
  )
}

export function ComponentsListScreen() {
  const navigation = useNavigation<RootNavigation>()
  const insets = useSafeAreaInsets()
  // React Navigation's `navigate` overloads stop resolving a union of more than 25 routes.
  const navigateTo = navigation.navigate as (route: ComponentRoute) => void

  return (
    <ScrollView className="flex-1 bg-background" showsVerticalScrollIndicator={false}>
      <ScrollViewContent layout={{ paddingTop: 20, paddingBottom: insets.bottom + 32 }}>
        <View className="px-4">
          <ListGroup>
            {COMPONENTS.map((item, index) => (
              <Fragment key={item.route}>
                {index > 0 && <Separator className="mx-4" />}
                <ComponentRow title={item.title} onPress={() => navigateTo(item.route)} />
              </Fragment>
            ))}
          </ListGroup>
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
