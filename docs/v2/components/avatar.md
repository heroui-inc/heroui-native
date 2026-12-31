# Avatar: image fade from className, timing from `animation`

> Work in progress

API reference: [Avatar](../../../packages/react-native/src/components/avatar/avatar.md). Shared rules: [Animations](../animations.md).

## What changed

- `Avatar.Image` carries `data-loaded`; its hidden and loaded looks are classes. `animation` times the fade (`opacity`, default 200 ms `ease-in`).
- `Avatar.Fallback` `animation` takes a timing or a preset for `entering` (default fade, 200 ms after `delayMs`). `delayMs` is unchanged.
- An image of your own, given through `render` (expo-image…), carries `data-loaded` and fades like the default one. With v1's `asChild` it did neither (see [The `render` prop](../render-prop.md)).
- The Avatar root takes `'disable-all'`.
- `Avatar.Fallback`'s default icon color is a class: `iconProps.colorClassName` (default: the color's soft foreground, `accent-accent-soft-foreground`…). `iconProps.color` still wins. The colors are the same. `iconProps` is typed `AvatarFallbackIconProps`.
- `data-loaded` on `Avatar.Image` is set after the app's props, so a `data-loaded` prop can't override it.

## Migration

| v1                                     | v2                                                    |
| -------------------------------------- | ----------------------------------------------------- |
| Image `animation.opacity.value`        | classes on `data-[loaded=…]`                          |
| Image `animation.opacity.timingConfig` | Image `animation={{ duration, easing }}`              |
| Fallback `animation.entering.value`    | Fallback `animation={{ entering: preset or Motion }}` |
| `isAnimatedStyleActive`                | Remove                                                |
