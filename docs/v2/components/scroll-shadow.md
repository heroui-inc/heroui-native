# ScrollShadow: hide fade timed by `animation`, color from className

> Work in progress

API reference: [ScrollShadow](../../../packages/react-native/src/components/scroll-shadow/scroll-shadow.md). Shared rules: [Animations](../animations.md).

## What changed

- `animation` times a shadow's fade when it hides (default 200 ms): `false`, a `Motion`, or `'disable-all'`.
- `'disable-all'` now reaches the scrollable content (v1's docs said it did; the code didn't).
- The shadow color is `classNames.shadow` (a `bg-*` class read and drawn as the gradient; default `bg-background`); `color` still wins.
- Removed: `opacity.value` (the shadow's look comes from its color and size).

## Migration

| v1                               | v2                                                      |
| -------------------------------- | ------------------------------------------------------- |
| `animation.opacity.value`        | Removed                                                 |
| `animation.opacity.timingConfig` | `animation={{ duration, easing }}`                      |
| `color` (theme background in JS) | `classNames={{ shadow: 'bg-*' }}` (`color` still works) |
