import { useLingui } from '@lingui/react/macro';
import { Button, cn, ScrollShadow, Select, useThemeColor } from 'heroui-native';
import { useState } from 'react';
import { Keyboard, TextInput, useWindowDimensions, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../contexts/app-theme-context';
import { AppText } from '../app-text';
import { SelectBlurBackdrop } from './select-blur-backdrop';

type CountryOption = {
  value: string;
  label: string;
  flag: string;
  code: string;
};

/* eslint-disable lingui/no-unlocalized-strings -- Country names are proper
   nouns kept in their endonym form. */
const COUNTRIES: CountryOption[] = [
  { value: 'US', label: 'United States', flag: '🇺🇸', code: '+1' },
  { value: 'GB', label: 'United Kingdom', flag: '🇬🇧', code: '+44' },
  { value: 'CA', label: 'Canada', flag: '🇨🇦', code: '+1' },
  { value: 'AU', label: 'Australia', flag: '🇦🇺', code: '+61' },
  { value: 'DE', label: 'Germany', flag: '🇩🇪', code: '+49' },
  { value: 'FR', label: 'France', flag: '🇫🇷', code: '+33' },
  { value: 'JP', label: 'Japan', flag: '🇯🇵', code: '+81' },
  { value: 'CN', label: 'China', flag: '🇨🇳', code: '+86' },
  { value: 'IN', label: 'India', flag: '🇮🇳', code: '+91' },
  { value: 'BR', label: 'Brazil', flag: '🇧🇷', code: '+55' },
];
/* eslint-enable lingui/no-unlocalized-strings */

/**
 * Component containing the searchable select content and state logic.
 * Manages search query state, filtering, and UI rendering.
 */
const SearchableSelectContent = () => {
  const { t } = useLingui();
  const [searchQuery, setSearchQuery] = useState('');

  const { isDark } = useAppTheme();

  const [themeColorMuted, themeColorOverlay, themeColorSurface] = useThemeColor(
    ['muted', 'overlay', 'surface']
  );

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // In landscape, the title, search field and keyboard can hide all results.
  const compact = height < 520;
  const marginHorizontal = compact ? Math.max(insets.left, insets.right) : 0;
  // About half of the screen: the card and the keyboard fit together
  const dialogHeight = compact
    ? height - insets.top - 12 - insets.bottom - 40
    : (height - insets.top - 12) / 2;

  /**
   * Filters countries based on the search query.
   * Case-insensitive search on country labels.
   */
  const filteredCountries = COUNTRIES.filter((country) =>
    country.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  /**
   * Resets the search query.
   * Called when a country is selected.
   */
  const resetSearch = () => {
    setSearchQuery('');
  };

  // The search field opens the keyboard as the dialog appears. The content
  // moves up to stay clear of it on its own: no keyboard-avoiding view here.
  return (
    <Select.Content
      className={cn(
        'gap-2 rounded-3xl',
        compact && 'p-3 gap-1',
        isDark && 'bg-surface'
      )}
      style={{ height: dialogHeight, marginHorizontal }}
      animation={{
        entering: { duration: 250, easing: 'ease-out' },
        exiting: { duration: 200, easing: 'ease-in' },
      }}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Select.ListLabel maxFontSizeMultiplier={1}>
          {t`Country`}
        </Select.ListLabel>
        <Select.Close variant="ghost" />
      </View>
      <View className="w-full mb-2">
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t`Search country...`}
          placeholderTextColor={themeColorMuted}
          className="p-3 rounded-xl bg-surface-secondary/80 text-foreground rtl:text-right"
          autoFocus={!compact}
          // eslint-disable-next-line lingui/no-unlocalized-strings -- Native keyboard action, localized by the OS.
          returnKeyType="done"
          maxFontSizeMultiplier={1}
        />
      </View>
      <ScrollShadow
        className="flex-1"
        color={isDark ? themeColorSurface : themeColorOverlay}
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          {filteredCountries.map((country) => (
            <Select.Item
              key={country.value}
              value={country.value}
              label={country.label}
              onPress={() => {
                Keyboard.dismiss();
                resetSearch();
              }}
            >
              <View className="flex-row items-center gap-3 flex-1">
                <AppText className="text-2xl" maxFontSizeMultiplier={1}>
                  {country.flag}
                </AppText>
                <AppText
                  className="text-sm text-muted w-10"
                  maxFontSizeMultiplier={1}
                >
                  {country.code}
                </AppText>
                <AppText
                  className="text-base text-foreground flex-1"
                  maxFontSizeMultiplier={1}
                >
                  {country.label}
                </AppText>
              </View>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
          {filteredCountries.length === 0 && (
            <AppText
              className="text-muted text-center mt-8"
              maxFontSizeMultiplier={1}
            >
              {t`No countries found`}
            </AppText>
          )}
        </ScrollView>
      </ScrollShadow>
    </Select.Content>
  );
};

export function SearchableDialogSelect() {
  const { t } = useLingui();
  const [value, setValue] = useState<CountryOption | undefined>();

  return (
    <Select
      presentation="dialog"
      value={value}
      onValueChange={(newValue) => {
        const country = COUNTRIES.find((c) => c.value === newValue?.value);
        setValue(country);
      }}
      className="flex-1"
    >
      <Select.Trigger render={<Button variant="tertiary" />}>
        {value ? (
          <View className="flex-row items-center gap-2">
            <AppText className="text-base" maxFontSizeMultiplier={1}>
              {value.flag}
            </AppText>
            <AppText
              className="text-sm text-accent font-medium"
              maxFontSizeMultiplier={1}
            >
              {value.code}
            </AppText>
          </View>
        ) : (
          <AppText className="text-accent" maxFontSizeMultiplier={1}>
            {t`Dialog`}
          </AppText>
        )}
      </Select.Trigger>
      <Select.Portal>
        <SelectBlurBackdrop />
        <SearchableSelectContent />
      </Select.Portal>
    </Select>
  );
}
