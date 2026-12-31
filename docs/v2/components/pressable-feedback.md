# PressableFeedback: press looks from className, timing from `animation`

> Work in progress

API reference: [PressableFeedback](../../../packages/react-native/src/components/pressable-feedback/pressable-feedback.md). Shared rules: [Animations](../animations.md).

## What changed

- The press state is React state. The root and its parts carry `data-pressed` and `data-disabled`, so every pressed look is a class and animates (`data-[pressed=true]:bg-surface-secondary`). v1 kept the press in a shared value.
- The root shrinks by the same few points at every width (0.985 on a 300 px card, more on a small button). A `data-[pressed=true]:scale-*` class replaces it with a fixed scale.
- `PressableFeedback.Highlight`: its color is a `bg-*` class and its pressed strength is `data-[pressed=true]:opacity-*`. `animation` times the fade (`opacity`, default 200 ms).
- `PressableFeedback.Ripple`: its color is `classNames.ripple` (`bg-*`; the alpha is the strength), read and drawn as the gradient. `animation` is `false` or one timing for the wave (default 1000 ms, scaled by the element's size).
- `PressableFeedback.Scale` times its `transform`; the root's `animation` times the root and takes `'disable-all'`.
- `style` on the root accepts a function of the pressed state. With `render`, the data attributes and the resolved style reach the rendered element.
- Removed: `isAnimatedStyleActive`, `PressableFeedbackRootAnimationContextValue`, the shared values `isPressed`, `containerWidth`, `containerHeight` (the context now holds `isPressed`, `isDisabled`, `width`, `height` as plain values).
- `asChild` is replaced by `render` (see [The `render` prop](../render-prop.md)): the rendered element gets the handlers, the resolved style and the data attributes, and the feedback layers stay inside it.

## Migration

| v1                                                                               | v2                                                          |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `animation.scale.value`                                                          | `data-[pressed=true]:scale-*`                               |
| `animation.scale.timingConfig`                                                   | `animation={{ duration, easing }}` or `{ transform: … }`    |
| `animation.scale.ignoreScaleCoefficient`                                         | a `data-[pressed=true]:scale-*` class (a fixed scale)       |
| Highlight `opacity.value`, `backgroundColor.value`                               | `bg-*` and `data-[pressed=true]:opacity-*` on the Highlight |
| Highlight `opacity.timingConfig`                                                 | Highlight `animation={{ duration }}`                        |
| Ripple `backgroundColor.value`                                                   | Ripple `classNames={{ ripple: 'bg-*' }}`                    |
| Ripple `opacity` / `scale` triples                                               | Removed (the wave's shape is fixed)                         |
| Ripple `progress.baseDuration` / `minBaseDuration` / `ignoreDurationCoefficient` | Ripple `animation={{ duration }}`                           |
| `isAnimatedStyleActive={false}`                                                  | Remove                                                      |
