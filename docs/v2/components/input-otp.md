# InputOTP: one shape for slot values, a caret without layout work

> Work in progress

API reference: [InputOTP](../../../src/components/input-otp/input-otp.md). Shared rules: [Animations](../animations.md).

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
