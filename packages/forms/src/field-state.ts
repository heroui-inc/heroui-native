import {
  computed,
  signal,
  type ReadonlySignal,
  type Signal,
} from '@heroui-native/signals';
import { differsFrom } from '@heroui-native/signals/tracking';

export interface FieldState {
  readonly invalid: ReadonlySignal<boolean>;
  readonly valid: ReadonlySignal<boolean>;
  readonly disabled: Signal<boolean>;
  readonly required: Signal<boolean>;
  readonly readOnly: Signal<boolean>;
  readonly focused: Signal<boolean>;
  readonly validating: ReadonlySignal<boolean>;
  readonly pending: ReadonlySignal<boolean>;
}

function lazy(
  key: keyof FieldState,
  create: (field: FieldState) => ReadonlySignal<boolean>
): PropertyDescriptor {
  return {
    configurable: true,
    get(this: FieldState) {
      const value = create(this);
      Object.defineProperty(this, key, { value, configurable: false });
      return value;
    },
  };
}

const flag = () => signal(false);
const optionalFlag = lazy('required', flag);
const requiredFlag = lazy('required', () => signal(true));

// Keep an unread flag lazy and preserve the signal once consumers hold it.
export function setRequired(field: FieldState, next: boolean) {
  if (Object.getOwnPropertyDescriptor(field, 'required')?.get) {
    Object.defineProperty(
      field,
      'required',
      next ? requiredFlag : optionalFlag
    );
  } else {
    field.required.set(next);
  }
}

const flags = {
  disabled: lazy('disabled', flag),
  required: optionalFlag,
  readOnly: lazy('readOnly', flag),
  focused: lazy('focused', flag),
  validating: lazy('validating', flag),
  valid: lazy('valid', (field) => differsFrom(field.invalid, true)),
};

// Share the descriptors across a form. Unused flags never create signals.
export function fieldDescriptors(submitting?: ReadonlySignal<boolean>) {
  return {
    ...flags,
    pending: lazy('pending', (field) =>
      submitting
        ? computed(() => field.validating.get() || submitting.get())
        : field.validating
    ),
  };
}

export function setValidating(field: FieldState, next: boolean) {
  (field.validating as Signal<boolean>).set(next);
}
