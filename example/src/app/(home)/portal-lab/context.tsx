import { Button, Dialog, Menu, Popover, Select } from 'heroui-native';
import { createContext, useContext } from 'react';
import { View } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * F1 — context continuity (D#310, rn-primitives #87/#95).
 *
 * A user provider wraps every overlay. Content reads it and prints the value.
 * With the JS store portal the content renders under `PortalHost`, outside
 * this provider, so it prints `missing`. With teleport it prints `provided`.
 */
const LabContext = createContext('missing');

function ContextProbe({ testID }: { testID: string }) {
  const value = useContext(LabContext);
  return (
    <AppText testID={testID} className="text-base text-foreground">
      {value}
    </AppText>
  );
}

export default function ContextFixture() {
  return (
    <LabScreen
      id="context"
      title="Context continuity"
      description="Each overlay prints the value of a provider that wraps it."
    >
      <LabContext.Provider value="provided">
        <View className="gap-3">
          <ContextProbe testID="context-probe-inline" />

          <Dialog>
            <Dialog.Trigger asChild>
              <Button testID="context-dialog-trigger" variant="secondary">
                Open dialog
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay />
              <Dialog.Content testID="context-dialog-content">
                <Dialog.Title>Dialog context</Dialog.Title>
                <ContextProbe testID="context-probe-dialog" />
                <Dialog.Close testID="context-dialog-close" />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>

          <Popover>
            <Popover.Trigger asChild>
              <Button testID="context-popover-trigger" variant="secondary">
                Open popover
              </Button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Overlay />
              <Popover.Content
                testID="context-popover-content"
                presentation="popover"
                width={280}
                className="gap-2 p-4"
              >
                <Popover.Title>Popover context</Popover.Title>
                <ContextProbe testID="context-probe-popover" />
              </Popover.Content>
            </Popover.Portal>
          </Popover>

          <Menu>
            <Menu.Trigger asChild>
              <Button testID="context-menu-trigger" variant="secondary">
                Open menu
              </Button>
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Overlay />
              <Menu.Content
                testID="context-menu-content"
                presentation="popover"
                width={240}
              >
                <Menu.Label>Menu context</Menu.Label>
                <View className="px-3 py-2">
                  <ContextProbe testID="context-probe-menu" />
                </View>
              </Menu.Content>
            </Menu.Portal>
          </Menu>

          <Select>
            <Select.Trigger testID="context-select-trigger">
              <Select.Value placeholder="Open select" />
              <Select.TriggerIndicator />
            </Select.Trigger>
            <Select.Portal>
              <Select.Overlay />
              <Select.Content
                testID="context-select-content"
                presentation="popover"
                width="trigger"
              >
                <Select.ListLabel>Select context</Select.ListLabel>
                <View className="px-3 py-2">
                  <ContextProbe testID="context-probe-select" />
                </View>
                <Select.Item value="one" label="One" />
              </Select.Content>
            </Select.Portal>
          </Select>
        </View>
      </LabContext.Provider>
    </LabScreen>
  );
}
