# Avatar: image fade from className, timing from `animation`

> Work in progress

API reference: [Avatar](../../../src/components/avatar/avatar.md). Shared rules: [Animations](../animations.md).

## What changed

- `Avatar.Image` carries `data-loaded`; its hidden and loaded looks are classes. `animation` times the fade (`opacity`, default 200 ms `ease-in`).
- `Avatar.Fallback` `animation` takes a timing or a preset for `entering` (default fade, 200 ms after `delayMs`). `delayMs` is unchanged.
- The Avatar root takes `'disable-all'`.

## Migration

| v1                                     | v2                                                    |
| -------------------------------------- | ----------------------------------------------------- |
| Image `animation.opacity.value`        | classes on `data-[loaded=…]`                          |
| Image `animation.opacity.timingConfig` | Image `animation={{ duration, easing }}`              |
| Fallback `animation.entering.value`    | Fallback `animation={{ entering: preset or Motion }}` |
| `isAnimatedStyleActive`                | Remove                                                |
