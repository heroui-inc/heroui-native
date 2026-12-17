import type { StandardSchemaV1 } from '@standard-schema/spec';
import { isSchema, type Issue } from './validation';

export type AsyncRules<S> = {
  [K in keyof S]?:
    | ((value: S[K], values: Readonly<S>) => Promise<string | undefined>)
    | StandardSchemaV1<S[K], unknown>;
};

async function check<S, K extends keyof S>(
  rules: AsyncRules<S>,
  key: K,
  snapshot: S
): Promise<Issue | undefined> {
  const rule = rules[key];
  if (!rule) return;
  const value = snapshot[key];
  if (isSchema(rule)) {
    const result = await rule['~standard'].validate(value);
    if (!result.issues) return;
    return {
      path: [key],
      message: result.issues[0]?.message ?? 'Invalid value',
    };
  }
  const message = await rule(value, snapshot);
  return message === undefined ? undefined : { path: [key], message };
}

export async function checkSnapshot<S>(
  snapshot: S,
  rules: AsyncRules<S> | undefined,
  spec: StandardSchemaV1 | undefined
): Promise<StandardSchemaV1.Result<unknown>> {
  if (rules) {
    const names = Object.keys(rules) as (keyof S & string)[];
    const results = await Promise.all(
      names.map((key) => check(rules, key, snapshot))
    );
    const issues = results.filter(
      (issue): issue is Issue => issue !== undefined
    );
    if (issues.length) return { issues };
  }
  return spec ? spec['~standard'].validate(snapshot) : { value: snapshot };
}
