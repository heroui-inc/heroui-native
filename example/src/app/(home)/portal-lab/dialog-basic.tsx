import { Button, Dialog } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * R1 — dialog basics (#444, #490).
 *
 * A narrow (320 pt) dialog so the area beside it can be tapped. Covers open,
 * dismissal by tapping the overlay beside the content, swipe-to-dismiss on the
 * content (RNGH `GestureDetector`), and the close button. `dialog-basic-state`
 * mirrors `isOpen` so tests can prove the state change, not only visibility.
 */
export default function DialogBasicFixture() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <LabScreen
      id="dialog-basic"
      title="Dialog basics"
      description="Open, dismiss by overlay tap, swipe, and close button."
    >
      <View className="gap-3">
        <LabValue
          testID="dialog-basic-state"
          label="Dialog"
          value={isOpen ? 'open' : 'closed'}
        />
        <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Trigger asChild>
            <Button testID="dialog-basic-trigger" variant="secondary">
              Open dialog
            </Button>
          </Dialog.Trigger>
          {/* Content sits near the top so the overlay's centre is free: e2e
              taps the overlay by id (centre) to dismiss. */}
          <Dialog.Portal className="justify-start pt-32">
            <Dialog.Overlay testID="dialog-basic-overlay" />
            <Dialog.Content
              testID="dialog-basic-content"
              className="w-[320px] self-center"
            >
              <Dialog.Close testID="dialog-basic-close" />
              <Dialog.Title>Basic dialog</Dialog.Title>
              <Dialog.Description>
                Tap beside me, swipe me down, or use the close button.
              </Dialog.Description>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </View>
    </LabScreen>
  );
}
