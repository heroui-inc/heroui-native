import { Button, Dialog, Popover } from 'heroui-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * R11 — rapid toggling and closing mid-animation (rn-reusables #368/#390,
 * #405 comments).
 *
 * "Stress dialog" flips the dialog open/closed 10 times, every 60 ms, ending
 * closed, which closes it during its own entering animation. The screen must
 * end interactive with no stuck overlay: `rapid-toggle-taps` must keep
 * counting after the run.
 */
const TOGGLES = 10;
const INTERVAL_MS = 60;

export default function RapidToggleFixture() {
  const [isOpen, setIsOpen] = useState(false);
  const [taps, setTaps] = useState(0);
  const [status, setStatus] = useState('idle');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const runStress = () => {
    let remaining = TOGGLES;
    setStatus('running');
    timer.current = setInterval(() => {
      remaining -= 1;
      setIsOpen((open) => !open);
      if (remaining <= 0 && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
        setIsOpen(false);
        setStatus('done');
      }
    }, INTERVAL_MS);
  };

  return (
    <LabScreen
      id="rapid-toggle"
      title="Rapid toggle"
      description="Open and close overlays faster than their animations."
    >
      <View className="gap-3">
        <LabValue testID="rapid-toggle-status" label="Stress" value={status} />
        <LabValue
          testID="rapid-toggle-taps"
          label="Background taps"
          value={String(taps)}
        />
        <Button
          testID="rapid-toggle-background"
          variant="ghost"
          onPress={() => setTaps((count) => count + 1)}
        >
          Background tap target
        </Button>
        <Button testID="rapid-toggle-stress" onPress={runStress}>
          Stress dialog
        </Button>

        <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="rapid-toggle-dialog-content">
              <Dialog.Title>Flickering dialog</Dialog.Title>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>

        <Popover>
          <Popover.Trigger asChild>
            <Button testID="rapid-toggle-popover-trigger" variant="secondary">
              Tap me quickly
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content
              testID="rapid-toggle-popover-content"
              presentation="popover"
              width={220}
              className="p-4"
            >
              <AppText className="text-foreground">Popover</AppText>
            </Popover.Content>
          </Popover.Portal>
        </Popover>
      </View>
    </LabScreen>
  );
}
