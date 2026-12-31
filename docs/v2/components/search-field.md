# SearchField

[SearchField API and examples](../../../packages/react-native/src/components/search-field/search-field.md)

## Migrating to the signal store

Controlled fields keep `value`, `onChange` and `useSearchField()`. Typing and pressing Clear request changes. Only the text accepted by the parent reaches subscribers. Use `value=""` for an empty controlled field. Removing `value` clears the text and switches to uncontrolled editing.

For an uncontrolled field, set `defaultValue` on the root once or omit it to start empty. Existing defaults on `SearchField.Input` still work when the root has no initial value. The native input handles typing. The clear button follows the accepted query and keeps its space reserved while hidden.

- Use `useSearchField()` inside the field to render the current query or form state.
- Use `useSearchFieldSubscription(ref, { callback, signal })` to observe accepted changes without rerendering the listener. The callback receives `(next, previous)` and skips initial and unchanged values.
- Type the root ref as `SearchFieldRef` to read `getValue()` or call `subscribe({ callback, signal })`. Call the returned function or abort the optional signal to unsubscribe.

Existing native view and text input refs continue to work. Use the input ref for `focus()`, `blur()` and native `clear()`. An uncontrolled native clear updates subscribers without synthesizing a text change event.
