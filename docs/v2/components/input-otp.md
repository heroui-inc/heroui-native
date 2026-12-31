# InputOTP: one shape for slot values, a caret without layout work

> Work in progress

API reference: [InputOTP](../../../packages/react-native/src/components/input-otp/input-otp.md). Shared rules: [Animations](../animations.md).

## What changed

- `InputOTP.SlotValue` `animation`: `entering` / `exiting` for the character, as a timing per direction or a preset (default flip, 250 ms). The wrapper's fade is internal and follows on/off.
- `InputOTP.SlotCaret` blinks with CSS keyframes on opacity and `scaleY` (was `height`, which re-laid out every frame). `animation` is the timing of one half of the blink (default 500 ms) or `false`.
- The root takes `'disable-all'`.
- The root carries `data-focused`, `data-disabled`, `data-invalid` and `data-complete`. `InputOTP.Slot` carries `data-active`, `data-filled`, `data-invalid` and `data-disabled`, and its background, placeholder, value and caret carry them too. The slot's active, invalid and disabled looks are `[data-*]` rules; the `input-otp__slot--is-active`, `--is-invalid` and `--is-disabled` classes are gone. The slot's look per state changes at once (no `animation` on the slot yet).
- Removed: `isAnimatedStyleActive`, `wrapper.entering` / `wrapper.exiting`, `text.*`, the caret's `opacity.value` / `height.value` and their two durations.

## Migration

| v1                                              | v2                                            |
| ----------------------------------------------- | --------------------------------------------- |
| SlotValue `text.entering` / `text.exiting`      | SlotValue `animation={{ entering, exiting }}` |
| SlotValue `wrapper.*`                           | Removed                                       |
| SlotCaret `opacity.duration`, `height.duration` | SlotCaret `animation={{ duration }}`          |
| SlotCaret `opacity.value`, `height.value`       | Removed (fixed design)                        |

## Migrating to the signal store

- Replace function children on `InputOTP.Group` and the `InputOTPGroupRenderProps` type with JSX. Map your slot indices directly. Style the active slot with `data-[active=true]` or read `useInputOTPSlot()` from a custom child. The `render` prop still supports composition.
- Keep `value` and `onChange` for controlled input or initialize once with `defaultValue`. An empty string is a controlled value. Removing `value` clears the field.
- `onChange` requests an edit and `onComplete` handles a full entry. For accepted values use `ref.current.getValue()`, `ref.current.subscribe({ callback, signal })` or `useInputOTPSubscription(ref, { callback, signal })`. Listeners receive the next and previous strings without an initial call. Never send the strings to analytics.
- Reserve `useInputOTP()` for views that need the whole snapshot. Each slot subscribes independently, so a keystroke updates the character and moving caret without restarting motion in unaffected slots.
