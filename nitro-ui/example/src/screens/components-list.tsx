// Mirrors example/src/app/(home)/components/index.tsx from the React Native example
// (ListGroup of components, each row pushes its screen).
import { Fragment } from 'react'
import { ScrollView, ScrollViewContent, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { Separator, Surface, Text, usePress } from 'heroui-nitro-ui'
import { Icon, type IconName } from '../components/icon'
import { COMPONENTS, type ComponentRoute } from '../helpers/components'
import type { RootNavigation } from '../navigation'

function ListRow({ title, icon, onPress }: { title: string; icon: IconName; onPress: () => void }) {
  const gestureRecognizers = usePress({ onPress, scale: 0.98 })
  return (
    <View className="flex-row items-center px-4 py-3.5 gap-3" gestureRecognizers={gestureRecognizers}>
      <Text className="flex-1 text-foreground">{title}</Text>
      <Icon name={icon} size={16} color="muted" />
    </View>
  )
}

export function ComponentsListScreen() {
  const navigation = useNavigation<RootNavigation>()
  const insets = useSafeAreaInsets()

  return (
    <ScrollView className="flex-1 bg-background" showsVerticalScrollIndicator={false}>
      <ScrollViewContent layout={{ paddingTop: 20, paddingBottom: insets.bottom + 32 }}>
        <View className="px-4">
          <Surface className="p-0">
            {COMPONENTS.map((item, index) => (
              <Fragment key={item.route}>
                {index > 0 && <Separator className="mx-4" />}
                <ListRow
                  title={item.title}
                  icon="chevron-right"
                  onPress={() => navigation.navigate(item.route as ComponentRoute)}
                />
              </Fragment>
            ))}
          </Surface>
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
