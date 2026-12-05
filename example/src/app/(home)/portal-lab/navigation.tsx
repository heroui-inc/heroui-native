import { useRouter } from 'expo-router';
import { Button, Dialog, Menu, useToast } from 'heroui-native';
import { View } from 'react-native';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * R10 — navigating while an overlay is open or animating out (#276, #279,
 * #373, D#423, rn-reusables #217, #441).
 *
 * Every action leaves this screen while an overlay is still open, closing, or
 * a toast is animating in. After navigation the destination must be visible,
 * interactive, with no leftover overlay and no crash. Reached from the
 * portal-lab index so `router.back()` has somewhere to go.
 */
export default function NavigationFixture() {
  const router = useRouter();
  const { toast } = useToast();

  return (
    <LabScreen
      id="navigation"
      title="Navigation while open"
      description="Each action navigates away with an overlay still on screen."
    >
      <View className="gap-3">
        <Dialog>
          <Dialog.Trigger asChild>
            <Button testID="navigation-dialog-trigger" variant="secondary">
              Open dialog
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="navigation-dialog-content">
              <Dialog.Title>Leave from here</Dialog.Title>
              <View className="gap-2 mt-4">
                <Button
                  testID="navigation-back-while-open"
                  onPress={() => router.back()}
                >
                  Go back while open
                </Button>
                <Button
                  testID="navigation-replace-while-open"
                  variant="secondary"
                  onPress={() => router.replace('/portal-lab')}
                >
                  Replace while open
                </Button>
              </View>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>

        <Menu>
          <Menu.Trigger asChild>
            <Button testID="navigation-menu-trigger" variant="secondary">
              Open menu
            </Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Overlay />
            <Menu.Content
              testID="navigation-menu-content"
              presentation="popover"
              width={240}
            >
              <Menu.Item
                testID="navigation-menu-push"
                onPress={() => router.push('/portal-lab/stacking')}
              >
                <Menu.ItemTitle>Push stacking fixture</Menu.ItemTitle>
              </Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu>

        <Button
          testID="navigation-toast-back"
          variant="secondary"
          onPress={() => {
            toast.show({ label: 'Toast then back', duration: 3000 });
            router.back();
          }}
        >
          Show toast, then go back
        </Button>
      </View>
    </LabScreen>
  );
}
