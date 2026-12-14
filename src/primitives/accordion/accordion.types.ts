import type { Ref } from 'react';
import type {
  PlainViewProps,
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

/** Expanded item(s): a string (or none) in single mode, an array in multiple mode */
type AccordionValue = string | string[] | undefined;

/**
 * Options of `subscribe` on the Accordion root ref
 */
type AccordionSubscribeOptions = {
  /**
   * Called when the expanded item(s) change, with the new and the previous
   * value. Not called at subscribe time. In controlled mode it follows the
   * accepted `value` prop, not the requests sent through `onValueChange`.
   */
  callback: (value: AccordionValue, previousValue: AccordionValue) => void;
  /** Unsubscribes when this signal aborts */
  signal?: AbortSignal;
};

/**
 * Methods on the Accordion root ref, on top of the native view
 */
type RootMethods = {
  /** The currently expanded item(s), read without re-rendering */
  getValue: () => AccordionValue;
  /**
   * Listens to expansion changes without re-rendering.
   * @returns The unsubscribe function
   */
  subscribe: (options: AccordionSubscribeOptions) => () => void;
};

/**
 * Root settings held in the Accordion store. Replaced as a whole when one
 * of them changes; items re-render once with the new object.
 */
type AccordionConfig = {
  selectionMode: 'single' | 'multiple';
  isDisabled: boolean | undefined;
  isCollapsible: boolean;
  /**
   * Settings of the styled layer (variant, layout transition), kept in the
   * same store so parts read every setting through their item's single
   * subscription. Opaque to the primitive.
   */
  extra: unknown;
};

/**
 * Public context type for the Accordion root component (`useAccordion`)
 */
type RootContext = {
  /** Whether the accordion allows single or multiple expanded items */
  selectionMode?: 'single' | 'multiple';
  /** Currently expanded item(s) - string for single, array for multiple */
  value: (string | undefined) | string[];
  /** Callback when expanded items change */
  onValueChange: (
    value: string | undefined
  ) => void | ((value: string[]) => void);
  /** Whether expanded items can be collapsed */
  isCollapsible: boolean;
  /** Whether all accordion items are disabled */
  isDisabled?: boolean;
};

/**
 * Props for single-selection accordion
 */
type SingleRootProps = {
  /** Single selection mode */
  selectionMode?: 'single';
  /** Default expanded item in uncontrolled mode */
  defaultValue?: string | undefined;
  /** Controlled expanded item */
  value?: string | undefined;
  /** Callback when the expanded item changes */
  onValueChange?: (value: string | undefined) => void;
};

/**
 * Props for multiple-selection accordion
 */
type MultipleRootProps = {
  /** Multiple selection mode */
  selectionMode?: 'multiple';
  /** Default expanded items in uncontrolled mode */
  defaultValue?: string[];
  /** Controlled expanded items */
  value?: string[];
  /** Callback when expanded items change */
  onValueChange?: (value: string[]) => void;
};

/**
 * Props for the Accordion root component
 */
type RootProps = (SingleRootProps | MultipleRootProps) & {
  /** Default expanded item(s) - type depends on single/multiple mode */
  defaultValue?: string | string[];
  /** Whether all accordion items are disabled */
  isDisabled?: boolean;
  /** Whether expanded items can be collapsed (defaults to true) */
  isCollapsible?: boolean;
  /**
   * @internal Settings of the styled layer stored with the root settings.
   * Pass a memoized object: a new identity re-renders every item.
   */
  extra?: unknown;
  /** The native view, plus `getValue()` and `subscribe()` */
  ref?: Ref<RootRef>;
} & RenderableViewProps;

type RootRef = ViewRef & RootMethods;

/**
 * Props for individual accordion items
 */
type ItemProps = {
  /** Unique value to identify this item */
  value: string;
  /** Whether this specific item is disabled */
  isDisabled?: boolean;
  ref?: Ref<ItemRef>;
} & RenderableViewProps;

type ItemRef = ViewRef;

/**
 * State of one item, shared with its parts (`useAccordionItem`)
 */
type ItemContextValue = {
  /** The item's value */
  value: string;
  /** Whether this item is disabled */
  isDisabled: boolean | undefined;
  /** Id linking the trigger and the content for accessibility */
  nativeID: string;
  /** Whether the item is expanded */
  isExpanded: boolean;
  /** Root settings, read through the item's subscription */
  config: AccordionConfig;
};

/** Props for accordion item content */
type ContentProps = RenderableViewProps & { ref?: Ref<ContentRef> };
/** Ref type for accordion content */
type ContentRef = ViewRef;

/** Props for accordion item header */
type HeaderProps = RenderableViewProps & { ref?: Ref<HeaderRef> };
/** Ref type for accordion header */
type HeaderRef = ViewRef;

/** Props for accordion item trigger */
type TriggerProps = Omit<RenderablePressableProps, 'disabled'> & {
  isDisabled?: boolean;
  ref?: Ref<TriggerRef>;
};
/** Ref type for accordion trigger */
type TriggerRef = PressableRef;

/** Props for accordion item indicator */
type IndicatorProps = PlainViewProps & { ref?: Ref<IndicatorRef> };
/** Ref type for accordion indicator */
type IndicatorRef = ViewRef;

export type {
  AccordionConfig,
  AccordionSubscribeOptions,
  AccordionValue,
  ContentProps,
  ContentRef,
  HeaderProps,
  HeaderRef,
  IndicatorProps,
  IndicatorRef,
  ItemContextValue,
  ItemProps,
  ItemRef,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
  TriggerProps,
  TriggerRef,
};
