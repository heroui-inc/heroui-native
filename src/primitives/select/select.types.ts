import type {
  ForceMountable,
  PlainTextProps,
  PlainViewProps,
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import type { PopupRootOptions, PopupRootRef } from '../popup';

/**
 * Select option type
 */
type SelectOption =
  | {
      value: string;
      label: string;
    }
  | undefined;

/**
 * Selection mode for the select component.
 * - 'single': Only one option can be selected at a time (default)
 * - 'multiple': Multiple options can be selected simultaneously
 */
type SelectionMode = 'single' | 'multiple';

/**
 * Resolves the value type based on selection mode.
 * - `'single'`  → `SelectOption`
 * - `'multiple'` → `SelectOption[]`
 */
type SelectValueType<M extends SelectionMode> = M extends 'single'
  ? SelectOption
  : SelectOption[];

/**
 * Internal wide union used by context (covers both modes).
 */
type SelectValue = SelectOption | SelectOption[];

/**
 * The select's value, shared by its parts. The open state lives in the
 * popup store.
 */
interface IRootContext {
  value: SelectValue;
  onValueChange: (value: SelectValue) => void;
  selectionMode: SelectionMode;
}

/**
 * Select Root props: the value and its selection mode, and the popup's
 * open state, `presentation`, `isDisabled` and `isDismissable`.
 */
type RootProps<M extends SelectionMode = 'single'> = RenderableViewProps &
  Omit<PopupRootOptions, 'outsideClosesRoot'> & {
    /**
     * Whether one option or several can be selected
     * @default 'single'
     */
    selectionMode?: M;
    /** The selected option(s), when controlled */
    value?: SelectValueType<M>;
    /** The option(s) selected at first, when uncontrolled */
    defaultValue?: SelectValueType<M>;
    /** Called when the selection changes */
    onValueChange?: (value: SelectValueType<M>) => void;
  };

type TriggerIndicatorProps = PlainViewProps;

/**
 * Props for the Select Value component
 */
type ValueProps = PlainTextProps & {
  /**
   * Placeholder text to show when no value is selected
   */
  placeholder: string;
};

/**
 * Props for the Select Item component
 */
type ItemProps = RenderablePressableProps & {
  /**
   * The value of this item
   */
  value: string;
  /**
   * The label to display for this item
   */
  label: string;
  /**
   * Whether to close the select when this item is pressed
   * @default true
   */
  closeOnPress?: boolean;
};

/**
 * Props for the Select Item Label component
 */
type ItemLabelProps = Omit<PlainTextProps, 'children'>;

/**
 * Props for the Select Item Indicator component
 */
type ItemIndicatorProps = PlainViewProps & ForceMountable;

/**
 * Props for the Select Group component
 */
type GroupProps = RenderableViewProps;

/**
 * Props for the Select Group Label component
 */
type GroupLabelProps = PlainTextProps;

/**
 * Ref type for the Select Root component
 */
type RootRef = PopupRootRef;

/**
 * Ref type for the Select Trigger Indicator component
 */
type TriggerIndicatorRef = ViewRef;

/**
 * Ref type for the Select Value component
 */
type ValueRef = TextRef;

/**
 * Ref type for the Select Item component
 */
type ItemRef = PressableRef;

/**
 * Ref type for the Select Item Label component
 */
type ItemLabelRef = TextRef;

/**
 * Ref type for the Select Item Indicator component
 */
type ItemIndicatorRef = ViewRef;

/**
 * Ref type for the Select Group component
 */
type GroupRef = ViewRef;

/**
 * Ref type for the Select Group Label component
 */
type GroupLabelRef = TextRef;

export type {
  GroupLabelProps,
  GroupLabelRef,
  GroupProps,
  GroupRef,
  IRootContext,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  RootProps,
  RootRef,
  SelectionMode,
  SelectOption,
  SelectValue,
  SelectValueType,
  TriggerIndicatorProps,
  TriggerIndicatorRef,
  ValueProps,
  ValueRef,
};
