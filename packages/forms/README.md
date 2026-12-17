# `@heroui-native/forms`

`createForm` turns initial values into fields. Each field tracks its current
value, whether it has been touched or changed, and its validation message.

```ts
import { createForm, email, minLength, validateOn } from '@heroui-native/forms';

const profile = createForm({ name: '', email: '', confirm: '' })
  .validate({
    name: minLength(2),
    email: email(),
    confirm: (value, fields) =>
      value === fields.email.get() ? undefined : 'Addresses must match',
  })
  .use(validateOn, 'blur');

profile.name.change('Ada');
profile.email.change('ada@example.org');
profile.confirm.change('ada@example.org');
profile.confirm.blur();

profile.submit((values) => console.log(values));
```

## Create a form in React

Import `useForm` from `@heroui-native/forms/react` for a separate form per
mounted component. Pass initial values, optional rules and an optional
validation mode directly.

```tsx
import { email, required } from '@heroui-native/forms';
import { useForm } from '@heroui-native/forms/react';

export function useProfile() {
  return useForm(
    { email: '' },
    { email: [required(), email()] },
    { validateOn: 'blur' }
  );
}
```

`useForm({ email: '' })` also works without rules. The hook keeps the same
form across renders. It reads the arguments on initialization, so a parent
render does not reset edits or replace rules. To change rules later, call
`form.validate(rules)` from an event handler.

For reusable setup or chained extensions, pass a factory directly.

```tsx
import { createForm, required } from '@heroui-native/forms';
import { useForm } from '@heroui-native/forms/react';

const createProfile = () =>
  createForm({ name: '' })
    .validate({ name: required() })
    .methods(({ name }) => ({ clearName: () => name.set('') }));

export function useProfileWithActions() {
  return useForm(createProfile);
}
```

Keep factories pure. React Strict Mode can call an initializer twice in
development. The main `@heroui-native/forms` entry point works without React.

## Bind a field

Read `field.get()` for the input value. Pass edits to `field.change` and focus
loss to `field.blur`. Read `field.error.get()` for the message to show and
`field.invalid.get()` for the corresponding boolean. Before feedback appears,
these return `undefined` and `false`, even if validation would fail.
Call `field.validate()` to check the value and reveal any error.
The default is to show feedback on blur. Choose `'change'` or `'submit'` to
change when feedback first appears.

`field.dirty.get()` tells you whether the value differs from its initial value.
`field.touched.get()` tells you whether the field has blurred.

## Validate and submit

A rule returns an error message or `undefined`. It can read other fields, as
the confirmation rule does above. An ordered list of rules stops at the first
error. Calling `.validate(rules)` updates only the rules you supply.

- `profile.validate()` reveals errors and returns whether the form is valid.
- `profile.submit(callback)` validates the form and calls the callback with valid values.
- `profile.reset()` restores the initial values and clears field interaction state and submission attempts.

Fields also accept synchronous schemas. Use `.use(schema, objectSchema)` with
the exported `schema` extension to validate the full form and receive parsed
values on submit. Read `profile.issues.get()` for the object schema’s issues.

## Required text fields

Use `required()` to reject empty or missing text and set the field's
`required` flag. A bound label can show the required indicator before
validation runs. Place `required()` first to show its message for empty text
before checking the format or length.

```ts
import { createForm, email, minLength, required } from '@heroui-native/forms';

const profile = createForm({
  email: '',
  username: '',
  password: '',
  company: '',
}).validate({
  email: [required(), email()],
  username: [required(), minLength(3)],
  password: [required(), minLength(8)],
  company: required('Enter your company'),
});

profile.company.required.get(); // true
profile.company.blur();
profile.company.error.get(); // 'Enter your company'
```

The rule rejects `''`, `null` and `undefined`. It does not trim whitespace.
Adding or removing the rule updates the flag. Other validators, such as
`email()`, can reject empty text without setting the required indicator.

## Field and form state

`required`, `disabled` and `readOnly` are writable presentation flags. They
survive a reset. Setting a flag manually does not change validation. All fields remain
part of validation and submission, including disabled fields.

```ts
profile.email.required.set(true);
profile.email.readOnly.set(false);
profile.confirm.disabled.set(true);
```

Bindings update `focused` on focus and blur. Validation marks fields touched
without moving focus. Reset restores initial values and clears feedback
without moving focus or changing field configuration.

`valid` is the inverse of `invalid`. Both reflect the current feedback mode.
`isDirty` tracks whether any field differs from its initial value. `isValid`
tracks visible field errors, object issues and in-progress asynchronous
validation. A pristine form can report `true` before its first validation.
Use `validate()` or `validateAsync()` for a definitive check.

## Asynchronous validation

Use `validateAsync(rules)` for an explicit check or `submitAsync(save, rules)`
to check and save the same snapshot. Both run configured synchronous rules
first. The optional async rules receive the field value and the full snapshot.
They apply only to that call. Both methods also await an object schema
configured with `.use(schema, spec)`.

```ts
const checks = {
  email: async (value: string) =>
    (await emailAvailable(value)) ? undefined : 'Address already in use',
};

await profile.validateAsync(checks);
await profile.submitAsync(saveProfile, checks);
```

`validating` tracks the fields being checked. An object schema checks the
whole form. `isSubmitting` tracks a submission, and `pending` covers field
validation or form submission. Edits, resets and newer checks invalidate
older validation results. The underlying request may still finish.

A validation failure returns `false`. A thrown error or rejected promise
propagates to the caller. `submit` also accepts an async save callback after
synchronous validation. Await it to observe completion or handle a failure.
