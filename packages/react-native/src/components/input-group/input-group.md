# InputGroup

A compound layout component that groups an input with optional prefix and suffix decorators.

## Import

```tsx
import { InputGroup } from 'heroui-native';
```

## Anatomy

```tsx
<InputGroup>
  <InputGroup.Prefix>...</InputGroup.Prefix>
  <InputGroup.Input />
  <InputGroup.Suffix>...</InputGroup.Suffix>
</InputGroup>
```

- **InputGroup** wraps the parts in a native View and shares disabled state and animation settings.
- **InputGroup.Prefix** sits at the leading edge. Its width sets `paddingStart` on the input.
- **InputGroup.Suffix** sits at the trailing edge. Its width sets `paddingEnd` on the input.
- **InputGroup.Input** accepts all [Input](../input/input.md) props, including the text value and ref.

The spacing follows the layout direction. Removing a decorator releases its space. Explicit `paddingStart` or `paddingEnd` in the input's `style` takes precedence over the measured width.

## Usage

### Basic Usage

The InputGroup component uses compound parts to attach prefix and suffix content to an input.

```tsx
<InputGroup>
  <InputGroup.Prefix>...</InputGroup.Prefix>
  <InputGroup.Input placeholder="Enter text" />
  <InputGroup.Suffix>...</InputGroup.Suffix>
</InputGroup>
```

### Observe text changes

Pass an `InputRef` to `InputGroup.Input` to read the current text with `getValue()` or call native methods such as `focus()`. The root ref points to the container View.

```tsx
import { InputGroup, useInputSubscription, type InputRef } from 'heroui-native';
import { useRef } from 'react';

function Username({
  onLengthChange,
}: {
  onLengthChange: (length: number) => void;
}) {
  const ref = useRef<InputRef>(null);

  useInputSubscription(ref, {
    callback: (next) => onLengthChange(next.length),
  });

  return (
    <InputGroup>
      <InputGroup.Input ref={ref} defaultValue="" placeholder="Username" />
    </InputGroup>
  );
}
```

Use `defaultValue` for uncontrolled editing. With `value` and `onChangeText`, subscribers only receive text the parent accepts. The hook calls `callback(next, previous)` without rerendering the listener. It skips initial and unchanged values.

For an imperative subscription, call `ref.current?.subscribe({ callback, signal })`. Call the returned function or abort the optional signal to stop listening.

### With Prefix Only

Attach leading content such as icons to the input.

```tsx
<InputGroup>
  <InputGroup.Prefix isDecorative>
    <PersonIcon size={16} />
  </InputGroup.Prefix>
  <InputGroup.Input placeholder="Username" />
</InputGroup>
```

### With Suffix Only

Attach trailing content such as icons to the input.

```tsx
<InputGroup>
  <InputGroup.Input placeholder="Search products..." />
  <InputGroup.Suffix isDecorative>
    <MagnifierIcon size={16} />
  </InputGroup.Suffix>
</InputGroup>
```

### Decorative vs Interactive

Set `isDecorative` on Prefix or Suffix to make touches pass through to the Input and hide the content from screen readers. Omit it when the decorator contains interactive elements.

```tsx
<InputGroup>
  <InputGroup.Prefix isDecorative>
    <LockIcon size={16} />
  </InputGroup.Prefix>
  <InputGroup.Input placeholder="Enter your password" secureTextEntry />
  <InputGroup.Suffix>
    <Pressable onPress={togglePasswordVisibility}>
      <EyeIcon size={16} />
    </Pressable>
  </InputGroup.Suffix>
</InputGroup>
```

### Disabled State

Disable the entire input group. The disabled state cascades to all child components.

```tsx
<InputGroup isDisabled>
  <InputGroup.Prefix isDecorative>
    <LockIcon size={16} />
  </InputGroup.Prefix>
  <InputGroup.Input placeholder="Disabled input" />
</InputGroup>
```

### With TextField Integration

Combine with TextField, Label, and Description for full form field support.

```tsx
<TextField isRequired>
  <Label>Email</Label>
  <InputGroup>
    <InputGroup.Prefix isDecorative>
      <MailIcon size={16} />
    </InputGroup.Prefix>
    <InputGroup.Input
      placeholder="you@example.com"
      keyboardType="email-address"
    />
  </InputGroup>
  <Description>We'll never share your email</Description>
</TextField>
```

## Example

```tsx
import { InputGroup } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

export default function InputGroupExample() {
  const [value, setValue] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <View className="px-5">
      <InputGroup>
        <InputGroup.Prefix isDecorative>
          <Ionicons name="lock-closed-outline" size={16} color="#888" />
        </InputGroup.Prefix>
        <InputGroup.Input
          value={value}
          onChangeText={setValue}
          placeholder="Enter your password"
          secureTextEntry={!isPasswordVisible}
        />
        <InputGroup.Suffix>
          <Pressable
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            hitSlop={20}
          >
            <Ionicons
              name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              color="#888"
            />
          </Pressable>
        </InputGroup.Suffix>
      </InputGroup>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/input-group.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `InputGroup.Prefix` and `InputGroup.Suffix`:

| Attribute       | `true` when           |
| --------------- | --------------------- |
| `data-disabled` | The group is disabled |

```tsx
<InputGroup.Prefix className="data-[disabled=true]:opacity-30">
  ...
</InputGroup.Prefix>
```

`InputGroup.Input` is an `Input` and carries its attributes (`data-focused`, `data-invalid`, `data-disabled`, `data-readonly`): see [Input](../input/input.md#data-attributes).

## API Reference

### InputGroup

| prop           | type                        | default | description                                                  |
| -------------- | --------------------------- | ------- | ------------------------------------------------------------ |
| `children`     | `React.ReactNode`           | -       | Children elements to be rendered inside the input group      |
| `className`    | `string`                    | -       | Additional CSS classes                                       |
| `isDisabled`   | `boolean`                   | `false` | Whether the entire input group and its children are disabled |
| `animation`    | `MotionDisableAllAnimation` | -       | Animation configuration for input group                      |
| `...ViewProps` | `ViewProps`                 | -       | All standard React Native View props are supported           |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the input group and every part inside it
- `undefined`: default motion

### InputGroup.Prefix

| prop           | type              | default | description                                                                            |
| -------------- | ----------------- | ------- | -------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Content to render inside the prefix                                                    |
| `className`    | `string`          | -       | Additional CSS classes                                                                 |
| `isDecorative` | `boolean`         | `false` | When true, touches pass through to the Input and content is hidden from screen readers |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported                                     |

### InputGroup.Suffix

| prop           | type              | default | description                                                                            |
| -------------- | ----------------- | ------- | -------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Content to render inside the suffix                                                    |
| `className`    | `string`          | -       | Additional CSS classes                                                                 |
| `isDecorative` | `boolean`         | `false` | When true, touches pass through to the Input and content is hidden from screen readers |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported                                     |

### InputGroup.Input

Pass-through to the [Input](../input/input.md) component. Accepts all Input props directly.
