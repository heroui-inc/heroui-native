import type { Ref } from 'react';
import type {
  PlainTextProps,
  PlainViewProps,
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';

/** The selected tab: a tab value, or `undefined` when no tab is selected */
type TabsValue = string | undefined;

/**
 * Options of `subscribe` on the Tabs root ref
 */
type TabsSubscribeOptions = {
  /**
   * Called when the selected tab changes, with the new and the previous
   * value. Not called at subscribe time. In controlled mode it follows the
   * accepted `value` prop, not the requests sent through `onValueChange`.
   */
  callback: (value: TabsValue, previousValue: TabsValue) => void;
  /** Unsubscribes when this signal aborts */
  signal?: AbortSignal;
};

/**
 * Methods on the Tabs root ref, on top of the native view
 */
type RootMethods = {
  /** The currently selected tab, read without re-rendering */
  getValue: () => TabsValue;
  /**
   * Listens to tab changes without re-rendering.
   * @returns The unsubscribe function
   */
  subscribe: (options: TabsSubscribeOptions) => () => void;
};

/**
 * Root settings held in the Tabs store. Replaced as a whole when one of
 * them changes; triggers re-render once with the new object.
 */
type TabsConfig = {
  /**
   * Settings of the styled layer (variant, layout store), kept in the same
   * store so triggers read every setting through their single
   * subscription. Opaque to the primitive.
   */
  extra: unknown;
};

/**
 * Public context type for the Tabs root component (`useTabs`)
 */
type RootContext = {
  /** Currently selected tab */
  value: TabsValue;
  /** Selects a tab */
  onValueChange: (value: string) => void;
  /** Id prefix linking triggers and panels for accessibility */
  nativeID: string;
};

/**
 * Props for the Tabs root component
 */
type RootProps = RenderableViewProps & {
  /** Selected tab (controlled) */
  value?: string;
  /** Selected tab on mount (uncontrolled) */
  defaultValue?: string;
  /** Called when the user selects another tab */
  onValueChange?: (value: string) => void;
  /**
   * @internal Settings of the styled layer stored with the root settings.
   * Pass a memoized object: a new identity re-renders every trigger.
   */
  extra?: unknown;
  /** The native view, plus `getValue()` and `subscribe()` */
  ref?: Ref<RootRef>;
};

/** Ref type for Tabs root: the native view plus the ref methods */
type RootRef = ViewRef & RootMethods;

/** Props for the Tabs list container */
type ListProps = RenderableViewProps & { ref?: Ref<ListRef> };
/** Ref type for Tabs list */
type ListRef = ViewRef;

/**
 * Props for individual tab triggers
 */
type TriggerProps = RenderablePressableProps & {
  /** Unique value to identify this tab */
  value: string;
  ref?: Ref<TriggerRef>;
};
/** Ref type for tab trigger */
type TriggerRef = PressableRef;

/**
 * State of one trigger, shared with its parts (`useTabsTrigger`)
 */
type TriggerContextValue = {
  /** The tab's value */
  value: string;
  /** Id of the trigger, also used by its panel's `aria-labelledby` */
  nativeID: string;
  /** Whether this tab is selected */
  isSelected: boolean;
  /** Whether this trigger is disabled */
  isDisabled: boolean;
  /** Root settings, read through the trigger's subscription */
  config: TabsConfig;
};

/**
 * Props for tab trigger labels
 */
type LabelProps = PlainTextProps & { ref?: Ref<LabelRef> };
/** Ref type for tab label */
type LabelRef = TextRef;

/**
 * Props for tab indicator
 */
type IndicatorProps = PlainViewProps & { ref?: Ref<IndicatorRef> };
/** Ref type for tab indicator */
type IndicatorRef = ViewRef;

/**
 * Props for tab content panels
 */
type ContentProps = RenderableViewProps & {
  /** Value of the tab this content belongs to */
  value: string;
  /**
   * Unmount the panel when its tab is deselected instead of hiding it with
   * React's `<Activity>`. Hidden panels keep their state (inputs, scroll
   * position) and are mounted on their first selection.
   * @default false
   */
  disableActivity?: boolean;
  ref?: Ref<ContentRef>;
};
/** Ref type for tab content */
type ContentRef = ViewRef;

export type {
  ContentProps,
  ContentRef,
  IndicatorProps,
  IndicatorRef,
  LabelProps,
  LabelRef,
  ListProps,
  ListRef,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TabsConfig,
  TabsSubscribeOptions,
  TabsValue,
  TriggerContextValue,
  TriggerProps,
  TriggerRef,
};
