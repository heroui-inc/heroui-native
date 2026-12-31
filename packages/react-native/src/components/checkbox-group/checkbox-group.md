# CheckboxGroup

A set of checkboxes that share one selection: any number of options can be selected.

## Import

```tsx
import { CheckboxGroup } from 'heroui-native';
```

## Anatomy

```tsx
<CheckboxGroup>
  <CheckboxGroup.Item value="email">
    <Label>...</Label>
    <Description>...</Description>
    <Checkbox>
      <Checkbox.Indicator />
    </Checkbox>
  </CheckboxGroup.Item>
  <FieldError>...</FieldError>
</CheckboxGroup>
```

- **CheckboxGroup**: Holds the selection as an array of option values.
- **CheckboxGroup.Item**: One option. Pressing anywhere on it toggles it. Text children render a `Label` and a `Checkbox`; a render function gets the state (`isSelected`, `isDisabled`, `isInvalid`, `isPressed`).
- **Checkbox**: Inside an item, the [Checkbox](../checkbox/checkbox.md) takes `isSelected`, `isDisabled`, `isInvalid` and `variant` from it. Props you set on the checkbox win.
- **Label**, **Description**, **FieldError**: Use the [Label](../label/label.md), [Description](../description/description.md) and [FieldError](../field-error/field-error.md) components directly, in an item or in the group.

For a single on/off option, use [ControlField](../control-field/control-field.md) or [Checkbox](../checkbox/checkbox.md).

## Usage

### Basic Usage

Pass `defaultValue` to set the initial selection. The group manages later changes.

```tsx
<CheckboxGroup defaultValue={['email']}>
  <CheckboxGroup.Item value="email">Email</CheckboxGroup.Item>
  <CheckboxGroup.Item value="push">Push</CheckboxGroup.Item>
</CheckboxGroup>
```

### Controlled selection

Pass `value` when the parent owns the selection. `onValueChange` receives the whole next selection, in the order the options were selected.

```tsx
const [channels, setChannels] = useState(['email']);

<CheckboxGroup value={channels} onValueChange={setChannels}>
  <CheckboxGroup.Item value="email">Email</CheckboxGroup.Item>
  <CheckboxGroup.Item value="push">Push</CheckboxGroup.Item>
</CheckboxGroup>;
```

### Selection limit

An option changes only when the parent accepts the new `value`, so a limit is a condition in the handler.

```tsx
<CheckboxGroup
  value={topics}
  onValueChange={(next) => {
    if (next.length <= 3) setTopics(next);
  }}
>
  {options}
</CheckboxGroup>
```

### With Descriptions

Compose the row yourself. The checkbox can go before or after the text.

```tsx
<CheckboxGroup.Item value="push">
  <Checkbox />
  <View className="flex-1">
    <Label>Push notifications</Label>
    <Description>Get instant push alerts</Description>
  </View>
</CheckboxGroup.Item>
```

### Custom look

Each state is a data attribute on the item, so a selected look is a class.

```tsx
<CheckboxGroup.Item
  value="gift"
  className="p-4 rounded-2xl bg-surface/0 data-[selected=true]:bg-surface"
>
  <Checkbox />
  <Label className="flex-1">Gift wrapping</Label>
</CheckboxGroup.Item>
```

### Required and invalid

`isRequired` marks the group's own `Label`, not the labels of its options. `isInvalid` reaches the options and `FieldError`.

```tsx
<CheckboxGroup
  value={categories}
  onValueChange={setCategories}
  isRequired
  isInvalid={categories.length === 0}
>
  <Label>Categories</Label>
  <CheckboxGroup.Item value="news">News</CheckboxGroup.Item>
  <CheckboxGroup.Item value="travel">Travel</CheckboxGroup.Item>
  <FieldError>Please select at least one category</FieldError>
</CheckboxGroup>
```

## Example

```tsx
import {
  Checkbox,
  CheckboxGroup,
  Description,
  Label,
  Separator,
  Surface,
} from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

export default function CheckboxGroupExample() {
  const [channels, setChannels] = useState(['email']);

  return (
    <Surface className="w-full">
      <CheckboxGroup
        value={channels}
        onValueChange={setChannels}
        variant="secondary"
      >
        <CheckboxGroup.Item value="email">
          <View className="flex-1">
            <Label>Email notifications</Label>
            <Description>Get updates via email</Description>
          </View>
          <Checkbox />
        </CheckboxGroup.Item>
        <Separator className="my-1" />
        <CheckboxGroup.Item value="push">
          <View className="flex-1">
            <Label>Push notifications</Label>
            <Description>Get instant push alerts</Description>
          </View>
          <Checkbox />
        </CheckboxGroup.Item>
      </CheckboxGroup>
    </Surface>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/checkbox-group.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `CheckboxGroup.Item`:

| Attribute       | `true` when                        |
| --------------- | ---------------------------------- |
| `data-selected` | The option is selected             |
| `data-pressed`  | The item is pressed                |
| `data-disabled` | The item or the group is disabled  |
| `data-invalid`  | The item (or the group) is invalid |

`CheckboxGroup.Item` is animated: a state class on it transitions, timed by its `animation` prop. Pressing the item presses the checkbox inside it too. The `Checkbox` parts carry the same attributes (see [Checkbox](../checkbox/checkbox.md#data-attributes)).

## API Reference

### CheckboxGroup

| prop            | type                              | default     | description                                                                                   |
| --------------- | --------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`                 | `undefined` | Group content                                                                                 |
| `value`         | `string[]`                        | `undefined` | Controlled selection. Removing it clears the selection and returns control to the group       |
| `defaultValue`  | `string[]`                        | `undefined` | Initial uncontrolled selection, read once                                                     |
| `onValueChange` | `(value: string[]) => void`       | `undefined` | Called with the whole next selection when an option is toggled                                |
| `isDisabled`    | `boolean`                         | `false`     | Whether every option is disabled                                                              |
| `isInvalid`     | `boolean`                         | `false`     | Whether the group is invalid                                                                  |
| `isRequired`    | `boolean`                         | `false`     | Whether the group is required: marks its own `Label`                                          |
| `variant`       | `'primary' \| 'secondary'`        | `undefined` | Variant of the checkboxes; an item's own `variant` wins                                       |
| `animation`     | `"disable-all" \| undefined`      | `undefined` | `"disable-all"` disables all animations, children included                                    |
| `className`     | `string`                          | `undefined` | Classes for the group                                                                         |
| `render`        | element or function               | `undefined` | Replaces the group's element (see [The `render` prop](../../../../../docs/v2/render-prop.md)) |
| `ref`           | `React.Ref<CheckboxGroupRootRef>` | `undefined` | Native view with `getValue()` and `subscribe()`                                               |
| `...ViewProps`  | `ViewProps`                       | -           | All standard React Native View props are supported                                            |

### CheckboxGroup.Item

| prop                | type                                                                            | default     | description                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `value`             | `string`                                                                        | -           | The option's value, unique in the group                                                                             |
| `children`          | `React.ReactNode \| ((props: CheckboxGroupItemRenderProps) => React.ReactNode)` | `undefined` | Option content, or a render function                                                                                |
| `isDisabled`        | `boolean`                                                                       | `false`     | Whether this option is disabled. A disabled group disables it in any case                                           |
| `isInvalid`         | `boolean`                                                                       | `undefined` | Whether this option is invalid. Overrides the group's `isInvalid`                                                   |
| `variant`           | `'primary' \| 'secondary'`                                                      | `'primary'` | Variant of the checkbox inside. Overrides the group's `variant`                                                     |
| `className`         | `string`                                                                        | `undefined` | Classes for the item; states are data attributes (`data-selected`, `data-pressed`, `data-disabled`, `data-invalid`) |
| `style`             | `MotionPressableStyle`                                                          | `undefined` | Raw override; accepts a function of the pressed state                                                               |
| `animation`         | `CheckboxGroupItemAnimation`                                                    | `undefined` | How the item moves between states                                                                                   |
| `render`            | element or function                                                             | `undefined` | Replaces the item's element                                                                                         |
| `...PressableProps` | `PressableProps`                                                                | -           | All standard React Native Pressable props are supported (except `disabled`)                                         |

#### CheckboxGroupItemRenderProps

| prop         | type      | description                    |
| ------------ | --------- | ------------------------------ |
| `isSelected` | `boolean` | Whether the option is selected |
| `isDisabled` | `boolean` | Whether the option is disabled |
| `isInvalid`  | `boolean` | Whether the option is invalid  |
| `isPressed`  | `boolean` | Whether the option is pressed  |

## Hooks

### useCheckboxGroupSubscription

Listen to accepted selection changes without rerendering the listener. The callback skips the initial value and requests the parent did not accept.

```tsx
import { useRef } from 'react';
import {
  CheckboxGroup,
  useCheckboxGroupSubscription,
  type CheckboxGroupRootRef,
} from 'heroui-native';

function Channels() {
  const ref = useRef<CheckboxGroupRootRef>(null);

  useCheckboxGroupSubscription(ref, {
    callback: (next, previous) => {
      console.log('Channels changed', { next, previous });
    },
  });

  return (
    <CheckboxGroup ref={ref} defaultValue={['email']}>
      <CheckboxGroup.Item value="email">Email</CheckboxGroup.Item>
      <CheckboxGroup.Item value="push">Push</CheckboxGroup.Item>
    </CheckboxGroup>
  );
}
```

The hook unsubscribes on unmount. Pass an optional `signal` to stop earlier. For an imperative read, call `ref.current?.getValue()`. The ref also exposes `subscribe({ callback, signal })`, which returns an unsubscribe function.

### useCheckboxGroup

Use this hook inside the group to follow the entire selection and the group settings. It re-renders on every selection change; use `useCheckboxGroupItem()` inside a row for just that option.

| Property        | Type                                    | Description                                                |
| --------------- | --------------------------------------- | ---------------------------------------------------------- |
| `value`         | `string[]`                              | Selected values                                            |
| `onValueChange` | `(value: string[]) => void`             | Requests a new selection. Does nothing in a disabled group |
| `isDisabled`    | `boolean`                               | Whether the group is disabled                              |
| `isInvalid`     | `boolean`                               | Whether the group is invalid                               |
| `isRequired`    | `boolean`                               | Whether the group is required                              |
| `variant`       | `'primary' \| 'secondary' \| undefined` | Variant set on the group                                   |

### useCheckboxGroupItem

Returns `undefined` outside a `CheckboxGroup.Item`.

| Property           | Type                                           | Description                                     |
| ------------------ | ---------------------------------------------- | ----------------------------------------------- |
| `isSelected`       | `boolean`                                      | Whether the option is selected                  |
| `isDisabled`       | `boolean \| undefined`                         | Whether the option is disabled                  |
| `isInvalid`        | `boolean \| undefined`                         | Whether the option is invalid                   |
| `variant`          | `'primary' \| 'secondary' \| undefined`        | Variant of the option                           |
| `isPressed`        | `boolean`                                      | Whether the item is pressed                     |
| `onSelectedChange` | `((isSelected: boolean) => void) \| undefined` | Selects (`true`) or clears (`false`) the option |
