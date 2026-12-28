import { memo, useState, type ReactElement } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { getNativePager } from '../../optional/pager-view';
import { PageContent } from '../../primitives/tabs';
import { usePageState, useTabsPager } from './tabs.pager.hooks';
import { tabsClassNames, tabsStyleSheet } from './tabs.styles';
import type { TabsContentProps, TabsPagerProps } from './tabs.types';

const createPager = () => Animated.createAnimatedComponent(getNativePager());
let cachedPager: ReturnType<typeof createPager> | undefined;
const getPager = () => (cachedPager ??= createPager());

const Page = memo(function Page({
  child,
  keys,
  position,
  radius,
  renderPlaceholder,
}: {
  child: ReactElement<TabsContentProps>;
  keys: readonly string[];
  position: number;
  radius: number;
  renderPlaceholder: TabsPagerProps['renderPlaceholder'];
}) {
  const state = usePageState(
    keys,
    position,
    radius,
    !!child.props.disableActivity
  );

  if (!state) return renderPlaceholder?.(child.props.value) ?? null;

  return (
    <PageContent
      {...child.props}
      isSelected={state === 'selected'}
      className={tabsClassNames.content({ className: child.props.className })}
    />
  );
});

export function TabsPager({ children, ...props }: TabsPagerProps) {
  const { dragging, ...pager } = useTabsPager(children);

  if (pager.initialPage < 0 || !pager.keys.length) return null;

  const radius =
    props.isLazy === false
      ? Infinity
      : Math.max(dragging ? 1 : 0, Math.floor(props.preloadDistance || 0));

  return <NativePager {...props} {...pager} radius={radius} />;
}

type PagerProps = Omit<TabsPagerProps, 'children'> &
  Omit<ReturnType<typeof useTabsPager>, 'dragging'> & { radius: number };

const NativePager = memo(function NativePager({
  pages,
  keys,
  initialPage,
  rtl,
  attach,
  onPageScroll,
  onPageSelected,
  onPageScrollStateChanged,
  isSwipeEnabled = true,
  radius,
  renderPlaceholder,
  style,
  className,
  testID,
}: PagerProps) {
  const [AnimatedPager] = useState(getPager);

  return (
    <View
      className={className}
      style={[tabsStyleSheet.pagerRoot, style]}
      testID={testID}
    >
      <AnimatedPager
        ref={attach}
        style={tabsStyleSheet.pager}
        layoutDirection={rtl ? 'rtl' : 'ltr'}
        initialPage={initialPage}
        scrollEnabled={isSwipeEnabled}
        onPageScroll={onPageScroll}
        onPageSelected={onPageSelected}
        onPageScrollStateChanged={onPageScrollStateChanged}
      >
        {pages.map((child, index) => (
          <View
            key={child.props.value}
            collapsable={false}
            style={tabsStyleSheet.page}
          >
            <Page
              child={child}
              keys={keys}
              position={index}
              radius={radius}
              renderPlaceholder={renderPlaceholder}
            />
          </View>
        ))}
      </AnimatedPager>
    </View>
  );
});
