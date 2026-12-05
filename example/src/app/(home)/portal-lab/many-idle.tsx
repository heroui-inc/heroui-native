import { Button, Popover } from 'heroui-native';
import { FlatList, View } from 'react-native';
import { AppText } from '../../../components/app-text';

/**
 * R13 — many idle overlays (#446).
 *
 * Fifty rows each own a closed Popover. Closed portals must mount nothing, so
 * scrolling stays smooth and opening one row's popover renders only that one.
 * Used for the profiler before/after comparison.
 */
const ROWS = Array.from({ length: 50 }, (_, index) => index + 1);

function Row({ index }: { index: number }) {
  return (
    <View className="flex-row items-center justify-between py-2">
      <AppText className="text-foreground">Row {index}</AppText>
      <Popover>
        <Popover.Trigger asChild>
          <Button
            testID={`many-idle-trigger-${index}`}
            size="sm"
            variant="secondary"
          >
            Info
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Overlay />
          <Popover.Content
            testID={`many-idle-content-${index}`}
            presentation="popover"
            width={220}
            className="p-4"
          >
            <AppText className="text-foreground">
              Details for row {index}
            </AppText>
          </Popover.Content>
        </Popover.Portal>
      </Popover>
    </View>
  );
}

export default function ManyIdleFixture() {
  return (
    <FlatList
      testID="portal-lab-many-idle-screen"
      data={ROWS}
      keyExtractor={(item) => String(item)}
      renderItem={({ item }) => <Row index={item} />}
      contentContainerClassName="pt-28 pb-40 px-5"
      ListHeaderComponent={
        <AppText className="text-lg font-semibold text-foreground mb-4">
          Many idle overlays
        </AppText>
      }
    />
  );
}
