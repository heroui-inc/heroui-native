/**
 * Type tests for the Tabs' public API, checked by `yarn typecheck` (the
 * assertions are no-ops at runtime). Imports are type-only, so Jest never
 * loads the styled Tabs (Reanimated, uniwind).
 */
import { expectTypeOf } from 'expect-type';
import type { Ref, RefObject } from 'react';
import type {
  PressableRef,
  ScrollViewRef,
  ViewRef,
} from '../../../helpers/internal/types';
import type {
  MeasurementsContextValue,
  TabsContentProps,
  TabsContextValue,
  TabsProps,
  TabsRootRef,
  TabsScrollToTabOptions,
  TabsScrollViewProps,
  TabsScrollViewRef,
  TabsSubscribeOptions,
  TabsTriggerContextValue,
  TabsTriggerProps,
  TabsTriggerRenderProps,
  TabsValue,
} from '../tabs.types';

type TabsModule = typeof import('../tabs');
type TabsComponent = TabsModule['default'];

/** Never called: holds expressions that are only type-checked. */
function typeOnly(Tabs: TabsComponent) {
  // Uncontrolled: no value, no handler.
  Tabs({ defaultValue: 'general' });
  // Controlled.
  Tabs({ value: 'general', onValueChange: (value) => value.toUpperCase() });

  // @ts-expect-error the value is a string
  Tabs({ value: 1 });

  Tabs.Trigger({
    value: 'general',
    children: (props) => {
      expectTypeOf(props).toEqualTypeOf<TabsTriggerRenderProps>();
      return null;
    },
  });

  // @ts-expect-error a trigger needs a value
  Tabs.Trigger({});

  // @ts-expect-error `forceMount` was removed: panels are kept by `<Activity>`
  Tabs.Content({ value: 'general', forceMount: true });

  Tabs.Pager({
    children: null,
    preloadDistance: 1,
    isLazy: true,
    isSwipeEnabled: false,
    renderPlaceholder: (value) => {
      expectTypeOf(value).toEqualTypeOf<string>();
      return value;
    },
  });

  // @ts-expect-error The selected value belongs to the Tabs root.
  Tabs.Pager({ children: null, initialPage: 1 });

  // Opting out of `<Activity>` per panel.
  Tabs.Content({ value: 'general', disableActivity: true });

  // @ts-expect-error `disableActivity` is a boolean
  Tabs.Content({ value: 'general', disableActivity: 'yes' });

  // Space between scrolling triggers (they are virtualized list items).
  Tabs.ScrollView({ gap: 4, scrollAlign: 'center' });

  // @ts-expect-error `gap` is a number of points, not a class
  Tabs.ScrollView({ gap: 'gap-1' });

  Tabs.ScrollView({
    // @ts-expect-error anchoring would drag the strip with the indicator
    maintainVisibleContentPosition: { minIndexForVisible: 0 },
  });
}

describe('Tabs types', () => {
  it('makes the root controlled or uncontrolled', () => {
    expectTypeOf<TabsProps['value']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<TabsProps['defaultValue']>().toEqualTypeOf<
      string | undefined
    >();
    expectTypeOf<NonNullable<TabsProps['onValueChange']>>()
      .parameter(0)
      .toEqualTypeOf<string>();
    expectTypeOf(typeOnly).toBeFunction();
  });

  it('types the ref methods', () => {
    expectTypeOf<TabsProps['ref']>().toEqualTypeOf<
      Ref<TabsRootRef> | undefined
    >();
    expectTypeOf<TabsRootRef>().toExtend<ViewRef>();
    expectTypeOf<TabsRootRef['getValue']>().returns.toEqualTypeOf<TabsValue>();
    expectTypeOf<TabsRootRef['subscribe']>()
      .parameter(0)
      .toEqualTypeOf<TabsSubscribeOptions>();
    expectTypeOf<TabsSubscribeOptions['callback']>().parameters.toEqualTypeOf<
      [TabsValue, TabsValue]
    >();
  });

  it('takes the subscription hook with a ref object', () => {
    expectTypeOf<TabsModule['useTabsSubscription']>().parameters.toEqualTypeOf<
      [RefObject<TabsRootRef | null>, TabsSubscribeOptions]
    >();
  });

  it('exposes plain values from the hooks, never the store', () => {
    // Signals and store settings are internal: a new key here (`config`,
    // a signal, a setter) must be a deliberate public API change.
    type UseTabs = ReturnType<TabsModule['useTabs']>;
    type UseTabsTrigger = ReturnType<TabsModule['useTabsTrigger']>;

    expectTypeOf<keyof UseTabs>().toEqualTypeOf<
      'value' | 'onValueChange' | 'nativeID'
    >();
    expectTypeOf<keyof UseTabsTrigger>().toEqualTypeOf<
      'value' | 'nativeID' | 'isSelected' | 'isDisabled' | 'variant'
    >();
    expectTypeOf<keyof TabsRootRef>().toEqualTypeOf<
      keyof ViewRef | 'getValue' | 'subscribe'
    >();
  });

  it('returns concrete types from the hooks, never any', () => {
    // An `any` here would type-check every consumer while checking nothing.
    type UseTabs = ReturnType<TabsModule['useTabs']>;
    type UseTabsTrigger = ReturnType<TabsModule['useTabsTrigger']>;
    type UseTabsMeasurements = ReturnType<TabsModule['useTabsMeasurements']>;

    expectTypeOf<TabsValue>().not.toBeAny();
    expectTypeOf<UseTabs>().toEqualTypeOf<TabsContextValue>();
    expectTypeOf<UseTabs['value']>().toEqualTypeOf<TabsValue>();
    expectTypeOf<UseTabs['onValueChange']>()
      .parameter(0)
      .toEqualTypeOf<string>();

    expectTypeOf<UseTabsTrigger>().toEqualTypeOf<TabsTriggerContextValue>();
    expectTypeOf<UseTabsTrigger['isSelected']>().toEqualTypeOf<boolean>();
    expectTypeOf<UseTabsTrigger['isDisabled']>().toEqualTypeOf<boolean>();

    expectTypeOf<UseTabsMeasurements>().toEqualTypeOf<MeasurementsContextValue>();
    expectTypeOf<UseTabsMeasurements['listWidth']>().toEqualTypeOf<number>();
    expectTypeOf<UseTabsMeasurements['measurements'][string]>().not.toBeAny();
  });

  it('types the ref prop of each part', () => {
    expectTypeOf<TabsTriggerProps['ref']>().toEqualTypeOf<
      Ref<PressableRef> | undefined
    >();
    expectTypeOf<TabsContentProps['ref']>().toEqualTypeOf<
      Ref<ViewRef> | undefined
    >();
    expectTypeOf<TabsScrollViewProps['ref']>().toEqualTypeOf<
      Ref<TabsScrollViewRef> | undefined
    >();
  });

  it('types the scroll view ref: the native scroll view plus scrollToTab', () => {
    expectTypeOf<TabsScrollViewRef>().toMatchTypeOf<ScrollViewRef>();
    expectTypeOf<TabsScrollViewRef['scrollToTab']>().parameters.toEqualTypeOf<
      [string, TabsScrollToTabOptions?]
    >();
    expectTypeOf<TabsScrollViewRef['scrollToTab']>().returns.toEqualTypeOf<
      Promise<void>
    >();
    expectTypeOf<NonNullable<TabsScrollToTabOptions['align']>>().toEqualTypeOf<
      'start' | 'center' | 'end' | 'nearest'
    >();
  });
});
