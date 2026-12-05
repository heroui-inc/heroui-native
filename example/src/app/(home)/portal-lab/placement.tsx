import { Button, LayoutDirectionScope, Popover } from 'heroui-native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen } from '../../../components/portal-lab/lab-screen';

/**
 * R2 — popover placement, and F3 — `LayoutDirectionScope` across the portal.
 *
 * Bottom and top popovers are anchored to their triggers (R2). The scoped
 * popover lives inside `<LayoutDirectionScope isRTL>` with `align="start"`:
 * in RTL, "start" is the trigger's right edge, so the 160 pt content must end
 * at the trigger's right edge and lie inside `placement-rtl-zone`. With the
 * JS store portal the content renders outside the scope, resolves LTR, starts
 * at the trigger's left edge and overflows the zone (F3).
 */
const TRIGGER_WIDTH = 100;
const CONTENT_WIDTH = 160;

function Probe({ testID, label }: { testID: string; label: string }) {
  return (
    <AppText testID={testID} className="text-foreground">
      {label}
    </AppText>
  );
}

export default function PlacementFixture() {
  const { width } = useWindowDimensions();
  const center = width / 2;
  // RTL start: content spans [center + 50 - 160, center + 50]. Allow 10 pt.
  const zoneLeft = center + TRIGGER_WIDTH / 2 - CONTENT_WIDTH - 10;
  const zoneWidth = CONTENT_WIDTH + 20;

  return (
    <LabScreen
      id="placement"
      title="Placement"
      description="Popovers anchored to their triggers; scoped RTL alignment."
    >
      <View className="gap-24">
        <Popover>
          <Popover.Trigger asChild>
            <Button
              testID="placement-bottom-trigger"
              variant="secondary"
              className="self-center"
            >
              Bottom
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay testID="placement-bottom-overlay" />
            <Popover.Content
              testID="placement-bottom-content"
              presentation="popover"
              placement="bottom"
              width={220}
              className="p-4"
            >
              <Probe testID="placement-bottom-text" label="Below trigger" />
            </Popover.Content>
          </Popover.Portal>
        </Popover>

        <Popover>
          <Popover.Trigger asChild>
            <Button
              testID="placement-top-trigger"
              variant="secondary"
              className="self-center"
            >
              Top
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay testID="placement-top-overlay" />
            <Popover.Content
              testID="placement-top-content"
              presentation="popover"
              placement="top"
              width={220}
              className="p-4"
            >
              <Probe testID="placement-top-text" label="Above trigger" />
            </Popover.Content>
          </Popover.Portal>
        </Popover>

        {/* Full-bleed wrapper (origin at the screen edge) so the zone's
            window-based frame lines up and frames trigger + popover. */}
        <View className="-mx-5">
          <LayoutDirectionScope isRTL>
            <View
              testID="placement-rtl-zone"
              collapsable={false}
              pointerEvents="none"
              style={[styles.zone, { left: zoneLeft, width: zoneWidth }]}
            />
            <Popover>
              <Popover.Trigger asChild>
                <Button
                  testID="placement-rtl-trigger"
                  variant="secondary"
                  style={styles.rtlTrigger}
                >
                  RTL
                </Button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Overlay testID="placement-rtl-overlay" />
                <Popover.Content
                  testID="placement-rtl-content"
                  presentation="popover"
                  placement="bottom"
                  align="start"
                  width={CONTENT_WIDTH}
                  className="p-3"
                >
                  <Probe testID="placement-rtl-text" label="Scoped RTL" />
                </Popover.Content>
              </Popover.Portal>
            </Popover>
          </LayoutDirectionScope>
        </View>
      </View>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  zone: { position: 'absolute', top: -20, height: 200 },
  rtlTrigger: { width: TRIGGER_WIDTH, alignSelf: 'center' },
});
