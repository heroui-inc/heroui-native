import { useLingui } from '@lingui/react/macro';
import {
  Button,
  Skeleton,
  SkeletonGroup,
  type SkeletonProps,
} from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { FadeInDown, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { AppText } from '../app-text';
import { DemoSection } from './demo-section';

/** A skeleton with its name under it */
const Swatch = ({ label, ...props }: SkeletonProps & { label: string }) => (
  <View className="gap-1.5">
    <Skeleton {...props} />
    <AppText className="text-xs text-muted">{label}</AppText>
  </View>
);

// ------------------------------------------------------------------------------

const Colors = () => {
  const { t } = useLingui();

  return (
    <DemoSection title={t`Colors`}>
      <Swatch label={t`Default`} className="h-14 rounded-2xl" />
      <Swatch
        label={t`Brand tint`}
        className="h-14 rounded-2xl bg-accent/15"
        classNames={{ highlight: 'bg-accent/25' }}
      />
      <Swatch
        label={t`Strong highlight`}
        className="h-14 rounded-2xl bg-surface-tertiary"
        classNames={{ highlight: 'bg-white dark:bg-white/20' }}
      />
      <Swatch
        label={t`Dark highlight`}
        className="h-14 rounded-2xl"
        classNames={{ highlight: 'bg-black/15 dark:bg-black/40' }}
      />
      <Swatch
        label={t`Outline`}
        className="h-14 rounded-2xl border border-border bg-transparent"
        classNames={{ highlight: 'bg-muted/20' }}
      />
      <Swatch
        label={t`Tinted pulse`}
        variant="pulse"
        className="h-14 rounded-2xl bg-success/30"
      />
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const Shapes = () => {
  const { t } = useLingui();

  return (
    <DemoSection title={t`Shapes`}>
      <SkeletonGroup className="flex-row flex-wrap items-center gap-4">
        <SkeletonGroup.Item className="size-14" />
        <SkeletonGroup.Item className="size-14 rounded-2xl" />
        <SkeletonGroup.Item className="size-14 rounded-full" />
        <SkeletonGroup.Item className="h-8 w-20 rounded-full" />
        <SkeletonGroup.Item className="h-14 w-24 rounded-t-3xl" />
        <SkeletonGroup.Item className="size-14 rotate-45 scale-75 rounded-xl" />
      </SkeletonGroup>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const Timing = () => {
  const { t } = useLingui();

  return (
    <DemoSection title={t`Timing`}>
      <Swatch
        label={t`Slow and calm`}
        className="h-10 rounded-xl"
        animation={{ duration: 3000 }}
      />
      <Swatch
        label={t`Fast`}
        className="h-10 rounded-xl"
        animation={{ duration: 700 }}
      />
      <Swatch
        label={t`Eased sweep`}
        className="h-10 rounded-xl"
        animation={{ duration: 1800, easing: 'ease-in-out' }}
      />
      <Swatch
        label={t`Quick pulse`}
        variant="pulse"
        className="h-10 rounded-xl"
        animation={{ duration: 450 }}
      />
      <Swatch
        label={t`No animation`}
        animation={false}
        className="h-10 rounded-xl"
      />
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const WAVE = [0, 1, 2, 3, 4];

/** The group has one timing, so each item repeats it to add its delay */
const Wave = () => {
  const { t } = useLingui();

  return (
    <DemoSection title={t`Staggered pulse`}>
      <SkeletonGroup variant="pulse" className="gap-3">
        {WAVE.map((index) => (
          <SkeletonGroup.Item
            key={index}
            className="h-6 w-full rounded-lg"
            animation={{ duration: 800, delay: index * 150 }}
          />
        ))}
      </SkeletonGroup>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const Swap = () => {
  const { t } = useLingui();
  const [isLoading, setIsLoading] = useState(true);

  const presets: { label: string; animation: SkeletonProps['animation'] }[] = [
    { label: t`Default fade`, animation: undefined },
    {
      label: t`Slide in`,
      animation: { entering: FadeInDown.duration(350), exiting: FadeOut },
    },
    { label: t`Zoom`, animation: { entering: ZoomIn, exiting: ZoomOut } },
    { label: t`Slow fade`, animation: { entering: { duration: 1000 } } },
  ];

  return (
    <DemoSection title={t`Swap to content`}>
      <View className="flex-row flex-wrap gap-3">
        {presets.map(({ label, animation }) => (
          <View key={label} className="h-16 w-[47%]">
            <Skeleton
              isLoading={isLoading}
              animation={animation}
              className="h-16 w-full rounded-2xl"
            >
              <View className="h-16 w-full items-center justify-center rounded-2xl bg-accent">
                <AppText className="text-sm font-medium text-accent-foreground">
                  {label}
                </AppText>
              </View>
            </Skeleton>
          </View>
        ))}
      </View>
      <Button
        size="sm"
        variant="secondary"
        onPress={() => setIsLoading((value) => !value)}
      >
        {isLoading ? t`Show content` : t`Show skeletons`}
      </Button>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

export const StyleExamples = () => (
  <>
    <Colors />
    <Shapes />
    <Timing />
    <Wave />
    <Swap />
  </>
);
