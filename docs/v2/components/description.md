# Description: presence per direction

> Work in progress

API reference: [Description](../../../src/components/description/description.md). Shared rules: [Animations](../animations.md).

## What changed

- `animation`: `entering` / `exiting` take a timing per direction or a preset; a top-level timing applies to both; `'disable-all'` turns motion off.
- The description fades only with `hideOnInvalid` (150 ms in, 150 ms out). Without it there is no default to retime, so only presets play.

## Migration

| v1                                            | v2                                  |
| --------------------------------------------- | ----------------------------------- |
| `animation.entering.value` / `.exiting.value` | `animation={{ entering, exiting }}` |
