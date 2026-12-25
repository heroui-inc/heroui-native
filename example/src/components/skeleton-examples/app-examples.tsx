import { Ionicons } from '@expo/vector-icons';
import { useLingui } from '@lingui/react/macro';
import {
  Avatar,
  Button,
  Card,
  Chip,
  cn,
  Separator,
  SkeletonGroup,
  Surface,
} from 'heroui-native';
import { Fragment } from 'react';
import { Image, View } from 'react-native';
import { withUniwind } from 'uniwind';
import { AppText } from '../app-text';
import {
  ARTICLE,
  MESSAGES,
  POST,
  PRODUCTS,
  PROFILE,
  THREADS,
  WALLET,
} from './data';
import { useFakeQuery, useSkeletonDemo } from './demo-context';
import { DemoSection } from './demo-section';

const StyledIonicons = withUniwind(Ionicons);

// ------------------------------------------------------------------------------

/** One tree for both states: every item wraps the content it stands for */
const FeedPost = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: post, isLoading, refetch } = useFakeQuery(POST);

  return (
    <DemoSection title={t`Feed post`} onReload={refetch}>
      <SkeletonGroup isLoading={isLoading} variant={variant}>
        <Card className="gap-4 p-4">
          <View className="flex-row items-center gap-3">
            <SkeletonGroup.Item className="size-10 rounded-full">
              <Avatar size="sm" alt={post?.author.name ?? ''}>
                <Avatar.Image source={{ uri: post?.author.avatar }} />
                <Avatar.Fallback />
              </Avatar>
            </SkeletonGroup.Item>
            {/* `my-*` pads each bar to the line height of the text it replaces */}
            <View className="flex-1">
              <SkeletonGroup.Item className="my-1 h-4 w-32 rounded-md">
                <AppText className="text-base font-semibold text-foreground">
                  {post?.author.name}
                </AppText>
              </SkeletonGroup.Item>
              <SkeletonGroup.Item className="my-1 h-3 w-20 rounded-md">
                <AppText className="text-sm text-muted">
                  {post?.author.handle}
                </AppText>
              </SkeletonGroup.Item>
            </View>
          </View>

          {/* Three bars become one text, so the two states are two branches */}
          {post ? (
            <AppText className="text-base text-foreground">{post.text}</AppText>
          ) : (
            <View>
              <SkeletonGroup.Item className="my-1 h-4 w-full rounded-md" />
              <SkeletonGroup.Item className="my-1 h-4 w-11/12 rounded-md" />
              <SkeletonGroup.Item className="my-1 h-4 w-2/3 rounded-md" />
            </View>
          )}

          <SkeletonGroup.Item className="h-44 w-full rounded-2xl">
            <Image
              source={{ uri: post?.image }}
              className="h-44 w-full rounded-2xl"
            />
          </SkeletonGroup.Item>

          <View className="flex-row gap-5">
            {(['heart-outline', 'chatbubble-outline'] as const).map((icon) => (
              <SkeletonGroup.Item key={icon} className="h-5 w-14 rounded-full">
                <View className="h-5 flex-row items-center gap-1.5">
                  <StyledIonicons
                    name={icon}
                    size={18}
                    className="text-muted"
                  />
                  <AppText className="text-sm text-muted">
                    {icon === 'heart-outline' ? post?.likes : post?.comments}
                  </AppText>
                </View>
              </SkeletonGroup.Item>
            ))}
          </View>
        </Card>
      </SkeletonGroup>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/** A list knows neither its length nor its rows while it loads */
const ThreadSkeleton = ({ messageClassName }: { messageClassName: string }) => {
  const { variant } = useSkeletonDemo();

  return (
    <SkeletonGroup
      isLoading
      variant={variant}
      className="flex-row items-center gap-3 py-3"
    >
      <SkeletonGroup.Item className="size-12 rounded-full" />
      <View className="flex-1">
        <SkeletonGroup.Item className="my-1 h-4 w-28 rounded-md" />
        <SkeletonGroup.Item
          className={cn('my-1 h-3 rounded-md', messageClassName)}
        />
      </View>
      <SkeletonGroup.Item className="h-3 w-9 rounded-md" />
    </SkeletonGroup>
  );
};

const THREAD_MESSAGE_WIDTHS = ['w-3/4', 'w-full', 'w-1/2'];

const Inbox = () => {
  const { t } = useLingui();
  const { data: threads, refetch } = useFakeQuery(THREADS);

  return (
    <DemoSection title={t`Message list`} onReload={refetch}>
      <Surface className="px-4 py-1">
        {threads
          ? threads.map((thread) => (
              <View
                key={thread.id}
                className="flex-row items-center gap-3 py-3"
              >
                <Avatar size="md" alt={thread.name}>
                  <Avatar.Image source={{ uri: thread.avatar }} />
                  <Avatar.Fallback />
                </Avatar>
                <View className="flex-1">
                  <AppText
                    className="text-base font-medium text-foreground"
                    numberOfLines={1}
                  >
                    {thread.name}
                  </AppText>
                  <AppText className="text-sm text-muted" numberOfLines={1}>
                    {thread.message}
                  </AppText>
                </View>
                <AppText className="text-xs text-muted">{thread.time}</AppText>
              </View>
            ))
          : THREAD_MESSAGE_WIDTHS.map((width) => (
              <ThreadSkeleton key={width} messageClassName={width} />
            ))}
      </Surface>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

/** Overlapping placeholders, and items that share their row's space */
const Profile = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: profile, isLoading, refetch } = useFakeQuery(PROFILE);

  const stats = [
    { label: t`Posts`, value: profile?.stats.posts },
    { label: t`Followers`, value: profile?.stats.followers },
    { label: t`Following`, value: profile?.stats.following },
  ];

  return (
    <DemoSection title={t`Profile header`} onReload={refetch}>
      <SkeletonGroup isLoading={isLoading} variant={variant}>
        <Card className="gap-4 overflow-hidden p-0 pb-4">
          <SkeletonGroup.Item className="h-28 w-full">
            <Image source={{ uri: profile?.cover }} className="h-28 w-full" />
          </SkeletonGroup.Item>

          {/* The fill is see-through: without this opaque ring the cover would
              show through the avatar's placeholder */}
          <View className="-mt-14 ms-4 self-start rounded-full bg-surface p-1">
            <SkeletonGroup.Item className="size-20 rounded-full">
              <Image
                source={{ uri: profile?.avatar }}
                className="size-20 rounded-full"
              />
            </SkeletonGroup.Item>
          </View>

          <View className="px-4">
            <SkeletonGroup.Item className="my-1 h-5 w-40 rounded-md">
              <AppText className="text-xl font-semibold text-foreground">
                {profile?.name}
              </AppText>
            </SkeletonGroup.Item>
            <SkeletonGroup.Item className="my-1 h-3 w-64 rounded-md">
              <AppText className="text-sm text-muted">{profile?.bio}</AppText>
            </SkeletonGroup.Item>
          </View>

          <View className="flex-row px-4">
            {stats.map((stat) => (
              <View key={stat.label} className="flex-1">
                <SkeletonGroup.Item className="my-1 h-5 w-12 rounded-md">
                  <AppText className="text-lg font-semibold text-foreground">
                    {stat.value}
                  </AppText>
                </SkeletonGroup.Item>
                {/* Known up front, so it does not load */}
                <AppText className="text-xs text-muted">{stat.label}</AppText>
              </View>
            ))}
          </View>

          <View className="flex-row gap-3 px-4">
            {/* Layout classes go to both states: `className` styles only the
                placeholder, `classNames.content` only the loaded wrapper */}
            <SkeletonGroup.Item
              className="h-10 flex-1 rounded-2xl"
              classNames={{ content: 'flex-1' }}
            >
              <Button size="sm">{t`Follow`}</Button>
            </SkeletonGroup.Item>
            <SkeletonGroup.Item
              className="h-10 flex-1 rounded-2xl"
              classNames={{ content: 'flex-1' }}
            >
              <Button size="sm" variant="secondary">{t`Message`}</Button>
            </SkeletonGroup.Item>
          </View>
        </Card>
      </SkeletonGroup>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

type Product = (typeof PRODUCTS)[number];

/** The card draws both states, so the grid can render it without a product */
const ProductCard = ({ product }: { product: Product | undefined }) => {
  const { variant } = useSkeletonDemo();

  return (
    <SkeletonGroup
      isLoading={!product}
      variant={variant}
      className="flex-1 gap-2"
    >
      <SkeletonGroup.Item className="aspect-square w-full rounded-2xl">
        <Image
          source={{ uri: product?.image }}
          className="aspect-square w-full rounded-2xl"
        />
        {product?.badge && (
          <Chip size="sm" color="danger" className="absolute start-2 top-2">
            {product.badge}
          </Chip>
        )}
      </SkeletonGroup.Item>
      <View>
        <SkeletonGroup.Item className="my-1 h-3 w-full rounded-md">
          <AppText className="text-sm text-foreground" numberOfLines={1}>
            {product?.name}
          </AppText>
        </SkeletonGroup.Item>
        <SkeletonGroup.Item className="my-1 h-4 w-14 rounded-md">
          <AppText className="text-base font-semibold text-foreground">
            {product?.price}
          </AppText>
        </SkeletonGroup.Item>
      </View>
    </SkeletonGroup>
  );
};

const ProductGrid = () => {
  const { t } = useLingui();
  const { data: products, refetch } = useFakeQuery(PRODUCTS);

  return (
    <DemoSection title={t`Product grid`} onReload={refetch}>
      <View className="flex-row gap-4">
        {(products ?? [undefined, undefined]).map((product, index) => (
          <ProductCard key={index} product={product} />
        ))}
      </View>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const BAR_HEIGHTS = [50, 70, 40, 90, 60, 80, 55];

/** On a colored surface the default gray fill has to be replaced */
const Wallet = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: wallet, isLoading, refetch } = useFakeQuery(WALLET);

  return (
    <DemoSection title={t`Wallet`} onReload={refetch}>
      <SkeletonGroup
        isLoading={isLoading}
        variant={variant}
        classNames={{ highlight: 'bg-white/25' }}
        className="gap-4 rounded-3xl bg-accent p-5"
      >
        <View>
          <AppText className="text-sm text-white/80">{t`Balance`}</AppText>
          <SkeletonGroup.Item className="my-1 h-7 w-44 rounded-lg bg-white/20">
            <AppText className="text-3xl font-semibold text-white">
              {wallet?.balance}
            </AppText>
          </SkeletonGroup.Item>
        </View>
        <View className="h-20 flex-row items-end gap-2">
          {BAR_HEIGHTS.map((height, index) => (
            <SkeletonGroup.Item
              key={index}
              className="flex-1 rounded-md bg-white/20"
              classNames={{ content: 'h-full flex-1 justify-end' }}
              style={{ height: `${height}%` }}
            >
              <View
                className="rounded-md bg-white"
                style={{ height: `${wallet?.week[index] ?? 0}%` }}
              />
            </SkeletonGroup.Item>
          ))}
        </View>
      </SkeletonGroup>

      <Surface className="px-4 py-1">
        {(wallet?.transactions ?? [undefined, undefined]).map((item, index) => (
          <Fragment key={index}>
            {index > 0 && <Separator />}
            <SkeletonGroup
              isLoading={isLoading}
              variant={variant}
              className="flex-row items-center py-3"
            >
              <View className="flex-1">
                <SkeletonGroup.Item className="my-1 h-4 w-28 rounded-md">
                  <AppText className="text-base text-foreground">
                    {item?.title}
                  </AppText>
                </SkeletonGroup.Item>
                <SkeletonGroup.Item className="my-1 h-3 w-16 rounded-md">
                  <AppText className="text-sm text-muted">{item?.date}</AppText>
                </SkeletonGroup.Item>
              </View>
              <SkeletonGroup.Item className="h-4 w-16 rounded-md">
                <AppText className="text-base font-medium text-foreground">
                  {item?.amount}
                </AppText>
              </SkeletonGroup.Item>
            </SkeletonGroup>
          </Fragment>
        ))}
      </Surface>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const PARAGRAPH = ['w-full', 'w-full', 'w-11/12', 'w-full', 'w-3/5'];

const Article = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: article, refetch } = useFakeQuery(ARTICLE);

  return (
    <DemoSection title={t`Article`} onReload={refetch}>
      {article ? (
        <View className="gap-3">
          <Chip size="sm" variant="soft">
            {article.tag}
          </Chip>
          <AppText className="text-2xl font-bold text-foreground">
            {article.title}
          </AppText>
          <AppText className="text-sm text-muted">{article.author}</AppText>
          <AppText className="text-base text-foreground">
            {article.body}
          </AppText>
        </View>
      ) : (
        <SkeletonGroup isLoading variant={variant} className="gap-3">
          <SkeletonGroup.Item className="h-6 w-16 rounded-full" />
          <View>
            <SkeletonGroup.Item className="my-1 h-6 w-full rounded-lg" />
            <SkeletonGroup.Item className="my-1 h-6 w-1/2 rounded-lg" />
          </View>
          <SkeletonGroup.Item className="my-1 h-3 w-20 rounded-md" />
          <View>
            {PARAGRAPH.map((width, index) => (
              <SkeletonGroup.Item
                key={index}
                className={cn('my-1 h-4 rounded-md', width)}
              />
            ))}
          </View>
        </SkeletonGroup>
      )}
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

const BUBBLE_WIDTHS = ['w-3/5', 'w-1/2', 'w-2/3'];

const Chat = () => {
  const { t } = useLingui();
  const { variant } = useSkeletonDemo();
  const { data: messages, refetch } = useFakeQuery(MESSAGES);

  return (
    <DemoSection title={t`Chat`} onReload={refetch}>
      <View className="gap-2">
        {messages
          ? messages.map(({ id, isMine, text }) => (
              <View
                key={id}
                className={cn(
                  'max-w-4/5 rounded-3xl px-4 py-2.5',
                  isMine
                    ? 'self-end rounded-ee-md bg-accent'
                    : 'self-start rounded-es-md bg-surface'
                )}
              >
                <AppText
                  className={cn(
                    'text-base',
                    isMine ? 'text-accent-foreground' : 'text-foreground'
                  )}
                >
                  {text}
                </AppText>
              </View>
            ))
          : BUBBLE_WIDTHS.map((width, index) => (
              <SkeletonGroup key={width} isLoading variant={variant}>
                <SkeletonGroup.Item
                  className={cn(
                    'h-11 rounded-3xl',
                    width,
                    index % 2
                      ? 'self-end rounded-ee-md bg-accent/20'
                      : 'self-start rounded-es-md'
                  )}
                />
              </SkeletonGroup>
            ))}
      </View>
    </DemoSection>
  );
};

// ------------------------------------------------------------------------------

export const AppExamples = () => (
  <>
    <FeedPost />
    <Inbox />
    <Profile />
    <ProductGrid />
    <Wallet />
    <Article />
    <Chat />
  </>
);
