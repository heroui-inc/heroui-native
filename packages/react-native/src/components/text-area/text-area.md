# TextArea

A multiline text input component with styled border and background for collecting longer user input.

## Import

```tsx
import { TextArea } from 'heroui-native';
```

## Usage

### Basic Usage

TextArea can be used standalone or within a TextField component.

```tsx
import { TextArea } from 'heroui-native';

<TextArea placeholder="Enter your message" />;
```

### Within TextField

TextArea works seamlessly with TextField for complete form structure.

```tsx
import { Description, Label, TextArea, TextField } from 'heroui-native';

<TextField>
  <Label>Message</Label>
  <TextArea placeholder="Enter your message here..." />
  <Description>Please provide as much detail as possible.</Description>
</TextField>;
```

### With Validation

Display error state when the text area is invalid.

```tsx
import { FieldError, Label, TextArea, TextField } from 'heroui-native';

<TextField isRequired isInvalid={true}>
  <Label>Message</Label>
  <TextArea placeholder="Enter your message" />
  <FieldError>Please enter a valid message</FieldError>
</TextField>;
```

### Disabled State

Disable the text area to prevent interaction.

```tsx
import { Label, TextArea, TextField } from 'heroui-native';

<TextField isDisabled>
  <Label>Disabled Field</Label>
  <TextArea placeholder="Cannot edit" value="Read only value" />
</TextField>;
```

### With Variant

Use different variants to style the text area based on context.

```tsx
import { Label, TextArea, TextField } from 'heroui-native';

<TextField>
  <Label>Primary Variant</Label>
  <TextArea placeholder="Primary style text area" variant="primary" />
</TextField>

<TextField>
  <Label>Secondary Variant</Label>
  <TextArea placeholder="Secondary style text area" variant="secondary" />
</TextField>
```

### Custom Styling

Customize the text area appearance using className. The focus ring is an outline on iOS and a border on Android, so a ring color sets both; each platform uses its own.

```tsx
import { Label, TextArea, TextField } from 'heroui-native';

<TextField>
  <Label>Custom Styled</Label>
  <TextArea
    placeholder="Custom colors"
    className="bg-blue-50 data-[focused=true]:outline-blue-700 data-[focused=true]:border-blue-700"
  />
</TextField>;
```

## Example

```tsx
import {
  Description,
  FieldError,
  Label,
  TextArea,
  TextField,
} from 'heroui-native';
import { View } from 'react-native';

export default function TextAreaExample() {
  return (
    <View className="gap-8">
      <TextField>
        <Label>Primary Variant</Label>
        <TextArea placeholder="Primary style text area" variant="primary" />
        <Description>Default variant with primary styling</Description>
      </TextField>

      <TextField>
        <Label>Secondary Variant</Label>
        <TextArea placeholder="Secondary style text area" variant="secondary" />
        <Description>Secondary variant for surfaces</Description>
      </TextField>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/text-area.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On the text input, and the container when there is a background layer:

| Attribute       | `true` when                                               |
| --------------- | --------------------------------------------------------- |
| `data-focused`  | The text area is focused                                  |
| `data-invalid`  | The text area is invalid: its own prop, else the field's  |
| `data-disabled` | The text area is disabled: its own prop, else the field's |
| `data-readonly` | `editable={false}` while the text area is enabled         |

```tsx
<TextArea className="data-[focused=true]:outline-success data-[focused=true]:border-success" />
```

TextArea is an `Input`: see [Input](../input/input.md#data-attributes).

## API Reference

TextArea extends [Input](../input/input.md) component and inherits all its props. The only differences are default values: `multiline` defaults to `true` and `textAlignVertical` defaults to `'top'`.
