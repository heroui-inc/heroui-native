# TextField

[TextField API and examples](../../../src/components/text-field/text-field.md)

## Binding a compound field

[Bind the field once on `TextField`](../../../src/components/text-field/text-field.md#bind-a-field) to share it with `Input`, `Label` and `FieldError`. Keep editing and focus callbacks on `Input`. A direct `Input` binding only changes that input. Sibling components still follow `TextField`.

## Shared field state

Existing JSX, refs and the public `useTextField()` hook continue to work. The nearest field provider supplies the defaults. Setting a flag on a child, including `false`, overrides that default until the prop is removed.

Each flag has its own React context, so the built-in parts read only the defaults they inherit. A child receives updated props and field state in the same render. With stable children, changing `isRequired` updates the label's asterisk without asking the input or its decorators to render. Changing `isInvalid` updates the input and label and can swap the description for an error.

```tsx
<TextField isRequired={required} isInvalid={invalid}>
  <Label>Email</Label>
  <Input placeholder="Email address" />
  <Description hideOnInvalid>Use your work email.</Description>
  <FieldError>Enter a valid email address.</FieldError>
</TextField>
```

The public `useTextField()` hook still reads all three flags. Changes to a component's own props, state or other contexts can also cause renders.
