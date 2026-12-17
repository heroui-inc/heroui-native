import type { ReadonlySignal } from '@heroui-native/signals';
import type { StandardSchemaV1 } from '@standard-schema/spec';

export type ValidationMode = 'change' | 'blur' | 'submit';
export type Issue = StandardSchemaV1.Issue;
export type Validator<T> = (value: T) => string | undefined;
export type Check<T, S> = (
  value: T,
  fields: { [P in keyof S]: ReadonlySignal<S[P]> }
) => string | undefined;
type Rule<T, S> = Check<T, S> | StandardSchemaV1<T, unknown>;
export type Rules<S> = {
  [K in keyof S]?: Rule<S[K], S> | readonly Rule<S[K], S>[];
};

export function parse(schema: StandardSchemaV1, value: unknown) {
  const result = schema['~standard'].validate(value);
  if ('then' in result) {
    // The public validate/submit contract is synchronous. Never accept a
    // pending result as valid or leave a rejected promise unhandled.
    result.catch(() => {});
    throw new TypeError(
      'Async schemas are unsupported by synchronous validation'
    );
  }
  return result;
}

export function isSchema(value: unknown): value is StandardSchemaV1 {
  return (
    value != null &&
    (typeof value === 'object' || typeof value === 'function') &&
    '~standard' in value
  );
}

export function checkSchema(schema: StandardSchemaV1, value: unknown) {
  const { issues } = parse(schema, value);
  return issues ? (issues[0]?.message ?? 'Invalid value') : undefined;
}

function isList<T>(rule: T | readonly T[]): rule is readonly T[] {
  return Array.isArray(rule);
}

function schemaCheck<T>(spec: StandardSchemaV1<T, unknown>): Validator<T> {
  return (value) => checkSchema(spec, value);
}

const requiredMarker = Symbol('required');

function markRequired<T extends object>(check: T) {
  return Object.assign(check, { [requiredMarker]: true });
}

export function isRequiredRule(check: object | undefined) {
  return check !== undefined && requiredMarker in check;
}

type TextValue = string | null | undefined;

function requiredText(message: string) {
  return markRequired((value: TextValue) =>
    value == null || value === '' ? message : undefined
  );
}

const defaultRequired = requiredText('This field is required');

/** Reject missing or empty text and mark the field as required for bindings. */
export function required(message?: string): Validator<TextValue> {
  return message === undefined ? defaultRequired : requiredText(message);
}

function combine<T, S>(checks: readonly Check<T, S>[]): Check<T, S> {
  return (value, fields) => {
    for (let i = 0; i < checks.length; i++) {
      const check = checks[i]!;
      const issue = check(value, fields);
      if (issue !== undefined) return issue;
    }
    return undefined;
  };
}

export function compileRule<T, S>(
  rule: Rule<T, S> | readonly Rule<T, S>[]
): Check<T, S> {
  if (isList(rule)) {
    const checks = rule.map(compileRule<T, S>);
    const check = combine(checks);
    return checks.some(isRequiredRule) ? markRequired(check) : check;
  }
  return isSchema(rule) ? schemaCheck(rule) : rule;
}

export function validateOn(
  form: { setValidationMode(mode: ValidationMode): void },
  mode: ValidationMode
) {
  form.setValidationMode(mode);
}

export function minLength(
  length: number,
  message = `Enter at least ${length} characters`
): Validator<string> {
  return (value) => (value.length < length ? message : undefined);
}

export function email(
  message = 'Enter a valid email address'
): Validator<string> {
  return (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : message;
}
