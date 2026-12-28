// Mirrors example/src/components/bottom-sheet/with-legend-list.tsx from the React Native example,
// with NitroUI's native List in place of LegendList.
import { useMemo, useRef } from 'react'
import { List, View, createListDataSource, type ListRenderers, type ViewRef } from 'nitro-ui-renderer'
import { Avatar, BottomSheet, Button, Text, type BottomSheetRef } from 'heroui-nitro'

type Person = { id: string; name: string; email: string }

const PEOPLE: Person[] = Array.from({ length: 30 }, (_, index) => {
  const number = index + 1
  return { id: String(number), name: `Person ${number}`, email: `person${number}@example.com` }
})

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')

type PeopleTypes = { person: Person }

/** Rows hold no local state, so recycling reuses them safely. */
const renderers: ListRenderers<PeopleTypes> = {
  person: ({ item }) => (
    <View className="flex-row items-center px-5 py-2.5">
      <Avatar size="sm" className="mr-3">
        <Avatar.Fallback>{getInitials(item.data.name)}</Avatar.Fallback>
      </Avatar>
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">{item.data.name}</Text>
        <Text className="text-sm text-muted">{item.data.email}</Text>
      </View>
    </View>
  ),
}

/**
 * Virtualized list inside the sheet. `scrollableRef` hands the list's scroll view to the sheet,
 * so dragging the list expands the sheet and then scrolls it. NitroUI's `List` takes no ref, so
 * the ref goes on a wrapper: the sheet uses the first scroll view inside it.
 */
export const WithListContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const listRef = useRef<ViewRef>(null)
  const dataSource = useMemo(() => {
    const source = createListDataSource<PeopleTypes>()
    source.replaceData(PEOPLE.map((person) => ({ key: person.id, type: 'person', data: person })))
    return source
  }, [])

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          List
        </Button>
        <BottomSheet ref={sheetRef} detents={[0.5, 1]} scrollableRef={listRef} layout={{ flex: 1 }}>
          <BottomSheet.Content className="flex-1 px-0">
            <BottomSheet.Header isSticky className="flex-row items-center justify-between pb-3 gap-4">
              <BottomSheet.Title className="flex-1 text-xl font-bold" numberOfLines={1}>
                People
              </BottomSheet.Title>
              <BottomSheet.Close />
            </BottomSheet.Header>
            <BottomSheet.Body className="flex-1">
              <View ref={listRef} className="flex-1">
                <List dataSource={dataSource} renderers={renderers} estimatedItemSize={56} layout={{ flex: 1 }} />
              </View>
            </BottomSheet.Body>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
