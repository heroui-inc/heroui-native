import type { Ref } from 'react';
import type {
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

/** Values of the selected options, in the order they were selected */
type CheckboxGroupValue = string[];

type CheckboxGroupSubscribeOptions = {
  /** Receives accepted changes only, with no initial call. */
  callback: (
    value: CheckboxGroupValue,
    previousValue: CheckboxGroupValue
  ) => void;
  signal?: AbortSignal;
};

type RootMethods = {
  getValue: () => CheckboxGroupValue;
  subscribe: (options: CheckboxGroupSubscribeOptions) => () => void;
};

type RootRef = ViewRef & RootMethods;
type ItemRef = PressableRef;

type CheckboxGroupConfig = {
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
  variant?: 'primary' | 'secondary';
};

type RootContext = CheckboxGroupConfig & {
  value: CheckboxGroupValue;
  onValueChange: (value: CheckboxGroupValue) => void;
};

type RootProps = Omit<RenderableViewProps, 'disabled' | 'ref'> &
  Partial<CheckboxGroupConfig> & {
    /** Selected options in controlled mode. */
    value?: CheckboxGroupValue;
    /** Initial selection in uncontrolled mode. */
    defaultValue?: CheckboxGroupValue;
    /** Called with the whole selection when the user toggles an option. */
    onValueChange?: (value: CheckboxGroupValue) => void;
    /** Native view with getValue() and subscribe(). */
    ref?: Ref<RootRef>;
  };

type ItemProps = Omit<RenderablePressableProps, 'disabled' | 'ref'> & {
  'isDisabled'?: boolean;
  'value': string;
  'aria-labelledby'?: string;
  'ref'?: Ref<ItemRef>;
};

type ItemState = CheckboxGroupConfig & {
  value: string;
  isSelected: boolean;
};

export type {
  CheckboxGroupConfig,
  CheckboxGroupSubscribeOptions,
  CheckboxGroupValue,
  ItemProps,
  ItemRef,
  ItemState,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
};
