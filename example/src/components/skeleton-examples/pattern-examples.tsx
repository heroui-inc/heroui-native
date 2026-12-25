import { Ionicons } from '@expo/vector-icons';
import { useLingui } from '@lingui/react/macro';
import {
  Button,
  Label,
  ListGroup,
  Separator,
  Skeleton,
  SkeletonGroup,
  Surface,
} from 'heroui-native';
import { Fragment, useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { withUniwind } from 'uniwind';
import { AppText } from '../app-text';
import { ACCOUNT, DELIVERY, IMAGES, THREADS, TRACK } from './data';
import { useFakeQuery, useSkeletonDemo } from './demo-context';
import { DemoSection } from './demo-section';

const StyledIonicons = withUniwind(Ionicons);

// ------------------------------------------------------------------------------

/** Labels are known, so only the values load */
const SettingsValues = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: account, isLoading, refetch } = useFakeQuery(ACCOUNT);

  const rows = [
    { label: t`Email`, value: account?.email, width: 'w-36' },
    { label: t`Plan`, value: account?.plan, width: 'w-20' },
    { label: t`Storage`, value: account?.storage, width: 'w-28' },
  ];

  return (
    <DemoSection title={t`Known labels, loading values`} onReload={refetch}>
      <ListGroup>
        {rows.map((row, index) => (
          <Fragment key={row.label}>
            {index > 0 && <Separator className="mx-4" />}
            <ListGroup.Item disabled={isLoading}>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>{row.label}</ListGroup.ItemTitle>
              </ListGroup.ItemContent>
              <Skeleton
                isLoading={isLoading}
                variant={variant}
                className={`h-4 rounded-md ${row.width}`}
              >
                <AppText className="text-sm text-muted">{row.value}</AppText>
              </Skeleton>
            </ListGroup.Item>
          </Fragment>
        ))}
      </ListGroup>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/** An edit form waits for the saved values */
const FormFields = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: account, isLoading, refetch } = useFakeQuery(ACCOUNT);

  return (
    <DemoSection title={t`Form fields`} onReload={refetch}>
      <View className="gap-1.5">
        <Label>{t`Email`}</Label>
        <Skeleton
          isLoading={isLoading}
          variant={variant}
          className="h-12 w-full rounded-2xl"
        >
          <View className="h-12 w-full justify-center rounded-2xl bg-field px-3">
            <AppText className="text-base text-foreground">
              {account?.email}
            </AppText>
          </View>
        </Skeleton>
      </View>
      <Skeleton
        isLoading={isLoading}
        variant={variant}
        className="h-12 w-full rounded-3xl"
      >
        <Button>{t`Save changes`}</Button>
      </Skeleton>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/** One number refreshes inside content that stays */
const InlineValues = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: delivery, isLoading, refetch } = useFakeQuery(DELIVERY);

  return (
    <DemoSection title={t`Inline in text and buttons`} onReload={refetch}>
      <View className="flex-row items-center gap-1.5">
        <AppText className="text-base text-foreground">{t`Arrives in`}</AppText>
        <Skeleton
          isLoading={isLoading}
          variant={variant}
          className="h-4 w-14 rounded-md"
        >
          <AppText className="text-base font-semibold text-foreground">
            {delivery?.eta}
          </AppText>
        </Skeleton>
      </View>
      <Button isDisabled={isLoading}>
        <Button.Label>{t`Pay`}</Button.Label>
        <Skeleton
          isLoading={isLoading}
          variant={variant}
          className="h-4 w-14 rounded-md bg-white/30"
          classNames={{ highlight: 'bg-white/40' }}
        >
          <Button.Label>{delivery?.price}</Button.Label>
        </Skeleton>
      </Button>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/**
 * The image has to be mounted to load, and Skeleton mounts its children only
 * once it is done, so here it covers the image instead of wrapping it.
 */
const ProgressiveImage = () => {
  const { t } = useLingui();
  const { variant, isPaused } = useSkeletonDemo();
  const { refetch, requestKey } = useFakeQuery(null);
  const [loadedKey, setLoadedKey] = useState<string>();

  return (
    <DemoSection title={t`Image until it has loaded`} onReload={refetch}>
      <View className="h-48 overflow-hidden rounded-3xl">
        <Image
          key={requestKey}
          source={{ uri: `${IMAGES.car}?v=${requestKey}-${IMAGE_SESSION}` }}
          className="h-full w-full"
          onLoad={() => setLoadedKey(requestKey)}
        />
        <Skeleton
          isLoading={isPaused || loadedKey !== requestKey}
          variant={variant}
          className="absolute inset-0"
        />
      </View>
    </DemoSection>
  );
};

/** Keeps the image out of the cache of an earlier launch */
const IMAGE_SESSION = Date.now();

// ------------------------------------------------------------------------------

/** Icons on the placeholders say what is coming */
const WithIcons = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: track, isLoading, refetch } = useFakeQuery(TRACK);

  return (
    <DemoSection title={t`Placeholder with an icon`} onReload={refetch}>
      <View className="h-40">
        <Skeleton
          isLoading={isLoading}
          variant={variant}
          className="h-40 w-full rounded-3xl"
        >
          <Image
            source={{ uri: track?.cover }}
            className="h-40 w-full rounded-3xl"
          />
        </Skeleton>
        {/* Skeleton has no slot for content while it loads */}
        <View
          className="absolute inset-0 items-center justify-center"
          pointerEvents="none"
        >
          <StyledIonicons
            name={isLoading ? 'image-outline' : 'play-circle'}
            size={isLoading ? 36 : 56}
            className={isLoading ? 'text-muted/60' : 'text-white'}
          />
        </View>
      </View>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/** New rows load under the ones already there */
const LoadMore = () => {
  const { t } = useLingui();
  const { variant, reloadCount } = useSkeletonDemo();
  const [count, setCount] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => setCount(1), [reloadCount]);

  useEffect(() => {
    if (!isLoadingMore) return;
    const timeout = setTimeout(() => {
      setIsLoadingMore(false);
      setCount((value) => value + 1);
    }, 1500);
    return () => clearTimeout(timeout);
  }, [isLoadingMore]);

  return (
    <DemoSection title={t`Load more`}>
      <Surface className="gap-3">
        {Array.from({ length: count }, (_, index) => (
          <View key={index} className="h-10 justify-center">
            <AppText className="text-base font-medium text-foreground">
              {THREADS[index % THREADS.length]!.name}
            </AppText>
            <AppText className="text-sm text-muted" numberOfLines={1}>
              {THREADS[index % THREADS.length]!.message}
            </AppText>
          </View>
        ))}
        <SkeletonGroup
          isLoading={isLoadingMore}
          isSkeletonOnly
          variant={variant}
          className="h-10 justify-between py-1"
        >
          <SkeletonGroup.Item className="h-4 w-28 rounded-md" />
          <SkeletonGroup.Item className="h-3 w-3/4 rounded-md" />
        </SkeletonGroup>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={isLoadingMore}
          onPress={() => setIsLoadingMore(true)}
        >
          {t`Load more`}
        </Button>
      </Surface>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

export const PatternExamples = () => (
  <>
    <SettingsValues />
    <FormFields />
    <InlineValues />
    <ProgressiveImage />
    <WithIcons />
    <LoadMore />
  </>
);
