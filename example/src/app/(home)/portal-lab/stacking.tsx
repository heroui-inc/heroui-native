import { Button, Dialog, Menu, Popover, Select, useToast } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * R9 — stacking order (rn-reusables #481/#353/#201, #340).
 *
 * Overlays opened from inside a Dialog must render above it and be tappable.
 * A toast fired from a Dialog must render above the Dialog. A Dialog opened
 * from a Menu item must render above the (closing) Menu.
 */
export default function StackingFixture() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMenuDialogOpen, setIsMenuDialogOpen] = useState(false);
  const [selected, setSelected] = useState<
    { value: string; label: string } | undefined
  >();

  return (
    <LabScreen
      id="stacking"
      title="Stacking"
      description="Nested overlays must stack in the order they open."
    >
      <View className="gap-3">
        <LabValue
          testID="stacking-selected"
          label="Selected"
          value={selected?.label ?? 'none'}
        />

        <Dialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <Dialog.Trigger asChild>
            <Button testID="stacking-dialog-trigger" variant="secondary">
              Open dialog
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="stacking-dialog-content">
              <Dialog.Title>Parent dialog</Dialog.Title>
              <View className="gap-3 mt-4">
                <Select
                  value={selected}
                  onValueChange={(value) =>
                    setSelected(value as { value: string; label: string })
                  }
                >
                  <Select.Trigger testID="stacking-select-trigger">
                    <Select.Value placeholder="Select in dialog" />
                    <Select.TriggerIndicator />
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Overlay />
                    <Select.Content
                      testID="stacking-select-content"
                      presentation="popover"
                      width="trigger"
                    >
                      <Select.Item
                        testID="stacking-select-item-alpha"
                        value="alpha"
                        label="Alpha"
                      />
                      <Select.Item
                        testID="stacking-select-item-beta"
                        value="beta"
                        label="Beta"
                      />
                    </Select.Content>
                  </Select.Portal>
                </Select>

                <Popover>
                  <Popover.Trigger asChild>
                    <Button
                      testID="stacking-popover-trigger"
                      variant="secondary"
                    >
                      Popover in dialog
                    </Button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Overlay />
                    <Popover.Content
                      testID="stacking-popover-content"
                      presentation="popover"
                      width={240}
                      className="p-4"
                    >
                      <AppText className="text-foreground">
                        Above the dialog
                      </AppText>
                      <Popover.Close testID="stacking-popover-close" />
                    </Popover.Content>
                  </Popover.Portal>
                </Popover>

                <Button
                  testID="stacking-toast-trigger"
                  variant="secondary"
                  onPress={() =>
                    toast.show({ label: 'Toast above dialog', duration: 4000 })
                  }
                >
                  Toast from dialog
                </Button>

                <Button
                  testID="stacking-dialog-close"
                  onPress={() => setIsDialogOpen(false)}
                >
                  Close dialog
                </Button>
              </View>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>

        <Menu>
          <Menu.Trigger asChild>
            <Button testID="stacking-menu-trigger" variant="secondary">
              Open menu
            </Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Overlay />
            <Menu.Content
              testID="stacking-menu-content"
              presentation="popover"
              width={240}
            >
              <Menu.Item
                testID="stacking-menu-open-dialog"
                onPress={() => setIsMenuDialogOpen(true)}
              >
                <Menu.ItemTitle>Open dialog from menu</Menu.ItemTitle>
              </Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu>

        <Dialog isOpen={isMenuDialogOpen} onOpenChange={setIsMenuDialogOpen}>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="stacking-menu-dialog-content">
              <Dialog.Title>Opened from menu</Dialog.Title>
              <Button
                testID="stacking-menu-dialog-close"
                className="mt-4"
                onPress={() => setIsMenuDialogOpen(false)}
              >
                Close
              </Button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </View>
    </LabScreen>
  );
}
