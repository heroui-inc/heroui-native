# RadioGroup on the signal store

RadioGroup now tracks selection by option value. A selection change updates
the previously checked row and the newly checked row. A component that reads
`useRadioGroup()` still follows the entire group. Use `useRadioGroupItem()`
inside a row for its own state. Parent renders and changes to group settings
can still update other rows.

## Migration

- Keep `value` and `onValueChange` when the parent owns the selection.
  A request leaves the checked option in place until the parent updates
  `value`. An empty string is a valid option.
- To let the group manage selection, omit `value` and pass an optional
  `defaultValue`. The group reads the default once. Changing a controlled
  value to `undefined` clears the selection and switches to uncontrolled mode.
- Pressing the checked option keeps it checked. Move work that should run on
  every row press to `RadioGroup.Item`'s `onPress`. `onValueChange` only
  requests a different option.
- A disabled group disables the row and its nested radio, including when
  the item passes `isDisabled={false}`.

## Observe selection

The root ref retains its native view methods. Use `getValue()` to read the
current selection, or `subscribe({ callback, signal })` for accepted changes.
The callback receives the next and previous values and skips the initial
selection. Call the returned function or abort the signal to stop listening.

For analytics in React, [useRadioGroupSubscription](../../../packages/react-native/src/components/radio-group/radio-group.md#useradiogroupsubscription)
manages cleanup without rendering the listener on each change.
