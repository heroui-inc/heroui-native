import {
  BottomSheet,
  Button,
  Dialog,
  useToast,
  type BottomSheetRef,
} from 'heroui-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * R7 — Dialog and toast above a presented native sheet (#543, #553).
 *
 * The sheet is a TrueSheet presented natively. The Dialog (portal) and the
 * toast (ToastProvider) must render above it via `AboveNativeSheet`, and the
 * Dialog must lay out correctly on its first frame (#553, fixed by #560).
 */
export default function AboveSheetFixture() {
  const { toast } = useToast();
  const sheetRef = useRef<BottomSheetRef>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <LabScreen
      id="above-sheet"
      title="Above a native sheet"
      description="Dialog and toast opened from a presented sheet."
    >
      <Button
        testID="above-sheet-present"
        variant="secondary"
        onPress={() => sheetRef.current?.present()}
      >
        Present sheet
      </Button>
      <BottomSheet ref={sheetRef}>
        <BottomSheet.Content testID="above-sheet-sheet">
          <BottomSheet.Header className="mb-6 gap-2">
            <BottomSheet.Title>Presented sheet</BottomSheet.Title>
          </BottomSheet.Header>
          <BottomSheet.Footer className="gap-3">
            <Button
              testID="above-sheet-open-dialog"
              onPress={() => setIsDialogOpen(true)}
            >
              Open dialog
            </Button>
            <Button
              testID="above-sheet-show-toast"
              variant="secondary"
              onPress={() =>
                toast.show({ label: 'Toast above sheet', duration: 4000 })
              }
            >
              Show toast
            </Button>
            <Button
              testID="above-sheet-dismiss"
              variant="ghost"
              onPress={() => sheetRef.current?.dismiss()}
            >
              Dismiss sheet
            </Button>
          </BottomSheet.Footer>
        </BottomSheet.Content>
      </BottomSheet>
      <Dialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content testID="above-sheet-dialog">
            <Dialog.Title>Above the sheet</Dialog.Title>
            <View className="mt-4">
              <Button
                testID="above-sheet-dialog-close"
                onPress={() => setIsDialogOpen(false)}
              >
                Close
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </LabScreen>
  );
}
