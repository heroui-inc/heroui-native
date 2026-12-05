import { Button, Popover, PortalScope } from 'heroui-native';
import { useState } from 'react';
import { Modal, View } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * F5 — overlay inside a React Native `<Modal>` (rn-reusables #535/#472).
 *
 * The popover trigger lives inside the Modal. With a root-level host the
 * content renders in the main window, behind the Modal (Android), or in a
 * separate overlay window whose coordinates differ (iOS). The v2 fix wraps the
 * Modal content in `PortalScope` (below) so the overlay renders inside the
 * Modal.
 */
export default function RNModalFixture() {
  const [isModalVisible, setIsModalVisible] = useState(false);

  return (
    <LabScreen
      id="rn-modal"
      title="RN Modal"
      description="A popover opened from inside a React Native Modal."
    >
      <Button
        testID="rn-modal-open"
        variant="secondary"
        onPress={() => setIsModalVisible(true)}
      >
        Open modal
      </Button>
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <PortalScope>
          <View
            testID="rn-modal-screen"
            className="flex-1 bg-background pt-16 px-5"
          >
            <AppText className="text-lg font-semibold text-foreground mb-6">
              Inside the modal
            </AppText>
            <Popover>
              <Popover.Trigger asChild>
                <Button testID="rn-modal-popover-trigger" variant="secondary">
                  Open popover
                </Button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Overlay />
                <Popover.Content
                  testID="rn-modal-popover-content"
                  presentation="popover"
                  width={260}
                  className="p-4"
                >
                  <AppText className="text-foreground">Above the modal</AppText>
                  <Popover.Close testID="rn-modal-popover-close" />
                </Popover.Content>
              </Popover.Portal>
            </Popover>
            <Button
              testID="rn-modal-close"
              className="mt-6"
              onPress={() => setIsModalVisible(false)}
            >
              Close modal
            </Button>
          </View>
        </PortalScope>
      </Modal>
    </LabScreen>
  );
}
