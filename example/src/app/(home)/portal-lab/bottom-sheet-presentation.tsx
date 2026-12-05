import { Button, Menu, Popover, Select } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../../../components/app-text';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * R6 — `presentation="bottom-sheet"` for Popover, Menu and Select.
 *
 * These mount through the portal while closed (TrueSheet must exist before
 * `present()`), then present natively. Each must open, show its content and
 * close; the Select must report its value outside the portal.
 */
type Option = { value: string; label: string };

export default function BottomSheetPresentationFixture() {
  const [value, setValue] = useState<Option | undefined>();
  const [menuChoice, setMenuChoice] = useState('none');

  return (
    <LabScreen
      id="bottom-sheet-presentation"
      title="Bottom-sheet presentation"
      description="Popover, Menu and Select presented as native sheets."
    >
      <View className="gap-3">
        <LabValue
          testID="sheet-select-value"
          label="Select"
          value={value?.label ?? 'none'}
        />
        <LabValue testID="sheet-menu-value" label="Menu" value={menuChoice} />

        <Popover presentation="bottom-sheet">
          <Popover.Trigger asChild>
            <Button testID="sheet-popover-trigger" variant="secondary">
              Popover sheet
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content
              testID="sheet-popover-content"
              presentation="bottom-sheet"
            >
              <AppText testID="sheet-popover-text" className="text-foreground">
                Popover in a sheet
              </AppText>
              <Popover.Close testID="sheet-popover-close" />
            </Popover.Content>
          </Popover.Portal>
        </Popover>

        <Menu presentation="bottom-sheet">
          <Menu.Trigger asChild>
            <Button testID="sheet-menu-trigger" variant="secondary">
              Menu sheet
            </Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Overlay />
            <Menu.Content
              testID="sheet-menu-content"
              presentation="bottom-sheet"
            >
              <Menu.Item
                testID="sheet-menu-item-archive"
                onPress={() => setMenuChoice('archive')}
              >
                <Menu.ItemTitle>Archive</Menu.ItemTitle>
              </Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu>

        <Select
          presentation="bottom-sheet"
          value={value}
          onValueChange={(next) => setValue(next as Option)}
        >
          <Select.Trigger testID="sheet-select-trigger">
            <Select.Value placeholder="Select sheet" />
            <Select.TriggerIndicator />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay />
            <Select.Content
              testID="sheet-select-content"
              presentation="bottom-sheet"
            >
              <Select.Item
                testID="sheet-select-item-north"
                value="north"
                label="North"
              />
              <Select.Item
                testID="sheet-select-item-south"
                value="south"
                label="South"
              />
            </Select.Content>
          </Select.Portal>
        </Select>
      </View>
    </LabScreen>
  );
}
