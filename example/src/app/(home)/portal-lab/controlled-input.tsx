import { Button, Dialog, Input } from 'heroui-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * F2 — controlled input inside a portal (#181).
 *
 * The input value lives in the screen, outside the portal, which is the
 * pattern `docs/portal.md` currently tells users to avoid. With the JS store
 * portal every keystroke re-registers the portal one commit late, which breaks
 * IME composition and auto-suggestions. `render-count` exposes how often the
 * screen rendered so the profiler run can compare before and after.
 */
export default function ControlledInputFixture() {
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState('');
  const renders = useRef(0);
  renders.current += 1;

  return (
    <LabScreen
      id="controlled-input"
      title="Controlled input"
      description="The dialog input is controlled by state held outside the portal."
    >
      <View className="gap-3">
        <LabValue
          testID="controlled-input-mirror"
          label="Value"
          value={value}
        />
        <LabValue
          testID="controlled-input-render-count"
          label="Screen renders"
          value={String(renders.current)}
        />
        <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Trigger asChild>
            <Button testID="controlled-input-trigger" variant="secondary">
              Open dialog
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="controlled-input-dialog">
              <Dialog.Title>Type here</Dialog.Title>
              <View className="my-4">
                <Input
                  testID="controlled-input-field"
                  value={value}
                  onChangeText={setValue}
                  placeholder="Type a sentence"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                />
              </View>
              <LabValue
                testID="controlled-input-dialog-mirror"
                label="In dialog"
                value={value}
              />
              <Button
                testID="controlled-input-done"
                size="sm"
                onPress={() => setIsOpen(false)}
              >
                Done
              </Button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
        <Button
          testID="controlled-input-reset"
          variant="ghost"
          onPress={() => setValue('')}
        >
          Reset value
        </Button>
      </View>
    </LabScreen>
  );
}
