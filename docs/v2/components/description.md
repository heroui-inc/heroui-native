# Description: presence per direction

> Work in progress

API reference: [Description](../../../packages/react-native/src/components/description/description.md). Shared rules: [Animations](../animations.md).

## What changed

- `animation`: `entering` / `exiting` take a timing per direction or a preset; a top-level timing applies to both; `'disable-all'` turns motion off.
- The description fades only with `hideOnInvalid` (150 ms in, 150 ms out). Without it there is no default to retime, so only presets play.
- The description carries `data-invalid` and `data-disabled`. The danger color and the disabled opacity are `[data-invalid]` / `[data-disabled]` rules; the `description__root--is-invalid` and `description__root--is-disabled` classes are gone.

## Migration

| v1                                            | v2                                  |
| --------------------------------------------- | ----------------------------------- |
| `animation.entering.value` / `.exiting.value` | `animation={{ entering, exiting }}` |
