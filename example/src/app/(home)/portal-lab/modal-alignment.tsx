import { Button, Dialog, Popover, Select, useToast } from 'heroui-native';
import { View } from 'react-native';
import { AppText } from '../../../components/app-text';

/**
 * R8 — Dialog, Popover, Select and Toast from a formSheet must render above
 * it and stay interactive.
 *
 * F4 — overlay alignment inside a formSheet (#405, rn-reusables #466/#356).
 *
 * Same content as the `*-native-modal` component screens, but with no
 * `offset={insets.top + N}` workaround. Today the trigger is measured against
 * the formSheet root while the overlay is anchored to the window, so content
 * lands too high. The v2 fix wraps this screen in `PortalScope`; the argent
 * test snapshots the open overlays and checks they sit directly below their
 * triggers.
 *
 * Registered with `presentation: 'formSheet'` in `(home)/_layout.tsx`.
 */
export default function ModalAlignmentFixture() {
  const { toast } = useToast();

  return (
    <View
      testID="portal-lab-modal-alignment-screen"
      className="pt-24 px-5 gap-6"
    >
      <AppText className="text-lg font-semibold text-foreground">
        FormSheet alignment
      </AppText>

      <Popover>
        <Popover.Trigger asChild>
          <Button
            testID="modal-alignment-popover-trigger"
            variant="secondary"
            className="self-center"
          >
            Open popover
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Overlay />
          <Popover.Content
            testID="modal-alignment-popover-content"
            presentation="popover"
            placement="bottom"
            width={280}
            className="p-4"
          >
            <AppText className="text-foreground">
              Directly below the trigger
            </AppText>
          </Popover.Content>
        </Popover.Portal>
      </Popover>

      <Select>
        <Select.Trigger testID="modal-alignment-select-trigger">
          <Select.Value placeholder="Open select" />
          <Select.TriggerIndicator />
        </Select.Trigger>
        <Select.Portal>
          <Select.Overlay />
          <Select.Content
            testID="modal-alignment-select-content"
            presentation="popover"
            width="trigger"
          >
            <Select.Item
              testID="modal-alignment-select-one"
              value="one"
              label="One"
            />
            <Select.Item value="two" label="Two" />
          </Select.Content>
        </Select.Portal>
      </Select>

      <Dialog>
        <Dialog.Trigger asChild>
          <Button testID="modal-alignment-dialog-trigger" variant="secondary">
            Open dialog
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content testID="modal-alignment-dialog-content">
            <Dialog.Title>Above the formSheet</Dialog.Title>
            <Dialog.Close testID="modal-alignment-dialog-close" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      <Button
        testID="modal-alignment-toast-trigger"
        variant="secondary"
        onPress={() =>
          toast.show({ label: 'Toast from formSheet', duration: 4000 })
        }
      >
        Show toast
      </Button>
    </View>
  );
}
