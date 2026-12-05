import { Select } from 'heroui-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '../../../components/app-text';

/**
 * D#397 — Select inside a ScrollView with `contentContainerStyle` padding.
 *
 * The reporter saw the popover rendered too low, as if the padding were added
 * twice. The argent test snapshots the open popover and checks it is anchored
 * directly below the trigger.
 */
export default function PaddedScrollFixture() {
  return (
    <ScrollView
      testID="portal-lab-padded-scroll-screen"
      contentContainerStyle={styles.content}
    >
      <AppText className="text-lg font-semibold text-foreground mb-4">
        Padded ScrollView
      </AppText>
      <View className="h-40" />
      <Select>
        <Select.Trigger testID="padded-scroll-select-trigger">
          <Select.Value placeholder="Open select" />
          <Select.TriggerIndicator />
        </Select.Trigger>
        <Select.Portal>
          <Select.Overlay />
          <Select.Content
            testID="padded-scroll-select-content"
            presentation="popover"
            width="trigger"
          >
            <Select.Item
              testID="padded-scroll-select-one"
              value="one"
              label="One"
            />
            <Select.Item value="two" label="Two" />
            <Select.Item value="three" label="Three" />
          </Select.Content>
        </Select.Portal>
      </Select>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 140,
    paddingHorizontal: 20,
    paddingBottom: 400,
  },
});
