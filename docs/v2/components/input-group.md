# InputGroup

[InputGroup API and examples](../../../packages/react-native/src/components/input-group/input-group.md)

## Migrating to the signal store

Existing JSX and native refs continue to work. Keep `value`, `defaultValue` and `onChangeText` on `InputGroup.Input`. Use an `InputRef` on that part for `getValue()`, `subscribe()` or `useInputSubscription(ref, options)`. The root, prefix and suffix still expose native View refs.

The group keeps both measured widths in one padding signal. Only the input subscribes to that signal. A width change updates the input padding without rerendering either decorator. Removing a decorator clears the corresponding padding. A custom `onLayout` still receives the layout event.

Use `paddingStart` and `paddingEnd` for explicit overrides that follow layout direction. Set `isDecorative` only on content that should be hidden from screen readers and pass touches through to the input.

## Controlled forms with multiple inputs

When only the input needs the current text, keep its state in a small component inside the group. Typing then updates the field without rerendering the group root. A parent that only needs the submitted value can read it through an `InputRef`.

```tsx
import { InputGroup, type InputRef } from 'heroui-native';
import { useRef, useState, type Ref } from 'react';
import { Button, Text } from 'react-native';

function AmountInput({ ref }: { ref: Ref<InputRef> }) {
  const [amount, setAmount] = useState('');

  return (
    <InputGroup.Input
      ref={ref}
      value={amount}
      onChangeText={setAmount}
      keyboardType="decimal-pad"
    />
  );
}

function PriceField({ onSave }: { onSave: (amount: string) => void }) {
  const ref = useRef<InputRef>(null);

  return (
    <>
      <InputGroup>
        <InputGroup.Prefix isDecorative>
          <Text>$</Text>
        </InputGroup.Prefix>
        <AmountInput ref={ref} />
      </InputGroup>
      <Button
        title="Save"
        onPress={() => onSave(ref.current?.getValue() ?? '')}
      />
    </>
  );
}
```

Keep state in the form when other fields depend on each edit. For analytics, `useInputSubscription` observes accepted text without rerendering the listener.
