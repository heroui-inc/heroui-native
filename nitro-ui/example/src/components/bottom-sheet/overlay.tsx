// Mirrors example/src/components/bottom-sheet/overlay.tsx from the React Native example.
import { useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { BottomSheet, Button, Dialog, Text, type BottomSheetRef } from 'heroui-nitro'

/**
 * Dialog used as usual: it renders in the root portal, above the presented sheet. Toast isn't
 * ported to NitroUI yet, so its button explains.
 */
export const OverlayBottomSheetContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [note, setNote] = useState<string>()

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Sheet with dialog and toast
        </Button>
        <BottomSheet ref={sheetRef} onDidDismiss={() => setNote(undefined)}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 gap-2">
              <BottomSheet.Title>Presented sheet</BottomSheet.Title>
              <BottomSheet.Description>Dialog and toast stay above this sheet.</BottomSheet.Description>
              {note ? <Text className="text-sm text-warning">{note}</Text> : null}
            </BottomSheet.Header>
            <BottomSheet.Footer className="gap-3">
              <Button onPress={() => setIsDialogOpen(true)}>Open dialog</Button>
              <Button variant="secondary" onPress={() => setNote('Toast is not ported to NitroUI yet.')}>
                Show toast
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
      <Dialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title className="mb-2">Above the sheet</Dialog.Title>
            <Dialog.Description className="mb-6">This dialog stays above the presented sheet.</Dialog.Description>
            <Button onPress={() => setIsDialogOpen(false)}>Close</Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </View>
  )
}
