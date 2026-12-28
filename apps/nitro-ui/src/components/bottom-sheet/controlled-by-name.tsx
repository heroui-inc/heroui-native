// Mirrors example/src/components/bottom-sheet/controlled-by-name.tsx from the React Native example.
import { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { BottomSheet, Button, Text, useBottomSheet, type SheetDetent } from 'heroui-nitro'

const SHEET_NAME = 'controlled-by-name-example'

/** Fits the content first, then expands. */
const DETENTS: SheetDetent[] = ['auto', 0.75]

/** Opens the sheet from a separate component by its `name` — no ref passed around. */
const OpenButton = () => {
  const { present } = useBottomSheet()
  return (
    <Button variant="secondary" onPress={() => present(SHEET_NAME)}>
      Open sheet by name
    </Button>
  )
}

/**
 * Sheet controlled entirely by name: present, resize between detents, and
 * dismiss through the imperative sheet API.
 */
export const ControlledByNameContent = () => {
  const { resize, dismiss } = useBottomSheet()
  const [detentIndex, setDetentIndex] = useState(0)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <OpenButton />
        <BottomSheet
          name={SHEET_NAME}
          detents={DETENTS}
          onDetentChange={(event) => setDetentIndex(event.nativeEvent.index)}
          onDidPresent={(event) => setDetentIndex(event.nativeEvent.index)}
        >
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 gap-2">
              <BottomSheet.Title>Controlled by name</BottomSheet.Title>
              <BottomSheet.Description>
                These buttons call resize and dismiss with the sheet's name instead of a ref.
              </BottomSheet.Description>
              <Text className="text-sm text-muted">{`Current detent: ${detentIndex + 1} of 2`}</Text>
            </BottomSheet.Header>
            <BottomSheet.Footer className="gap-3">
              <Button onPress={() => resize(SHEET_NAME, detentIndex === 0 ? 1 : 0)}>
                {detentIndex === 0 ? 'Expand' : 'Collapse'}
              </Button>
              <Button variant="tertiary" onPress={() => dismiss(SHEET_NAME)}>
                Close
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
