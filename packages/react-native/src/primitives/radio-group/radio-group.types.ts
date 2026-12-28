import type { Ref } from 'react';
import type {
  PressableRef,
  RenderablePressableProps,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

type RadioGroupValue = string | undefined;

type RadioGroupSubscribeOptions = {
  /** Receives accepted changes only, with no initial call. */
  callback: (value: RadioGroupValue, previousValue: RadioGroupValue) => void;
  signal?: AbortSignal;
};

type RootMethods = {
  getValue: () => RadioGroupValue;
  subscribe: (options: RadioGroupSubscribeOptions) => () => void;
};

type RootRef = ViewRef & RootMethods;
type ItemRef = PressableRef;

type RadioGroupConfig = {
  isDisabled: boolean;
  isInvalid: boolean;
  variant?: 'primary' | 'secondary';
};

type RootContext = RadioGroupConfig & {
  value: RadioGroupValue;
  onValueChange: (value: string) => void;
};

type RootProps = Omit<RenderableViewProps, 'disabled' | 'ref'> &
  Partial<RadioGroupConfig> & {
    /** Selected option in controlled mode. */
    value?: string;
    /** Initial selection in uncontrolled mode. */
    defaultValue?: string;
    /** Called when the user requests a different option. */
    onValueChange?: (value: string) => void;
    /** Native view with getValue() and subscribe(). */
    ref?: Ref<RootRef>;
  };

type ItemProps = Omit<RenderablePressableProps, 'disabled' | 'ref'> & {
  'isDisabled'?: boolean;
  'value': string;
  'aria-labelledby'?: string;
  'ref'?: Ref<ItemRef>;
};

type ItemState = RadioGroupConfig & {
  value: string;
  isSelected: boolean;
};

export type {
  ItemProps,
  ItemRef,
  ItemState,
  RadioGroupConfig,
  RadioGroupSubscribeOptions,
  RadioGroupValue,
  RootContext,
  RootMethods,
  RootProps,
  RootRef,
};
