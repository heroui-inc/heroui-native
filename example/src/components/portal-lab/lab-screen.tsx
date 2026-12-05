import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { AppText } from '../app-text';

/**
 * Shared shell for the portal-lab QA fixtures.
 *
 * Every fixture renders a root `testID` (`portal-lab-<id>-screen`) so argent
 * e2e tests can gate on screen identity after a deep link or navigation.
 * Fixtures are English-only on purpose: they are test harnesses, not demos.
 */
export function LabScreen({
  id,
  title,
  description,
  scroll = false,
  children,
}: {
  id: string;
  title: string;
  description: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  const header = (
    <View className="gap-1 mb-6">
      <AppText className="text-lg font-semibold text-foreground">
        {title}
      </AppText>
      <AppText className="text-sm text-muted">{description}</AppText>
    </View>
  );

  if (scroll) {
    return (
      <ScrollView
        testID={`portal-lab-${id}-screen`}
        contentContainerClassName="pt-28 pb-40 px-5"
        // The appearing indicator flash keeps e2e `idle` waits from settling.
        showsVerticalScrollIndicator={false}
      >
        {header}
        {children}
      </ScrollView>
    );
  }

  return (
    <View testID={`portal-lab-${id}-screen`} className="flex-1 pt-28 px-5">
      {header}
      {children}
    </View>
  );
}

/** A labelled row used by fixtures to expose state to argent as text. */
export function LabValue({
  testID,
  label,
  value,
}: {
  testID: string;
  label: string;
  value: string;
}) {
  return (
    <View className="flex-row gap-2 py-1">
      <AppText className="text-sm text-muted">{label}:</AppText>
      <AppText testID={testID} className="text-sm text-foreground">
        {value}
      </AppText>
    </View>
  );
}
