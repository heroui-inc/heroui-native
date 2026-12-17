import { z } from 'zod';
import { createForm, email, required, schema, validateOn } from '../src';
import { useForm } from '../src/react';

it('preserves parsed submit types after adding computed properties', () => {
  const form = createForm({ age: '42', name: '42' })
    .validate({
      name: z.string(),
      age: (s, fields) => (fields.name.get() === s ? undefined : 'error'),
    })
    .use(validateOn, 'blur')
    .use(schema, z.object({ age: z.string().transform(Number) }))
    .computed(({ age }) => ({ label: () => age.get() }));
  expect.assertions(2);
  expect(
    form.submit((data) => {
      const n: number = data.age;
      expect(n).toBe(42);
    })
  ).toBe(true);
});

export function checkTypes() {
  const base = createForm({ age: '', name: '' });
  const invalid: boolean = base.name.invalid.get();
  // @ts-expect-error Validation state is read-only.
  base.name.invalid.set(invalid);
  // @ts-expect-error The message is available through error.
  base.name.visibleError;
  // @ts-expect-error wrong field value
  base.validate({ age: z.number() });
  // @ts-expect-error unknown field
  base.validate({ foo: () => undefined });
  // @ts-expect-error invalid trigger
  base.use(validateOn, 'edit');
  // @ts-expect-error wrong object input
  base.use(schema, z.object({ age: z.number() }));
  const chained = base
    .validate({ age: (v) => v })
    .use(validateOn, 'blur')
    .use(schema, z.object({ age: z.string().transform(Number) }), {
      on: 'submit',
    })
    .methods(({ age }) => ({ a: age.get }))
    .validate({ age: z.string() });
  chained.submit((data) => {
    const n: number = data.age;
    n.toFixed();
    // @ts-expect-error parsed age is numeric
    data.age.toUpperCase();
    // @ts-expect-error schema strips name
    data.name.toUpperCase();
  });
}

export function useProfile() {
  const profile = useForm(
    { email: '', confirm: '', age: 0 },
    {
      email: [required(), email()],
      confirm: (value, fields) =>
        value === fields.email.get() ? undefined : 'Mismatch',
      age: (value) => (value < 18 ? 'Too young' : undefined),
    },
    { validateOn: 'submit' }
  );
  profile.age.set(3);
  // @ts-expect-error age stays numeric
  profile.age.set('3');
  // @ts-expect-error unknown field
  useForm({ email: '' }, { other: required() });
  // @ts-expect-error validator expects text
  useForm({ age: 0 }, { age: email() });
  // @ts-expect-error invalid validation mode
  useForm({ email: '' }, undefined, { validateOn: 'edit' });
  // @ts-expect-error only form factories are accepted
  useForm(() => ({ foo: '' }));
  return profile;
}

const makeProfile = () =>
  createForm({ age: '' })
    .use(schema, z.object({ age: z.string().transform(Number) }))
    .methods(({ age }) => ({ clearAge: () => age.set('') }));

export function useExtendedForm() {
  const form = useForm(makeProfile);
  form.clearAge();
  form.submit(({ age }) => {
    age.toFixed();
    // @ts-expect-error parsed age is a number
    age.toUpperCase();
  });
  return form;
}
