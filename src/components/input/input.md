# Input

A text input component with styled border and background for collecting user input.

## Import

```tsx
import { Input } from 'heroui-native';
```

## Usage

### Bind text

For a standalone input, pass a writable string signal or form field directly.

```tsx
import { signal } from '@heroui-native/signals';
import { Input } from 'heroui-native';

const username = signal('');

<Input bind={username} placeholder="Username" />;
```

For a label, description or error that follows the same field, [bind the
parent TextField](../text-field/text-field.md#bind-a-field) and omit `bind`
on `Input`.

| Text source | How to use it |
| --- | --- |
| Controlled | Pass `value` and update it in `onChangeText`. |
| Uncontrolled | Pass `defaultValue` for the initial text or omit it to start empty. |
| Bound | Set the initial text on the signal or form field. A direct or inherited binding cannot be combined with `value` or `defaultValue`. |

#### Local overrides

A direct `bind` takes precedence over the nearest `TextField` binding for
text, focus and blur. It leaves the parent and siblings unchanged. Remove
the local binding to resume editing the parent field.

For `isDisabled` and `isInvalid`, an explicit prop on `Input` wins, including
`false`. Otherwise, a `true` flag from the parent still applies. If the
input binds a different field, that field can also disable the input or
mark it invalid.

#### Event callbacks

Pass `onChangeText`, `onFocus` and `onBlur` to `Input` in all three modes.
For a bound input, edits, focus and blur update the field before your
callback runs. For example, `onBlur` can read the updated touched state. Programmatic
writes and form resets do not trigger `onChangeText`.

### Basic Usage

Input can be used standalone or within a TextField component.

```tsx
import { Input } from 'heroui-native';

<Input placeholder="Enter your email" />;
```

### Reading and observing text

Use `defaultValue` for an initial value and let the native field handle typing. For a controlled input, pass `value` and update it from `onChangeText`. An empty string is controlled. Removing `value` clears the field. Changing `defaultValue` after mount does not reset an edit.

```tsx
import { Input, useInputSubscription, type InputRef } from 'heroui-native';
import { useRef } from 'react';

function EmailField({ onStarted }: { onStarted: () => void }) {
  const ref = useRef<InputRef>(null);

  useInputSubscription(ref, {
    callback(next, previous) {
      if (next.length > 0 && previous.length === 0) onStarted();
    },
  });

  return (
    <Input
      ref={ref}
      defaultValue=""
      placeholder="Email"
      keyboardType="email-address"
      onSubmitEditing={() => ref.current?.blur()}
    />
  );
}
```

The listener receives the next and previous accepted strings without an initial call. The hook keeps the latest callback and unsubscribes on unmount. Listening alone does not rerender the caller. For analytics, record the event and keep the field contents private.

With a controlled input, `onChangeText` receives the proposed edit. The listener only sees the string the parent commits, including any transformations. Native `onChange` events are forwarded unchanged.

### Within TextField

Input works seamlessly with TextField for complete form structure.

```tsx
import { Input, Label, TextField } from 'heroui-native';

<TextField>
  <Label>Email</Label>
  <Input placeholder="Enter your email" />
</TextField>;
```

### With Validation

Display error state when the input is invalid.

```tsx
import { FieldError, Input, Label, TextField } from 'heroui-native';

<TextField isRequired isInvalid={true}>
  <Label>Email</Label>
  <Input placeholder="Enter your email" />
  <FieldError>Please enter a valid email</FieldError>
</TextField>;
```

### With Local Invalid State Override

Override the context's invalid state for the input.

```tsx
import { FieldError, Input, Label, TextField } from 'heroui-native';

<TextField isInvalid={true}>
  <Label isInvalid={false}>Email</Label>
  <Input placeholder="Enter your email" isInvalid={false} />
  <FieldError>Email format is incorrect</FieldError>
</TextField>;
```

### Disabled State

Disable the input to prevent interaction.

```tsx
import { Input, Label, TextField } from 'heroui-native';

<TextField isDisabled>
  <Label>Disabled Field</Label>
  <Input placeholder="Cannot edit" value="Read only value" />
</TextField>;
```

### With Variant

Use different variants to style the input based on context.

```tsx
import { Input, Label, TextField } from 'heroui-native';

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

Customize the input appearance using className. The focus ring is an outline on iOS and a border on Android, so a ring color sets both; each platform uses its own.

```tsx
import { Input, Label, TextField } from 'heroui-native';

<TextField>
  <Label>Custom Styled</Label>
  <Input
    placeholder="Custom colors"
    className="bg-blue-50 data-[focused=true]:outline-blue-700 data-[focused=true]:border-blue-700"
  />
</TextField>;
```

### Inside a BottomSheet

`BottomSheet` moves with the keyboard natively, so a `Input` inside it needs no extra handlers. If the sheet content scrolls, pass the scroll view's ref to the sheet's `scrollableRef` so the focused field is kept above the keyboard.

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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/input.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

On the text input, `Input.Background`, and the container when there is a background layer:

| Attribute       | `true` when                                           |
| --------------- | ----------------------------------------------------- |
| `data-focused`  | The input is focused                                  |
| `data-invalid`  | The input is invalid: its own prop, else the field's  |
| `data-disabled` | The input is disabled: its own prop, else the field's |
| `data-readonly` | `editable={false}` while the input is enabled         |

```tsx
<Input className="data-[focused=true]:outline-success data-[focused=true]:border-success" />
```

The focus and invalid ring is an outline on iOS and a border on Android, so a ring color sets both. Its default color is the `--input-ring-color` variable. The ring and the field shadow are platform classes (`ios:outline`, `ios:shadow-field`, `android:border-[1.5px]`): override them with the same prefix (`ios:shadow-none`, `ios:outline-2`) or a state class.

## API Reference

### Input

| prop                      | type                       | default                                             | description                                                                                                                                                                                                                                                                       |
| ------------------------- | -------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bind                      | `InputBinding`             | `undefined`                                         | Overrides the inherited binding for this input only. Omit `value` and `defaultValue` when bound. |
| isDisabled                | `boolean`                  | `undefined`                                         | Overrides the disabled state for this input only. |
| isInvalid                 | `boolean`                  | `undefined`                                         | Whether the input is in an invalid state (overrides context)                                                                                                                                                                                                                      |
| variant                   | `'primary' \| 'secondary'` | `'primary'`                                         | Variant style for the input                                                                                                                                                                                                                                                       |
| className                 | `string`                   | -                                                   | Custom class name for the input                                                                                                                                                                                                                                                   |
| selectionColorClassName   | `string`                   | `"accent-accent data-[invalid=true]:accent-danger"` | Custom className for the selection color, matched against the data attributes                                                                                                                                                                                                     |
| placeholderColorClassName | `string`                   | `"field-placeholder"`                               | Custom className for the placeholder text color                                                                                                                                                                                                                                   |
| background                | `React.ReactNode`          | -                                                   | Background layer behind the text input. `undefined` renders the theme-aware default when the active theme registers default background content (fallback color follows the variant: primary → field token, secondary → default token); custom node replaces it; `null` removes it |
| ...TextInputProps         | `TextInputProps`           | -                                                   | All standard React Native TextInput props are supported                                                                                                                                                                                                                           |

> See [local overrides](#local-overrides) for how input props interact with shared field state.

### InputRef

The ref points to the native text input and retains its methods, including `focus()`, `blur()`, `clear()` and `isFocused()`. Use `InputRef` to access the additional methods.

- `getValue()` returns the accepted text without rendering.
- `subscribe({ callback, signal })` has the same change semantics as `useInputSubscription`. Call the returned function to unsubscribe or abort the optional signal.
- Calling `clear()` on an uncontrolled field updates subscribers. For controlled fields, set `value` to `''` to clear the accepted value.

### Input.Background

Absolute-fill container rendered behind the text input. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop          | type              | default   | description                                                                                    |
| ------------- | ----------------- | --------- | ---------------------------------------------------------------------------------------------- |
| children      | `React.ReactNode` | -         | Custom content inside the background container                                                 |
| className     | `string`          | -         | Additional CSS classes                                                                         |
| fallbackColor | `ThemeColor`      | `'field'` | Theme color token used as the opaque fallback on platforms without native blur (Android / web) |
| ...ViewProps  | `ViewProps`       | -         | All standard View props are supported                                                          |
