import { batch } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import * as v from 'valibot';
import { z } from 'zod';
import {
  createForm,
  email,
  field,
  minLength,
  schema,
  validateOn,
} from '../src';

it('configures in place, merges rules and keeps field identity and store members', () => {
  const base = createForm({ name: '', email: '' });
  const originalName = base.name;
  const form = base
    .validate({ name: minLength(2) })
    .use(validateOn, 'blur')
    .computed(({ name }) => ({ label: () => name.get().trim() }))
    .methods(({ name }) => ({ rename: name.change }))
    .validate({ email: email() });
  expect(form).toBe(base);
  expect(form.name).toBe(originalName);
  expect(form.validate()).toBe(false);
  expect(form.submitCount.get()).toBe(0);
  expect(form.name.visibleError.get()).toBe('Enter at least 2 characters');
  expect(form.email.visibleError.get()).toBe('Enter a valid email address');
  form.rename(' Ada ');
  form.email.change('ada@example.org');
  expect(form.label.get()).toBe('Ada');
  expect(form.validate()).toBe(true);
  const save = jest.fn();
  expect(form.submit(save)).toBe(true);
  expect(save).toHaveBeenCalledWith({
    name: ' Ada ',
    email: 'ada@example.org',
  });
});

it('reconfigures a cached field without executing an unrelated validator', () => {
  const check = jest.fn(() => undefined);
  const form = createForm({ name: 'A', other: 'ok' }).validate({
    other: check,
  });
  const changed = jest.fn();
  const sub = form.name.visibleError.subscribe(changed);
  form.validate();
  check.mockClear();
  form.validate({ name: z.string().min(2, 'Short') });
  expect(changed.mock.calls).toEqual([['Short']]);
  form.validate({ name: minLength(1) });
  expect(changed.mock.calls).toEqual([['Short'], [undefined]]);
  expect(form.other.error.get()).toBeUndefined();
  expect(check).not.toHaveBeenCalled();
  sub.dispose();
});

it.each(['change', 'blur', 'submit'] as const)(
  'keeps mixed validators lazy in %s mode and stops at the first error',
  (mode) => {
    const last = jest.fn(() => undefined);
    const form = createForm({ name: '' })
      .validate({
        name: [
          minLength(2, 'Short'),
          z.string().startsWith('A', 'Start with A'),
          last,
        ],
      })
      .use(validateOn, mode);
    expect(form.name.visibleError.get()).toBeUndefined();
    form.name.change('x');
    expect(form.name.visibleError.get()).toBe(
      mode === 'change' ? 'Short' : undefined
    );
    form.name.blur();
    expect(form.name.visibleError.get()).toBe(
      mode === 'submit' ? undefined : 'Short'
    );
    expect(form.submit(jest.fn())).toBe(false);
    form.name.change('xy');
    expect(form.name.visibleError.get()).toBe('Start with A');
    expect(last).not.toHaveBeenCalled();
    form.name.change('Ada');
    expect(form.name.visibleError.get()).toBeUndefined();
    expect(last).toHaveBeenCalledTimes(1);
    form.reset();
    expect(form.name.visibleError.get()).toBeUndefined();
    expect(form.submitCount.get()).toBe(0);
  }
);

it('mixes Valibot and linked rules without running a schema for a sibling write', () => {
  const calls = jest.fn(() => true);
  const form = createForm({ email: '', confirm: '', other: '' })
    .validate({
      email: v.pipe(v.string(), v.check(calls), v.email('Invalid')),
      confirm: (value, fields) =>
        value === fields.email.get() ? undefined : 'Mismatch',
    })
    .use(validateOn, 'change');
  form.email.change('bad');
  expect(form.email.visibleError.get()).toBe('Invalid');
  form.confirm.change('bad');
  expect(form.confirm.visibleError.get()).toBeUndefined();
  form.other.change('test');
  expect(form.email.visibleError.get()).toBe('Invalid');
  expect(calls).toHaveBeenCalledTimes(1);
  form.email.change('ada@example.org');
  expect(form.confirm.visibleError.get()).toBe('Mismatch');
  expect(form.email.visibleError.get()).toBeUndefined();
});

it('accepts schemas on standalone fields without rewriting their editable value', () => {
  const amount = field(
    '',
    z.string().regex(/^\d+$/, 'Digits').transform(Number),
    'change'
  );
  amount.change('a');
  expect(amount.visibleError.get()).toBe('Digits');
  amount.change('04');
  expect(amount.validate()).toBe(true);
  expect(amount.get()).toBe('04');
});

it('runs an object schema only on explicit checks and passes parsed output on success', () => {
  const checks = jest.fn(() => true);
  const spec = z
    .object({
      age: z.string().regex(/^\d+$/, 'Digits').transform(Number),
      name: z.string().trim(),
    })
    .refine(checks);
  const form = createForm({ age: '', name: '', extra: true })
    .validate({ name: minLength(2) })
    .use(validateOn, 'change')
    .use(schema, spec, { on: 'submit' });
  const save = jest.fn();
  expect(form.submit(save)).toBe(false);
  expect(checks).not.toHaveBeenCalled();
  form.name.change(' Ada ');
  form.age.change('wrong');
  expect(form.age.visibleError.get()).toBeUndefined();
  expect(checks).not.toHaveBeenCalled();
  expect(form.validate()).toBe(false);
  expect(form.age.visibleError.get()).toBe('Digits');
  expect(form.issues.get()[0]?.path).toEqual(['age']);
  expect(save).not.toHaveBeenCalled();
  form.age.change('42');
  expect(form.age.visibleError.get()).toBeUndefined();
  expect(form.issues.get()).toHaveLength(0);
  expect(form.submit(save)).toBe(true);
  expect(save.mock.calls).toEqual([[{ name: 'Ada', age: 42 }]]);
  expect(form.name.get()).toBe(' Ada ');
  expect(form.age.get()).toBe('42');
  expect(form.submitCount.get()).toBe(2);
});

it('reports root and structured paths, keeps the first message and releases failed-snapshot listeners', () => {
  const issues = [
    { message: 'Root' },
    { message: 'First', path: [{ key: 'name' }] },
    { message: 'Second', path: ['name'] },
    { message: 'Unknown', path: ['missing'] },
  ];
  const spec: StandardSchemaV1 = {
    '~standard': {
      version: 1,
      vendor: 'fixture',
      validate: () => ({ issues }),
    },
  };
  const unrelated = jest.fn(() => undefined);
  const form = createForm({ name: '', other: '' })
    .validate({ other: unrelated })
    .use(schema, spec);
  const sub = form.name.visibleError.subscribe(() => {});
  const before = countSubscribers(form.name);
  const save = jest.fn();
  expect(form.submit(save)).toBe(false);
  expect(save).not.toHaveBeenCalled();
  expect(form.issues.get()).toEqual(issues);
  expect(form.name.visibleError.get()).toBe('First');
  expect(form.validate()).toBe(false);
  expect(countSubscribers(form.other)).toBe(1);
  unrelated.mockClear();
  form.name.change('Ada');
  expect(form.name.visibleError.get()).toBeUndefined();
  expect(form.other.error.get()).toBeUndefined();
  expect(unrelated).not.toHaveBeenCalled();
  expect(countSubscribers(form.other)).toBe(0);
  expect(form.issues.get()).toEqual([]);
  form.validate();
  form.reset();
  expect(form.issues.get()).toEqual([]);
  expect(countSubscribers(form.name)).toBe(before);
  sub.dispose();
});

it('preserves a Valibot object transform through the store chain', () => {
  const spec = v.pipe(
    v.object({ count: v.string() }),
    v.transform(({ count }) => Number(count))
  );
  const form = createForm({ count: '12' })
    .use(schema, spec)
    .use(validateOn, 'submit');
  const save = jest.fn();
  form.submit((n) => save(n.toFixed(1)));
  expect(save).toHaveBeenCalledWith('12.0');
});

it('fails explicitly on async schemas instead of accepting pending validation', () => {
  const spec: StandardSchemaV1 = {
    '~standard': {
      version: 1,
      vendor: 'fixture',
      validate: async () => ({ value: 1 }),
    },
  };
  const save = jest.fn();
  expect(() =>
    field(
      'ok',
      z.string().refine(async () => true)
    ).validate()
  ).toThrow('Async schemas');
  expect(() => createForm({ name: '' }).use(schema, spec).submit(save)).toThrow(
    'Async schemas'
  );
  expect(save).not.toHaveBeenCalled();
});

it('keeps issues from the latest validation inside a batch', () => {
  const form = createForm({ name: 'Ada' }).use(
    schema,
    z.object({ name: z.string().min(2, 'Short') })
  );
  batch(() => {
    form.name.change('x');
    expect(form.validate()).toBe(false);
  });
  expect(form.name.visibleError.get()).toBe('Short');
  batch(() => {
    form.name.change('y');
    expect(form.validate()).toBe(false);
  });
  expect(form.name.visibleError.get()).toBe('Short');
  form.name.change('Ada');
  expect(form.name.visibleError.get()).toBeUndefined();
});

it('changes feedback mode in place without replacing the typed value', () => {
  const form = createForm({ name: '' })
    .validate({ name: minLength(2, 'Short') })
    .use(validateOn, 'change');
  form.name.change('x');
  expect(form.name.visibleError.get()).toBe('Short');
  expect(form.use(validateOn, 'blur')).toBe(form);
  expect(form.name.visibleError.get()).toBeUndefined();
  form.name.blur();
  expect(form.name.visibleError.get()).toBe('Short');
  form.use(validateOn, 'submit');
  expect(form.name.visibleError.get()).toBeUndefined();
  expect(form.name.get()).toBe('x');
  expect(form.validate()).toBe(false);
  expect(form.name.visibleError.get()).toBe('Short');
});

it('isolates late rules and schema issues across initially unconfigured fields and forms', () => {
  const first = createForm({ name: '', other: '' });
  const second = createForm({ name: '' });
  const changes = jest.fn();
  const link = first.name.error.subscribe(changes);
  expect(first.name.error.get()).toBeUndefined();
  first.validate({ name: minLength(2, 'Short') });
  expect(first.name.error.get()).toBe('Short');
  expect(first.other.error.get()).toBeUndefined();
  expect(second.name.error.get()).toBeUndefined();
  first.validate({ name: undefined });
  expect(changes.mock.calls).toEqual([['Short'], [undefined]]);
  first.use(schema, z.object({ other: z.string().min(1, 'Required') }));
  expect(first.validate()).toBe(false);
  expect(first.other.error.get()).toBe('Required');
  expect(first.name.error.get()).toBeUndefined();
  expect(second.name.error.get()).toBeUndefined();
  first.other.change('ok');
  expect(first.other.error.get()).toBeUndefined();
  expect(changes).toHaveBeenCalledTimes(2);
  link.dispose();
});

it('applies only own rules from a sparse patch', () => {
  const form = createForm({ name: '', other: '' });
  const patch = Object.create({ other: minLength(1), unknown: minLength(1) });
  patch.name = minLength(2, 'Short');
  form.validate(patch);
  expect(form.name.error.get()).toBe('Short');
  expect(form.other.error.get()).toBeUndefined();
  const own = Object.create(null);
  own.other = minLength(1, 'Missing');
  form.validate(own);
  expect(form.other.error.get()).toBe('Missing');
  expect(form.name.error.get()).toBe('Short');
});

it('reuses a callback across forms without capturing the wrong fields', () => {
  function matches(value: string, fields: { name: { get(): string } }) {
    return fields.name.get() === value ? undefined : 'Mismatch';
  }
  const first = createForm({ name: 'A', confirm: 'A' }).validate({
    confirm: [minLength(1), matches],
  });
  const second = createForm({ name: 'B', confirm: 'A' }).validate({
    confirm: matches,
  });
  expect(first.confirm.error.get()).toBeUndefined();
  expect(second.confirm.error.get()).toBe('Mismatch');
  second.name.change('A');
  first.name.change('B');
  expect(first.confirm.error.get()).toBe('Mismatch');
  expect(second.confirm.error.get()).toBeUndefined();
});
