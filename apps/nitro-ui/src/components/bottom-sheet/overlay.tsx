// Mirrors example/src/components/bottom-sheet/overlay.tsx from the React Native example.
import { useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { BottomSheet, Button, Dialog, useToast, type BottomSheetRef } from 'heroui-nitro'

/**
 * Dialog and toast used as usual. Both render above the presented sheet: the dialog in the root
 * portal, the toast in the toast layer.
 */
export const OverlayBottomSheetContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const { toast } = useToast()
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Sheet with dialog and toast
        </Button>
        <BottomSheet ref={sheetRef}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 gap-2">
              <BottomSheet.Title>Presented sheet</BottomSheet.Title>
              <BottomSheet.Description>Dialog and toast stay above this sheet.</BottomSheet.Description>
            </BottomSheet.Header>
            <BottomSheet.Footer className="gap-3">
              <Button onPress={() => setIsDialogOpen(true)}>Open dialog</Button>
              <Button
                variant="secondary"
                onPress={() =>
                  toast.show({
                    label: 'Above the sheet',
                    description: 'This toast is rendered above the presented sheet.',
                  })
                }
              >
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
