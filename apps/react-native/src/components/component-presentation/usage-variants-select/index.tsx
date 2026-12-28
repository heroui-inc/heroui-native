import { useLingui } from '@lingui/react/macro';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { colorKit, Select, useThemeColor } from 'heroui-native';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import type { UsageVariant } from '../types';
import { BlurBackdrop } from './blur-backdrop';
import { CloseButton } from './close-button';
import { SelectContentContainer } from './select-content-container';
import { SelectItem } from './select-item';
import { TriggerButton } from './trigger-button';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);
const StyledAnimatedScrollView = withUniwind(AnimatedScrollView);

type Props = {
  data: UsageVariant[];
  variant: UsageVariant;
  setVariant: (variant: UsageVariant) => void;
  listRef: React.RefObject<FlatList<UsageVariant> | null>;
};

export const UsageVariantsSelect = ({
  data,
  variant,
  setVariant,
  listRef,
}: Props) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const { t } = useLingui();

  const themeColorSurface = useThemeColor('surface');

  /**
   * `Select` works with plain `{ value, label }` options, while a
   * `UsageVariant` carries a Lingui descriptor plus its rendered content.
   * Resolve the descriptor here so the picker follows the active locale.
   */
  const toSelectOption = (usageVariant: UsageVariant) => ({
    value: usageVariant.value,
    label: t(usageVariant.label),
  });

  const firstVariant = data[0];

  return (
    <Select
      presentation="dialog"
      value={toSelectOption(variant)}
      onValueChange={(value) => {
        const variantValue = data.find((m) => m.value === value?.value);

        if (!variantValue) {
          return;
        }

        setVariant(variantValue);
        setTimeout(() => {
          listRef.current?.scrollToIndex({
            index: data.indexOf(variantValue),
            animated: false,
          });
        }, 0);
      }}
      defaultValue={firstVariant ? toSelectOption(firstVariant) : undefined}
    >
      <Select.Trigger
        render={<Pressable />}
        isDisabled={data.length === 1}
        hitSlop={12}
        onPress={() => {
          if (Platform.OS === 'ios') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }}
      >
        <TriggerButton />
      </Select.Trigger>
      <Select.Portal>
        {Platform.OS === 'android' ? (
          <Select.Overlay className="bg-background" />
        ) : (
          <BlurBackdrop />
        )}

        <SelectContentContainer>
          <StyledAnimatedScrollView
            entering={SlideInDown.withInitialValues({
              originY: 100,
            })
              .springify()
              .damping(80)
              .stiffness(1000)}
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-2 px-4"
            contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
          >
            <Select.Close
              className="h-auto w-auto bg-transparent"
              feedbackVariant="scale"
            >
              <View style={{ height: insets.top + screenHeight * 0.25 }} />
            </Select.Close>
            {data.map((m) => (
              <SelectItem key={m.value} data={m} />
            ))}
          </StyledAnimatedScrollView>
          <LinearGradient
            colors={[
              themeColorSurface,
              colorKit.setAlpha(themeColorSurface, 0).hex(),
            ]}
            style={[styles.topGradient, { height: insets.top + 100 }]}
          />
          <LinearGradient
            colors={[
              colorKit.setAlpha(themeColorSurface, 0).hex(),
              themeColorSurface,
            ]}
            style={[styles.bottomGradient, { height: insets.bottom + 100 }]}
          />
          <CloseButton />
        </SelectContentContainer>
      </Select.Portal>
    </Select>
  );
};

const styles = StyleSheet.create({
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
});
