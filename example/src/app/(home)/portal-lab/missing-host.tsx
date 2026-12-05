import { Button, Dialog } from 'heroui-native';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * F6 — portal targeting a host that does not exist (#57, rn-reusables #345).
 *
 * The JS store portal renders nothing and says nothing. The teleport-based
 * portal must also render nothing, but log a dev warning that names the host.
 * The argent test checks the warning through the Metro debugger log.
 */
const MISSING_HOST_NAME = 'portal-lab-missing-host';

export default function MissingHostFixture() {
  return (
    <LabScreen
      id="missing-host"
      title="Missing host"
      description={`The dialog targets "${MISSING_HOST_NAME}", which is never mounted.`}
    >
      <Dialog>
        <Dialog.Trigger asChild>
          <Button testID="missing-host-trigger" variant="secondary">
            Open dialog
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal hostName={MISSING_HOST_NAME}>
          <Dialog.Overlay />
          <Dialog.Content testID="missing-host-content">
            <Dialog.Title>Should not render</Dialog.Title>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </LabScreen>
  );
}
