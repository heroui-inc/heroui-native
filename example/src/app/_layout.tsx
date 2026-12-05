import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import {
  Saira_400Regular,
  Saira_500Medium,
  Saira_600SemiBold,
  Saira_700Bold,
} from '@expo-google-fonts/saira';
import {
  SNPro_400Regular,
  SNPro_500Medium,
  SNPro_600SemiBold,
  SNPro_700Bold,
} from '@expo-google-fonts/sn-pro';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import '../layer-test/dump'; // TEMPORARY: layer-test harness, do not commit
// Must be imported before any other i18n module so `Intl` is patched in time.
import '../i18n/polyfills';

import { I18nProvider } from '@lingui/react';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { HeroUINativeProvider } from 'heroui-native';
import { useCallback } from 'react';
import { LogBox, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  KeyboardAvoidingView,
  KeyboardProvider,
} from 'react-native-keyboard-controller';
import { LayoutDirection } from 'uniwind';
import '../../global.css';
import {
  AppLocaleProvider,
  useAppLocale,
} from '../contexts/app-locale-context';
import { AppThemeProvider } from '../contexts/app-theme-context';
import { i18n } from '../i18n/i18n';
import { TransText } from '../i18n/trans-text';

// argent e2e runs start Metro with EXPO_PUBLIC_E2E=1: hide the LogBox banner so
// it cannot cover controls or make snapshots flaky. Warnings still reach the
// console, where the e2e checks read them through the debugger log registry.
if (process.env.EXPO_PUBLIC_E2E === '1') {
  LogBox.ignoreAllLogs();
}

SplashScreen.setOptions({
  duration: 300,
  fade: true,
});

/**
 * Component that wraps app content inside KeyboardProvider
 * Contains the contentWrapper and HeroUINativeProvider configuration
 */
function AppContent() {
  const { isRTL } = useAppLocale();

  const contentWrapper = useCallback(
    (children: React.ReactNode) => (
      <KeyboardAvoidingView
        pointerEvents="box-none"
        behavior="padding"
        keyboardVerticalOffset={12}
        className="flex-1"
      >
        {children}
      </KeyboardAvoidingView>
    ),
    []
  );

  return (
    <AppThemeProvider>
      <I18nProvider i18n={i18n} defaultComponent={TransText}>
        {/*
         * LayoutDirection provides the scoped direction context for uniwind
         * `rtl:` variants. Its own `display: contents` wrapper is skipped by
         * Yoga on RN 0.86, so the `direction` style that actually flips the
         * layout must live on a real View below it.
         */}
        <LayoutDirection rtl={isRTL}>
          <View
            className="flex-1"
            style={isRTL ? styles.directionRTL : styles.directionLTR}
          >
            <HeroUINativeProvider
              config={{
                textProps: {
                  maxFontSizeMultiplier: 2,
                },
                toast: {
                  contentWrapper,
                },
                devInfo: {
                  stylingPrinciples: false,
                },
                isRTL,
              }}
            >
              <Slot />
            </HeroUINativeProvider>
          </View>
        </LayoutDirection>
      </I18nProvider>
    </AppThemeProvider>
  );
}

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Saira_400Regular,
    Saira_500Medium,
    Saira_600SemiBold,
    Saira_700Bold,
    SNPro_400Regular,
    SNPro_500Medium,
    SNPro_600SemiBold,
    SNPro_700Bold,
  });

  /**
   * Render only once the fonts are registered. Text laid out before that is
   * measured with the fallback font, which is narrower, so labels such as
   * button titles end up clipped once the real font draws.
   */
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <AppLocaleProvider>
          <AppContent />
        </AppLocaleProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  directionLTR: {
    direction: 'ltr',
  },
  directionRTL: {
    direction: 'rtl',
  },
});
