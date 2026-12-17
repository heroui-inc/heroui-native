# TextField

`TextField` groups a label, an editable `Input`, a description and an error message. It shares field state with its children. The nested `Input` handles text editing and focus.

## Import

```tsx
import { TextField } from 'heroui-native';
```

## Anatomy

```tsx
<TextField>
  <Label>...</Label>
  <Input />
  <Description>...</Description>
  <FieldError>...</FieldError>
</TextField>
```

- **TextField**: Root container that provides spacing and state management
- **Label**: Label with optional asterisk for required fields (from [Label](../label/label.md) component)
- **Input**: Input container with animated border and background (from [Input](../input/input.md) component)
- **Description**: Secondary descriptive helper text (from [Description](../description/description.md) component)
- **FieldError**: Validation error message display (from [FieldError](../field-error/field-error.md) component)

## Usage

### Basic Usage

TextField provides a complete form input structure with label and description.

```tsx
<TextField>
  <Label>Email</Label>
  <Input placeholder="Enter your email" />
  <Description>We'll never share your email</Description>
</TextField>
```

### Bind a field

For a compound field, **put `bind` on `TextField` once**. The nested `Input`
edits the field, the `Label` reads its required state, and `FieldError` displays
its validation message. Put `onChangeText`, `onFocus` and `onBlur` on `Input`.

```tsx
import { email, required } from '@heroui-native/forms';
import { useForm } from '@heroui-native/forms/react';
import { FieldError, Input, Label, TextField } from 'heroui-native';

export function EmailField() {
  const profile = useForm(
    { email: '' },
    { email: [required(), email()] }
  );

  return (
    <TextField bind={profile.email}>
      <Label>Email</Label>
      <Input keyboardType="email-address" autoCapitalize="none" />
      <FieldError />
    </TextField>
  );
}
```

Each mounted `EmailField` gets its own form. Parent renders preserve edits.
For several fields in one form, call `useForm` once in the parent and bind
each `TextField` to its own field. Pass a factory to `useForm(createProfile)`
when the form needs chained extensions.

Give `FieldError` children to replace the field's message. A plain writable
string signal supplies text only, so provide your own `isInvalid` and error
message when using one.

### Share a form across components

Use `createForm` outside React when multiple components should edit the same
form instance. In this example all mounted company inputs share one value.

```tsx
import { createForm, email, minLength, required } from '@heroui-native/forms';
import { FieldError, Input, Label, TextField } from 'heroui-native';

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

export function CompanyField() {
  return (
    <TextField bind={profile.company}>
      <Label>Company</Label>
      <Input />
      <FieldError />
    </TextField>
  );
}
```

`required()` marks the label with an asterisk immediately. Leaving Company
empty and moving focus away shows “Enter your company”. Entering a value
clears the message. You can omit `isRequired` because the rule supplies it.

### Shared state and local overrides

Use `isDisabled`, `isRequired` and `isInvalid` on `TextField` to coordinate
the parts even without a binding. `isRequired` only controls the indicator.
Use the `required()` rule for both validation and the indicator.

Each explicit prop, including `false`, overrides the corresponding bound flag.
Omit the prop or pass `undefined` to follow the field again. These props do
not write to the form.

A direct `Input` binding affects only that input. For example, with two fields
in the same form, the following input edits `username` while the label and
error still follow `email`.

```tsx
<TextField bind={form.email}>
  <Label>Email</Label>
  <Input bind={form.username} />
  <FieldError />
</TextField>
```

Remove `bind` from `Input` to edit `email` again. Use a separate `TextField`
for each value that needs its own label and error. See
[Input binding rules](../input/input.md#bind-text) for flag precedence and callbacks.

### With Required Field

Mark fields as required to show an asterisk in the label.

```tsx
<TextField isRequired>
  <Label>Username</Label>
  <Input placeholder="Choose a username" />
</TextField>
```

### With Validation

Display error messages when the field is invalid.

```tsx
import { FieldError, Input, Label, TextField } from 'heroui-native';

<TextField isRequired isInvalid={true}>
  <Label>Email</Label>
  <Input placeholder="Enter your email" />
  <FieldError>Please enter a valid email</FieldError>
</TextField>;
```

### With Local Invalid State Override

A child inherits field state unless it sets its own prop. An explicit `false` overrides the parent. Remove the prop or pass `undefined` to resume inheritance.

In this example the label, input and description keep their normal appearance while the error follows the field's validation state.

```tsx
import {
  Description,
  FieldError,
  Input,
  Label,
  TextField,
} from 'heroui-native';

<TextField isInvalid={true}>
  <Label isInvalid={false}>Email</Label>
  <Input placeholder="Enter your email" isInvalid={false} />
  <Description isInvalid={false}>
    Use your work email address.
  </Description>
  <FieldError>Email format is incorrect</FieldError>
</TextField>;
```

### Multiline Input

Create text areas for longer content.

```tsx
<TextField>
  <Label>Message</Label>
  <Input placeholder="Type your message..." multiline numberOfLines={4} />
  <Description>Maximum 500 characters</Description>
</TextField>
```

### Disabled State

Disable the entire field to prevent interaction.

```tsx
<TextField isDisabled>
  <Label>Disabled Field</Label>
  <Input placeholder="Cannot edit" value="Read only value" />
</TextField>
```

### With Variant

Use different variants to style the input based on context.

```tsx
<TextField>
  <Label>Primary Variant</Label>
  <Input placeholder="Primary style" variant="primary" />
</TextField>

<TextField>
  <Label>Secondary Variant</Label>
  <Input placeholder="Secondary style" variant="secondary" />
</TextField>
```

### Custom Styling

Customize the input appearance using className.

```tsx
<TextField>
  <Label>Custom Styled</Label>
  <Input
    placeholder="Custom colors"
    className="bg-blue-50 border-blue-500 focus:border-blue-700"
  />
</TextField>
```

## Example

```tsx
import { Ionicons } from '@expo/vector-icons';
import { Description, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledIonicons = withUniwind(Ionicons);

export const TextInputContent = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <View className="gap-4">
      <TextField isRequired>
        <Label>Email</Label>
        <Input
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Description>
          We'll never share your email with anyone else.
        </Description>
      </TextField>

      <TextField isRequired>
        <Label>New password</Label>
        <View className="w-full flex-row items-center">
          <Input
            value={password}
            onChangeText={setPassword}
            className="flex-1 px-10"
            placeholder="Enter your password"
            secureTextEntry={!isPasswordVisible}
          />
          <StyledIonicons
            name="lock-closed-outline"
            size={16}
            className="absolute left-3.5 text-muted"
            pointerEvents="none"
          />
          <Pressable
            className="absolute right-4"
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          >
            <StyledIonicons
              name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              className="text-muted"
            />
          </Pressable>
        </View>
        <Description>Password must be at least 6 characters</Description>
      </TextField>
    </View>
  );
};
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/text-field.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

On `TextField`:

| Attribute       | `true` when           |
| --------------- | --------------------- |
| `data-disabled` | The field is disabled |
| `data-invalid`  | The field is invalid  |
| `data-required` | The field is required |

```tsx
<TextField isInvalid className="data-[invalid=true]:gap-2">
  ...
</TextField>
```

The parts inside carry their own: [Label](../label/label.md#data-attributes), [Input](../input/input.md#data-attributes), [TextArea](../text-area/text-area.md#data-attributes) and [Description](../description/description.md#data-attributes).

## API Reference

### TextField

| prop         | type                         | default     | description                                                                               |
| ------------ | ---------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| bind         | `InputBinding`               | `undefined` | Shares a writable string signal or form field with descendants                           |
| children     | `React.ReactNode`            | -           | Content to render inside the text field                                                   |
| isDisabled   | `boolean`                    | `undefined` | Overrides the bound disabled state for the field and its parts                           |
| isInvalid    | `boolean`                    | `undefined` | Overrides the bound invalid state and controls error visibility                          |
| isRequired   | `boolean`                    | `undefined` | Overrides the bound required state and controls the label asterisk                       |
| className    | `string`                     | -           | Custom class name for the root element                                                    |
| animation    | `"disable-all" \| undefined` | `undefined` | Animation configuration. Use `"disable-all"` to disable all animations including children |
| ...ViewProps | `ViewProps`                  | -           | All standard React Native View props are supported                                        |

> **Note**: For Label, Input, Description, and FieldError components, see their respective documentation:
>
> - [Label documentation](../label/label.md)
> - [Input documentation](../input/input.md)
> - [Description documentation](../description/description.md)
> - [FieldError documentation](../field-error/field-error.md)
>
> These components inherit the nearest `TextField` defaults unless they supply their own props.

## Hooks

### useTextField

Hook to access the TextField context values. Must be used within a `TextField` component.

```tsx
import { TextField, useTextField } from 'heroui-native';

function CustomComponent() {
  const { isDisabled, isInvalid, isRequired } = useTextField();

  // Use the context values...
}
```

#### Returns

| property   | type      | description                                   |
| ---------- | --------- | --------------------------------------------- |
| isDisabled | `boolean` | Whether the entire text field is disabled     |
| isInvalid  | `boolean` | Whether the text field is in an invalid state |
| isRequired | `boolean` | Whether the text field is required            |
