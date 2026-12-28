// Mirrors example/src/components/bottom-sheet/stacked.tsx from the React Native example.
import { useRef } from 'react'
import { View } from 'nitro-ui-renderer'
import { BottomSheet, Button, type BottomSheetRef } from 'heroui-nitro'

const SHEET_COUNT = 5

/**
 * Smaller detents toward the top of the stack, so dismissing a sheet reveals
 * a taller one underneath. The first sheet sizes to its content.
 */
const DETENTS: Array<Array<number> | undefined> = [undefined, [0.78], [0.66], [0.54], [0.42]]

const TITLES = ['First sheet', 'Second sheet', 'Third sheet', 'Fourth sheet', 'Fifth sheet']

/**
 * Five sheets presented on top of each other. Each one stays presented while
 * the next opens over it, and dismissing the top sheet reveals the one below.
 * Dismissing the first sheet dismisses the whole stack.
 */
export const StackedBottomSheetContent = () => {
  const sheetRefs = useRef<Array<BottomSheetRef | null>>([])

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRefs.current[0]?.present()}>
          Stacked bottom sheets
        </Button>
        {TITLES.map((title, index) => {
          const isFirst = index === 0
          const isLast = index === TITLES.length - 1
          return (
            <BottomSheet
              key={index}
              ref={(instance) => {
                sheetRefs.current[index] = instance
              }}
              detents={DETENTS[index]}
            >
              <BottomSheet.Content>
                <BottomSheet.Header className="mb-8 gap-2">
                  <BottomSheet.Title>{title}</BottomSheet.Title>
                  <BottomSheet.Description>
                    {isFirst
                      ? 'This sheet stays presented while another opens on top of it.'
                      : `Sheet ${index + 1} of ${SHEET_COUNT}. Closing this one brings the sheet underneath back.`}
                  </BottomSheet.Description>
                </BottomSheet.Header>
                <BottomSheet.Footer className="gap-3">
                  {isLast ? null : (
                    <Button onPress={() => sheetRefs.current[index + 1]?.present()}>Open the next sheet</Button>
                  )}
                  <Button
                    variant="tertiary"
                    onPress={() => (isFirst ? sheetRefs.current[0]?.dismiss() : sheetRefs.current[index]?.dismiss())}
                  >
                    {isFirst ? 'Close all' : 'Back'}
                  </Button>
                </BottomSheet.Footer>
              </BottomSheet.Content>
            </BottomSheet>
          )
        })}
      </View>
    </View>
  )
}
