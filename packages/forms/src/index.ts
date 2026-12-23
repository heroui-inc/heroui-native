import {
  batch,
  computed,
  signal,
  type ReadonlySignal,
  type Signal,
} from '@heroui-native/signals';
import { createStore, type Store } from '@heroui-native/store';

import type { StandardSchemaV1 } from '@standard-schema/spec';
import {
  checkSchema,
  compileRule,
  isSchema,
  parse,
  type Check,
  type Issue,
  type Rules,
  type ValidationMode,
  type Validator,
} from './validation';
export {
  email,
  minLength,
  validateOn,
  type Issue,
  type Rules,
  type ValidationMode,
  type Validator,
} from './validation';
type Values<S> = { [K in keyof S]: Signal<S[K]> };
export type Field<T> = Signal<T> & {
  touched: ReadonlySignal<boolean>;
  dirty: ReadonlySignal<boolean>;
  error: ReadonlySignal<string | undefined>;
  visibleError: ReadonlySignal<string | undefined>;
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

// A validator only runs when its result is read. A hidden error has no live
// validation dependencies unless someone also subscribes to the raw error.
export function withField<T>(
  self: Signal<T>,
  validate: Validator<T>,
  mode: ReadonlySignal<ValidationMode>
) {
  const initial = self.peek();
  const restore = () => initial;
  const touched = signal(false);
  const edited = signal(false);
  const revealed = signal(false);
  const dirty = computed(() => !Object.is(self.get(), initial));
  const error = computed(() => validate(self.get()));
  const visibleError = computed(() => {
    if (revealed.get()) return error.get();
    switch (mode.get()) {
      case 'change':
        return edited.get() || dirty.get() ? error.get() : undefined;
      case 'blur':
        return touched.get() ? error.get() : undefined;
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
  return {
    dirty,
    touched: touched as ReadonlySignal<boolean>,
    error,
    visibleError,
    change(next: Parameters<Signal<T>['set']>[0]) {
      if (edited.peek()) return self.set(next);
      batch((applyFirstEdit<T>).bind(null, self, edited, next));
    },
    blur: () => touched.set(true),
    clearValidation: () => revealed.set(false),
    validate() {
      revealed.set(true);
      return error.peek() === undefined;
    },
    reset: () => batch(reset),
  };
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
  return signal(initial).use(withField, rule, signal(validateOn));
}

type Fields<S> = { [K in keyof S]: Field<S[K]> };
type Output<F, S> = F extends {
  validationSchema: infer Spec extends StandardSchemaV1;
}
  ? StandardSchemaV1.InferOutput<Spec>
  : S;

interface FormActions<S> {
  readonly validateOn: ReadonlySignal<ValidationMode>;
  readonly submitCount: ReadonlySignal<number>;
  readonly issues: ReadonlySignal<readonly Issue[]>;
  setValidationMode(next: ValidationMode): void;
  reset(): void;
  validate(): boolean;
  validate(rules: Rules<S>): this;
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
  rules?: Rules<NoInfer<S>>,
  { validateOn = 'blur' }: { validateOn?: ValidationMode } = {}
): Form<S> {
  const mode = signal<ValidationMode>(validateOn);
  const submitCount = signal(0);
  const issues = signal(noIssues);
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
    const config = signal(configuration(rules, key));
    configured[key] = config;
    values[key].use(
      withField,
      (value) => {
        const { check, issue } = config.get();
        return issue ?? check?.(value, values);
      },
      mode
    );
  }
  for (let i = 0; i < keys.length; i++) attach(keys[i]!);

  // A failed object schema describes a snapshot. Only watch for changes
  // until that snapshot is stale, and invalidate just the affected errors.
  let release: (() => void) | undefined;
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
    // A write queued before validation may flush after the new listeners
    // attach. Only discard issues when the validated value actually changed.
    function onChange(value: unknown, initial: unknown) {
      if (!Object.is(value, initial)) discard();
    }
    const links = keys.map((key) =>
      values[key].subscribe(onChange, snapshot[key])
    );
    issues.set(errors);
    release = discard;
    function discard() {
      // A queued callback from an older snapshot can outlive its subscription
      // when an edit and another validation share a batch.
      if (release !== discard) return;
      release = undefined;
      for (const link of links) link.dispose();
      issues.set(noIssues);
      for (const key of affected)
        configured[key].set((previous) =>
          previous.check ? { check: previous.check } : noRule
        );
    }
  }
  const resetAll = () => {
    clearIssues();
    for (const key of keys) fields[key].reset();
    submitCount.set(0);
  };
  function run(onValid?: (data: unknown) => void) {
    let valid = true;
    let data: unknown;
    batch(() => {
      clearIssues();
      if (onValid) submitCount.set((n) => n + 1);
      for (const key of keys) {
        fields[key].blur();
        if (!fields[key].validate()) valid = false;
      }
      if (!valid) return;
      const spec =
        'validationSchema' in form && isSchema(form.validationSchema)
          ? form.validationSchema
          : undefined;
      if (!spec && !onValid) return;
      const snapshot = {} as S;
      for (const key of keys) snapshot[key] = fields[key].peek();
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
    if (valid) onValid?.(data);
    return valid;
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
        configured[key]!.set(configuration(next, key));
      }
    });
    return form;
  }
  const form = createStore(fields).methods(() => ({
    validateOn: mode as ReadonlySignal<ValidationMode>,
    setValidationMode(next: ValidationMode) {
      if (mode.peek() === next) return;
      batch(() => {
        mode.set(next);
        for (let i = 0; i < keys.length; i++)
          fields[keys[i]!].clearValidation();
      });
    },
    issues: issues as ReadonlySignal<readonly Issue[]>,
    submitCount: submitCount as ReadonlySignal<number>,
    reset: () => batch(resetAll),
    validate,
    submit: run,
  })) as unknown as Form<S>;
  return form;
}
