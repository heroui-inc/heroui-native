import { Select } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LabScreen, LabValue } from '../../../components/portal-lab/lab-screen';

/**
 * R4 — scrolling inside portal content (#520, rn-reusables #344/#424).
 *
 * A popover Select with 30 items inside a height-capped ScrollView. The test
 * scrolls to item 25, selects it, and checks the value outside the portal.
 */
const ITEMS = Array.from({ length: 30 }, (_, index) => ({
  value: `item-${index + 1}`,
  label: `Item ${index + 1}`,
}));

type Option = { value: string; label: string };

export default function SelectScrollFixture() {
  const [value, setValue] = useState<Option | undefined>();

  return (
    <LabScreen
      id="select-scroll"
      title="Select scroll"
      description="A long Select list must scroll inside the portal."
    >
      <View className="gap-3">
        <LabValue
          testID="select-scroll-value"
          label="Selected"
          value={value?.label ?? 'none'}
        />
        <Select
          value={value}
          onValueChange={(next) => setValue(next as Option)}
        >
          <Select.Trigger testID="select-scroll-trigger">
            <Select.Value placeholder="Pick an item" />
            <Select.TriggerIndicator />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay />
            <Select.Content
              testID="select-scroll-content"
              presentation="popover"
              width="trigger"
            >
              <ScrollView
                testID="select-scroll-list"
                className="max-h-64"
                nestedScrollEnabled
              >
                {ITEMS.map((item) => (
                  <Select.Item
                    key={item.value}
                    testID={`select-scroll-${item.value}`}
                    value={item.value}
                    label={item.label}
                  />
                ))}
              </ScrollView>
            </Select.Content>
          </Select.Portal>
        </Select>
      </View>
    </LabScreen>
  );
}
