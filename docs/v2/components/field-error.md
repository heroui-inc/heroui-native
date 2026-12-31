# FieldError: presence per direction

> Work in progress

API reference: [FieldError](../../../packages/react-native/src/components/field-error/field-error.md). Shared rules: [Animations](../animations.md).

## What changed

- `animation`: `entering` / `exiting` take a timing per direction or a preset. The defaults keep v1's different timings (150 ms in, 100 ms out); a top-level timing applies to both; `'disable-all'` turns motion off.

## Migration

| v1                                            | v2                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| `animation.entering.value` / `.exiting.value` | `animation={{ entering, exiting }}`, e.g. `{ exiting: { duration: 80 } }` |
