import { useLingui } from '@lingui/react/macro';
import {
  Button,
  ControlField,
  Label,
  Radio,
  RadioGroup,
  Surface,
  Tabs,
  type SkeletonAnimation,
} from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ScreenScrollView } from '../../../components/screen-scroll-view';
import { AppExamples } from '../../../components/skeleton-examples/app-examples';
import {
  SkeletonDemoProvider,
  useSkeletonDemo,
} from '../../../components/skeleton-examples/demo-context';
import { PatternExamples } from '../../../components/skeleton-examples/pattern-examples';
import { StyleExamples } from '../../../components/skeleton-examples/style-examples';

/** Controls the examples of the "Apps" and "Patterns" tabs */
const Controls = () => {
  const { t } = useLingui();
  const { variant, setVariant, isPaused, setIsPaused, reloadAll } =
    useSkeletonDemo();

  return (
    <Surface className="gap-4">
      <RadioGroup
        value={variant}
        onValueChange={(value) => setVariant(value as SkeletonAnimation)}
        className="flex-row gap-6"
      >
        <RadioGroup.Item value="shimmer">
          <Radio />
          <Label>{t`Shimmer`}</Label>
        </RadioGroup.Item>
        <RadioGroup.Item value="pulse">
          <Radio />
          <Label>{t`Pulse`}</Label>
        </RadioGroup.Item>
        <RadioGroup.Item value="none">
          <Radio />
          <Label>{t`None`}</Label>
        </RadioGroup.Item>
      </RadioGroup>
      <ControlField isSelected={isPaused} onSelectedChange={setIsPaused}>
        <View className="flex-1">
          <Label>{t`Keep loading`}</Label>
        </View>
        <ControlField.Indicator />
      </ControlField>
      <Button size="sm" variant="secondary" onPress={reloadAll}>
        {t`Reload all`}
      </Button>
    </Surface>
  );
};

/** Skeletons as real apps use them: screens, loading patterns, own styles */
export default function SkeletonExamplesScreen() {
  const { t } = useLingui();
  const [tab, setTab] = useState('apps');

  return (
    <SkeletonDemoProvider>
      <ScreenScrollView contentContainerClassName="gap-6">
        <Tabs value={tab} onValueChange={setTab} className="pt-4">
          <Tabs.List>
            <Tabs.Indicator />
            <Tabs.Trigger value="apps">
              <Tabs.Label>{t`Apps`}</Tabs.Label>
            </Tabs.Trigger>
            <Tabs.Trigger value="patterns">
              <Tabs.Label>{t`Patterns`}</Tabs.Label>
            </Tabs.Trigger>
            <Tabs.Trigger value="styles">
              <Tabs.Label>{t`Styles`}</Tabs.Label>
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs>
        {tab !== 'styles' && <Controls />}
        {tab === 'apps' && <AppExamples />}
        {tab === 'patterns' && <PatternExamples />}
        {tab === 'styles' && <StyleExamples />}
      </ScreenScrollView>
    </SkeletonDemoProvider>
  );
}
