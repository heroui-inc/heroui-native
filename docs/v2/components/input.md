# Input

[Input API and examples](../../../src/components/input/input.md)

## Migrating to the signal store

Existing native input props and ref methods continue to work. Type a ref as `InputRef` to use `getValue()` and `subscribe({ callback, signal })`. In React, `useInputSubscription(ref, { callback, signal })` observes changes without rerendering the listener.

- **Uncontrolled fields** use `defaultValue` once. Typing stays native. Edits and `clear()` update the accepted text without a React state update per character.
- **Controlled fields** receive requests through `onChangeText` and publish only committed `value` changes. Rejected requests and unchanged strings produce no notification. Use `''` for a controlled empty field. Removing `value` clears the field and switches to uncontrolled editing.
- **Bound fields** inherit `bind` from `TextField` or use a [direct input binding](../../../src/components/input/input.md#bind-text). In either case, omit `value` and `defaultValue`. Keep `onChangeText`, `onFocus` and `onBlur` on `Input`.
- **Subscriptions** receive `(next, previous)` with no initial call. Use the returned unsubscribe function or an abort signal. Keep raw field contents out of analytics.

`Input` and `Input.Background` take React 19 refs as props. The focus ring and background still use the existing state attributes. The native `onChange` event remains available alongside `onChangeText`.
