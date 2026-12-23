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

## Bind a field

Read `field.get()` for the input value. Pass edits to `field.change` and focus
loss to `field.blur`. Read `field.visibleError.get()` for the message to show.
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
