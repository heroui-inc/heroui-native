# CheckboxGroup: one selection for a set of checkboxes

New in v2. API reference: [CheckboxGroup](../../../packages/react-native/src/components/checkbox-group/checkbox-group.md).

Before, every list of checkboxes needed its own state: an array in the parent, an `includes` for each `isSelected` and a handler that added or removed the value. `CheckboxGroup` does that, the way `RadioGroup` does for radios.

```tsx
<CheckboxGroup value={channels} onValueChange={setChannels}>
  <CheckboxGroup.Item value="email">Email</CheckboxGroup.Item>
  <CheckboxGroup.Item value="push">Push</CheckboxGroup.Item>
</CheckboxGroup>
```

- The selection is a `string[]`, controlled (`value`) or uncontrolled (`defaultValue`).
- The whole row toggles its option, and is announced once, as a checkbox named by its text.
- A toggle re-renders only the option that changed.
- The root ref has `getValue()` and `subscribe()`, like `RadioGroup` and `TagGroup`.

A `Checkbox` inside a `CheckboxGroup.Item` takes its state and variant from the item. Everywhere else it works as before, so nothing needs migrating. To move an existing list over, replace each `ControlField` with a `CheckboxGroup.Item` and its `ControlField.Indicator` with a `Checkbox`.
