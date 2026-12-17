import {
  batch,
  computed,
  signal,
  type ReadonlySignal,
  type Signal,
} from '@heroui-native/signals';
import { differsFrom } from '@heroui-native/signals/tracking';
import { createStore, type Store } from '@heroui-native/store';

import type { StandardSchemaV1 } from '@standard-schema/spec';
import { checkSnapshot, type AsyncRules } from './async-validation';
import {
  fieldDescriptors,
  setRequired,
  setValidating,
  type FieldState,
} from './field-state';
import {
  checkSchema,
  compileRule,
  isRequiredRule,
  isSchema,
  parse,
  type Check,
  type Issue,
  type Rules,
  type ValidationMode,
  type Validator,
} from './validation';
export type { AsyncRules } from './async-validation';
export {
  email,
  minLength,
  required,
  validateOn,
  type Issue,
  type Rules,
  type ValidationMode,
  type Validator,
} from './validation';
type Values<S> = { [K in keyof S]: Signal<S[K]> };
export type Field<T> = Signal<T> &
  FieldState & {
    touched: ReadonlySignal<boolean>;
    dirty: ReadonlySignal<boolean>;
    error: ReadonlySignal<string | undefined>;
    change(value: Parameters<Signal<T>['set']>[0]): void;
    blur(): void;
    validate(): boolean;
    clearValidation(): void;
    reset(): void;
  };

function applyFirstEdit<T>(
  self: Signal<T>,
  edited: Signal<boolean>,
  next: Parameters<Signal<T>['set']>[0]
) {
  self.set(next);
  edited.set(true);
}

const fieldMembers = [
  'dirty',
  'touched',
  'error',
  'invalid',
  'valid',
  'disabled',
  'required',
  'readOnly',
  'focused',
  'validating',
  'pending',
  'change',
  'blur',
  'clearValidation',
  'validate',
  'reset',
] as const;

const standalone = fieldDescriptors();

export function withField<T, S extends Signal<T> = Signal<T>>(
  self: S & Signal<T>,
  validate: Validator<T>,
  mode: ReadonlySignal<ValidationMode>
): S & Field<T> {
  const item = extendField<T, S>(self, validate, mode, standalone);
  if (isRequiredRule(validate)) setRequired(item, true);
  return item;
}

function extendField<T, S extends Signal<T>>(
  self: S & Signal<T>,
  validate: Validator<T>,
  mode: ReadonlySignal<ValidationMode>,
  descriptors: typeof standalone
): S & Field<T> {
  // Check every key before extending the signal in place.
  for (let i = 0; i < fieldMembers.length; i++) {
    const key = fieldMembers[i];
    if (key !== undefined && key in self)
      throw new Error('Signal extension cannot replace ' + key);
  }
  const target = self as S & Field<T>;
  const initial = self.peek();
  const restore = () => initial;
  const touched = signal(false);
  const edited = signal(false);
  const revealed = signal(false);
  const dirty = differsFrom(self, initial);
  const error = computed(() => {
    if (revealed.get()) return validate(self.get());
    switch (mode.get()) {
      case 'change':
        return edited.get() || dirty.get() ? validate(self.get()) : undefined;
      case 'blur':
        return touched.get() ? validate(self.get()) : undefined;
      case 'submit':
        return undefined;
    }
  });
  const reset = () => {
    self.set(restore);
    touched.set(false);
    edited.set(false);
    revealed.set(false);
  };
  target.dirty = dirty;
  target.touched = touched;
  target.error = error;
  Object.defineProperty(target, 'invalid', {
    value: differsFrom(error, undefined),
  });
  Object.defineProperties(target, descriptors);
  target.change = (next) => {
    if (edited.peek()) return self.set(next);
    batch((applyFirstEdit<T>).bind(null, self, edited, next));
  };
  const blur = () => {
    target.focused.set(false);
    touched.set(true);
  };
  target.blur = () => batch(blur);
  target.clearValidation = () => revealed.set(false);
  target.validate = () => {
    revealed.set(true);
    return error.peek() === undefined;
  };
  target.reset = () => batch(reset);
  return target;
}

export function field<T>(
  initial: T,
  validate:
    | Validator<NoInfer<T>>
    | StandardSchemaV1<NoInfer<T>, unknown> = () => undefined,
  validateOn: ValidationMode = 'blur'
): Field<T> {
  const rule: Validator<T> = isSchema(validate)
    ? (value) => checkSchema(validate, value)
    : validate;
  return withField(signal(initial), rule, signal(validateOn));
}

type Fields<S> = { [K in keyof S]: Field<S[K]> };
type Output<F, S> = F extends {
  validationSchema: infer Spec extends StandardSchemaV1;
}
  ? StandardSchemaV1.InferOutput<Spec>
  : S;

interface FormActions<S> {
  readonly validateOn: ReadonlySignal<ValidationMode>;
  readonly isDirty: ReadonlySignal<boolean>;
  readonly isValid: ReadonlySignal<boolean>;
  readonly isSubmitting: ReadonlySignal<boolean>;
  readonly submitCount: ReadonlySignal<number>;
  readonly issues: ReadonlySignal<readonly Issue[]>;
  setValidationMode(next: ValidationMode): void;
  reset(): void;
  validate(): boolean;
  validate(rules: Rules<S>): this;
  validateAsync(rules?: AsyncRules<S>): Promise<boolean>;
  submitAsync(
    onValid: (data: Output<this, S>) => unknown,
    rules?: AsyncRules<S>
  ): Promise<boolean>;
  submit(
    onValid: (data: Output<this, S>) => PromiseLike<unknown>
  ): false | Promise<boolean>;
  submit(onValid: (data: Output<this, S>) => void): boolean;
}

export type Form<S> = Store<Fields<S> & FormActions<S>>;

export function schema<Spec extends StandardSchemaV1>(
  _form: {
    issues: ReadonlySignal<readonly Issue[]>;
    submit: (
      onValid: (values: StandardSchemaV1.InferInput<Spec>) => void
    ) => boolean;
  },
  spec: Spec,
  _options?: { on: 'submit' }
) {
  return { validationSchema: spec };
}

type FieldRules<T, S> = {
  readonly check: Check<T, S> | undefined;
  readonly issue?: string;
};
const noRule = { check: undefined } as const;
const noIssues: readonly Issue[] = [];
export function createForm<S extends Record<string, unknown>>(
  defaults: S,
  initialRules?: Rules<NoInfer<S>>,
  { validateOn = 'blur' }: { validateOn?: ValidationMode } = {}
): Form<S> {
  const mode = signal<ValidationMode>(validateOn);
  const submitCount = signal(0);
  const issues = signal(noIssues);
  const submitting = signal(false);
  const descriptors = fieldDescriptors(submitting);
  const validating = signal(false);
  const keys = Object.keys(defaults) as (keyof S & string)[];
  const values = Object.create(null) as Values<S>;
  const configured = Object.create(null) as {
    [K in keyof S]: Signal<FieldRules<S[K], S>>;
  };
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]!;
    values[key] = signal(defaults[key]);
  }
  const fields = values as Fields<S>;

  function configuration<K extends keyof S>(
    source: Rules<S> | undefined,
    key: K
  ): FieldRules<S[K], S> {
    const rule = source?.[key];
    return rule === undefined ? noRule : { check: compileRule(rule) };
  }

  function attach<K extends keyof S>(key: K) {
    const initial = configuration(initialRules, key);
    const config = signal(initial);
    configured[key] = config;
    extendField<S[K], Signal<S[K]>>(
      values[key],
      (value) => {
        const { check, issue } = config.get();
        return issue ?? check?.(value, values);
      },
      mode,
      descriptors
    );
    if (isRequiredRule(initial.check)) setRequired(fields[key], true);
  }
  for (let i = 0; i < keys.length; i++) attach(keys[i]!);

  // A failed object schema describes a snapshot. Only watch for changes
  // until that snapshot is stale, and invalidate just the affected errors.
  let release: (() => void) | undefined;
  function watchSnapshot(snapshot: S, discard: () => void) {
    function onChange(value: unknown, initial: unknown) {
      // A queued write may flush after listeners attach in the same batch.
      if (!Object.is(value, initial)) batch(discard);
    }
    const links = keys.map((key) =>
      values[key].subscribe(onChange, snapshot[key])
    );
    return () => {
      for (const link of links) link.dispose();
    };
  }
  function clearIssues() {
    release?.();
  }
  function report(errors: readonly Issue[], snapshot: S) {
    const affected = new Set<keyof S>();
    for (const issue of errors) {
      const first = issue.path?.[0];
      const key = typeof first === 'object' ? first.key : first;
      if (typeof key !== 'string' || !(key in configured) || affected.has(key))
        continue;
      affected.add(key);
      configured[key]!.set((previous) => ({
        ...previous,
        issue: issue.message,
      }));
    }
    const stop = watchSnapshot(snapshot, discard);
    issues.set(errors);
    release = discard;
    function discard() {
      // A queued callback from an older snapshot can outlive its subscription
      // when an edit and another validation share a batch.
      if (release !== discard) return;
      release = undefined;
      stop();
      issues.set(noIssues);
      for (const key of affected)
        configured[key].set((previous) =>
          previous.check ? { check: previous.check } : noRule
        );
    }
  }
  let submission = 0;
  const resetAll = () => {
    ++submission;
    submitting.set(false);
    clearIssues();
    for (const key of keys) fields[key].reset();
    submitCount.set(0);
  };

  function begin(submit: boolean) {
    clearIssues();
    if (submit) submitCount.set((n) => n + 1);
    let valid = true;
    for (const key of keys) {
      const item = fields[key];
      // A validation attempt should not blur a focused native input.
      (item.touched as Signal<boolean>).set(true);
      if (!item.validate()) valid = false;
    }
    return valid;
  }

  function readValues() {
    const snapshot = {} as S;
    for (const key of keys) snapshot[key] = fields[key].peek();
    return snapshot;
  }

  function getSchema() {
    return 'validationSchema' in form && isSchema(form.validationSchema)
      ? form.validationSchema
      : undefined;
  }

  function deliver(onValid: (data: unknown) => unknown, data: unknown) {
    const token = ++submission;
    submitting.set(true);
    function finish() {
      if (token === submission) submitting.set(false);
    }
    try {
      const result = onValid(data);
      if (
        result &&
        typeof (result as PromiseLike<unknown>).then === 'function'
      ) {
        return Promise.resolve(result)
          .then(() => true)
          .finally(finish);
      }
      finish();
      return true;
    } catch (error) {
      finish();
      throw error;
    }
  }

  function run(onValid?: (data: unknown) => unknown) {
    if (onValid && submitting.peek()) return false;
    let valid = false;
    let data: unknown;
    batch(() => {
      valid = begin(Boolean(onValid));
      if (!valid) return;
      const spec = getSchema();
      if (!spec && !onValid) return;
      const snapshot = readValues();
      if (!spec) {
        data = snapshot;
        return;
      }
      const result = parse(spec, snapshot);
      if (result.issues) {
        valid = false;
        report(result.issues, snapshot);
      } else data = result.value;
    });
    return valid && onValid ? deliver(onValid, data) : valid;
  }

  async function runAsync(
    rules?: AsyncRules<S>,
    onValid?: (data: unknown) => unknown
  ) {
    if (onValid && submitting.peek()) return false;
    const spec = getSchema();
    const names = rules ? (Object.keys(rules) as (keyof S & string)[]) : [];
    for (const key of names) {
      if (!(key in configured)) throw new Error('Unknown form field ' + key);
    }
    const active = spec ? keys : names;
    const snapshot = readValues();
    let stop: (() => void) | undefined;
    let accepted = false;
    function cancel() {
      if (release !== cancel) return;
      release = undefined;
      stop?.();
      if (onValid && !accepted) submitting.set(false);
      for (const key of active) setValidating(fields[key], false);
      validating.set(false);
    }
    try {
      batch(() => {
        if (!begin(Boolean(onValid))) return;
        stop = watchSnapshot(snapshot, cancel);
        release = cancel;
        if (onValid) submitting.set(true);
        validating.set(true);
        for (const key of active) setValidating(fields[key], true);
      });
      if (release !== cancel) return false;
      const result = await checkSnapshot(snapshot, rules, spec).catch(
        (error) => {
          if (release === cancel) throw error;
          return undefined;
        }
      );
      if (!result || release !== cancel) return false;
      const errors = result.issues;
      if (errors) {
        batch(() => {
          cancel();
          report(errors, snapshot);
        });
        return false;
      }
      accepted = true;
      batch(cancel);
      return onValid ? deliver(onValid, result.value) : true;
    } finally {
      if (release === cancel) batch(cancel);
    }
  }

  function validate(): boolean;
  function validate(next: Rules<S>): Form<S>;
  function validate(next?: Rules<S>) {
    if (next === undefined) return run();
    batch(() => {
      clearIssues();
      const names = Object.keys(next) as (keyof S & string)[];
      for (let i = 0; i < names.length; i++) {
        const key = names[i]!;
        if (!(key in configured)) throw new Error('Unknown form field ' + key);
        const config = configured[key];
        const rules = configuration(next, key);
        const required = isRequiredRule(rules.check);
        if (required !== isRequiredRule(config.peek().check)) {
          setRequired(fields[key], required);
        }
        config.set(rules);
      }
    });
    return form;
  }
  const form = createStore(fields).methods(() => ({
    validateOn: mode as ReadonlySignal<ValidationMode>,
    setValidationMode(next: ValidationMode) {
      if (mode.peek() === next) return;
      batch(() => {
        clearIssues();
        mode.set(next);
        for (let i = 0; i < keys.length; i++)
          fields[keys[i]!].clearValidation();
      });
    },
    isSubmitting: submitting as ReadonlySignal<boolean>,
    isDirty: computed(() => {
      for (const key of keys) if (fields[key].dirty.get()) return true;
      return false;
    }),
    isValid: computed(() => {
      if (validating.get() || issues.get().length) return false;
      for (const key of keys) if (fields[key].invalid.get()) return false;
      return true;
    }),
    issues: issues as ReadonlySignal<readonly Issue[]>,
    submitCount: submitCount as ReadonlySignal<number>,
    reset: () => batch(resetAll),
    validate,
    submit: run,
    validateAsync: (next?: AsyncRules<S>) => runAsync(next),
    submitAsync: (save: (data: unknown) => unknown, next?: AsyncRules<S>) =>
      runAsync(next, save),
  })) as unknown as Form<S>;
  return form;
}
