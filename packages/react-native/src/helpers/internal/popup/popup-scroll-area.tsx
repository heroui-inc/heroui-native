import type { ComponentRef, ReactNode, Ref } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

/**
 * How far content may reach past the sides of the scroll area. A scroll
 * view clips on every side; the list of a popup card should clip only
 * where it scrolls, so that a full-width row (a separator with a negative
 * margin) still reaches the card's edges across the card's padding.
 */
const SIDE_ROOM = 1000;

export type PopupScrollAreaRef = ComponentRef<typeof ScrollView>;

/**
 * The list area of a popup card. When the card is limited to the room on
 * screen, the items scroll inside it; a press on an item while the
 * keyboard is up selects it.
 *
 * It clips its content at the top and the bottom only: the scroll view
 * itself does not clip, and a wrapper that is much wider than the card
 * does. On the web a scroll container cannot clip on one axis only, so
 * there the scroll view clips on every side.
 */
export function PopupScrollArea({
  ref,
  children,
}: {
  ref?: Ref<PopupScrollAreaRef>;
  children: ReactNode;
}) {
  const scrollView = (
    <ScrollView
      ref={ref}
      style={Platform.OS === 'web' ? undefined : styles.scrollView}
      alwaysBounceVertical={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );

  if (Platform.OS === 'web') {
    return scrollView;
  }

  return (
    // box-none: the room at the sides is not part of the card, a press
    // there belongs to what is under it
    <View pointerEvents="box-none" style={styles.clip}>
      {scrollView}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    flexShrink: 1,
    overflow: 'hidden',
    marginHorizontal: -SIDE_ROOM,
    paddingHorizontal: SIDE_ROOM,
  },
  scrollView: {
    overflow: 'visible',
  },
});
