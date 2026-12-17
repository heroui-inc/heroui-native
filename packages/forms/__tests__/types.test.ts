import { z } from 'zod';
import { createForm, schema, validateOn } from '../src';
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
