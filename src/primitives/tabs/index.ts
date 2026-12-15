export {
  Content,
  Indicator,
  Label,
  List,
  PageContent,
  Root,
  Trigger,
  TriggerView,
} from './tabs';
export {
  useRootState,
  useStore,
  useTriggerContext,
  useTriggerState,
} from './tabs.hooks';
export type { TabsStore } from './tabs.hooks';
export { usePager } from './tabs.pager.hooks';
export type {
  ContentProps,
  IndicatorProps,
  LabelProps,
  ListProps,
  RootContext,
  RootProps,
  RootRef,
  TabsSubscribeOptions,
  TabsValue,
  TriggerProps,
} from './tabs.types';
