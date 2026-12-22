import { useLingui } from '@lingui/react/macro';
import { Button, Popover, type PopoverContentProps } from 'heroui-native';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../../components/app-text';
import useHeaderHeight from '../../../helpers/hooks/use-header-height';

/**
 * Popovers with an arrow, styled in different ways. In each the arrow reads
 * as part of the content: the same color, and the same border when the
 * content has one.
 */

/** One way to style the content and its arrow */
const Case = ({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) => (
  <View className="gap-2 py-4">
    <View className="gap-0.5">
      <AppText className="text-base font-medium text-foreground">
        {title}
      </AppText>
      <AppText className="text-sm text-muted">{note}</AppText>
    </View>
    <View className="flex-row flex-wrap items-center gap-3">{children}</View>
  </View>
);

/** A popover with an arrow: `content` styles the content, `arrow` is the arrow */
const ArrowPopover = ({
  label,
  arrow = <Popover.Arrow />,
  textClassName = 'text-sm text-foreground',
  ...content
}: {
  label: string;
  arrow?: ReactNode;
  textClassName?: string;
} & Pick<PopoverContentProps, 'className' | 'placement' | 'align'>) => {
  const { t } = useLingui();

  return (
    <Popover>
      <Popover.Trigger render={<Button variant="secondary" size="sm" />}>
        {label}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content width={230} {...content}>
          {arrow}
          <AppText className={textClassName}>
            {t`The arrow and the content read as one shape.`}
          </AppText>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
};

export default function PopoverArrowScreen() {
  const { t } = useLingui();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="px-5"
      contentContainerStyle={{
        paddingTop: headerHeight,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <Case
        title={t`Default`}
        note={t`No border on the content, no stroke on the arrow. The arrow has the content's color on each side.`}
      >
        <ArrowPopover label={t`Bottom`} placement="bottom" />
        <ArrowPopover label={t`Top`} placement="top" />
        <ArrowPopover label={t`Right`} placement="right" />
        <ArrowPopover label={t`Left`} placement="left" />
      </Case>

      <Case
        title={t`With a border`}
        note={t`The content has a border, and the arrow takes its color as a stroke.`}
      >
        <ArrowPopover
          label={t`Border`}
          className="border border-border"
          arrow={<Popover.Arrow strokeClassName="accent-border" />}
        />
        <ArrowPopover
          label={t`Accent, 2 px`}
          className="border-2 border-accent"
          arrow={
            <Popover.Arrow strokeClassName="accent-accent" strokeWidth={2} />
          }
        />
      </Case>

      <Case
        title={t`Another surface`}
        note={t`A dark content and an accent content, each with an arrow filled in the same color.`}
      >
        <ArrowPopover
          label={t`Dark`}
          className="bg-neutral-900"
          textClassName="text-sm text-white"
          arrow={<Popover.Arrow fillClassName="accent-neutral-900" />}
        />
        <ArrowPopover
          label={t`Accent`}
          className="bg-accent"
          textClassName="text-sm text-accent-foreground"
          arrow={<Popover.Arrow fillClassName="accent-accent" />}
        />
        <ArrowPopover
          label={t`Dark with a border`}
          className="border border-neutral-600 bg-neutral-900"
          textClassName="text-sm text-white"
          arrow={
            <Popover.Arrow
              fillClassName="accent-neutral-900"
              strokeClassName="accent-neutral-600"
            />
          }
        />
      </Case>

      <Case
        title={t`Shadow`}
        note={t`With no shadow, and with a stronger one. The shadow stays behind the arrow.`}
      >
        <ArrowPopover label={t`No shadow`} className="shadow-none" />
        <ArrowPopover label={t`Strong shadow`} className="shadow-2xl" />
      </Case>

      <Case title={t`Size`} note={t`A small and a large arrow.`}>
        <ArrowPopover
          label={t`Small`}
          arrow={<Popover.Arrow width={12} height={7} />}
        />
        <ArrowPopover
          label={t`Large`}
          arrow={<Popover.Arrow width={32} height={18} />}
        />
      </Case>

      <Case
        title={t`Alignment`}
        note={t`The arrow points at the trigger's center, also when the content is aligned to one of its ends.`}
      >
        <ArrowPopover label={t`Start`} align="start" />
        <ArrowPopover label={t`Center`} align="center" />
        <ArrowPopover label={t`End`} align="end" />
      </Case>
    </ScrollView>
  );
}
