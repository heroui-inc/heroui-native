import { useLingui } from '@lingui/react/macro';
import { Button } from 'heroui-native';
import { type FC, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { AppText } from '../app-text';

type DemoSectionProps = PropsWithChildren<{
  title: string;
  /** Shows a reload button for the section's own request */
  onReload?: () => void;
}>;

export const DemoSection: FC<DemoSectionProps> = ({
  title,
  onReload,
  children,
}) => {
  const { t } = useLingui();

  return (
    <View className="gap-3">
      <View className="h-10 flex-row items-center justify-between">
        <AppText className="text-base font-semibold text-foreground">
          {title}
        </AppText>
        {onReload && (
          <Button size="sm" variant="ghost" onPress={onReload}>
            <Button.Label maxFontSizeMultiplier={1.2}>{t`Reload`}</Button.Label>
          </Button>
        )}
      </View>
      {children}
    </View>
  );
};
