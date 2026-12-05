import { Button, Dialog } from 'heroui-native';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * F7 — state preservation when a sibling portal unmounts (#441, rn-primitives
 * PR #124).
 *
 * Dialog A opens Dialog B. Both are siblings at the screen level, so they are
 * separate portals. Type into B's uncontrolled input, then close A from B.
 * B must keep its native text: if the host reconciled B into A's slot, B would
 * remount and the text would be lost.
 */
export default function StatePreservationFixture() {
  const [isAOpen, setIsAOpen] = useState(false);
  const [isBOpen, setIsBOpen] = useState(false);

  return (
    <LabScreen
      id="state-preservation"
      title="State preservation"
      description="Closing dialog A must not reset dialog B."
    >
      <Dialog isOpen={isAOpen} onOpenChange={setIsAOpen}>
        <Dialog.Trigger asChild>
          <Button testID="state-a-trigger" variant="secondary">
            Open dialog A
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content testID="state-a-content" className="justify-start">
            <Dialog.Title>Dialog A</Dialog.Title>
            <View className="mt-4">
              <Button testID="state-open-b" onPress={() => setIsBOpen(true)}>
                Open dialog B
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      <Dialog isOpen={isBOpen} onOpenChange={setIsBOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content testID="state-b-content">
            <Dialog.Title>Dialog B</Dialog.Title>
            <TextInput
              testID="state-b-input"
              placeholder="Uncontrolled text"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              className="my-4 h-12 rounded-xl border border-border px-3 text-foreground"
            />
            <View className="gap-2">
              <Button
                testID="state-close-a"
                variant="secondary"
                onPress={() => setIsAOpen(false)}
              >
                Close dialog A
              </Button>
              <Button testID="state-close-b" onPress={() => setIsBOpen(false)}>
                Close dialog B
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </LabScreen>
  );
}
