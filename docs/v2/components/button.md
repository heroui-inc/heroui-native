# Button, LinkButton, CloseButton: overlay colors from className

> Work in progress

API reference: [Button](../../../packages/react-native/src/components/button/button.md), [LinkButton](../../../packages/react-native/src/components/link-button/link-button.md), [CloseButton](../../../packages/react-native/src/components/close-button/close-button.md). Shared rules: [Animations](../animations.md) and [PressableFeedback](./pressable-feedback.md).

## What changed

- `feedbackVariant` stays: `'scale-highlight'` (default), `'scale-ripple'`, `'scale'`, `'none'`. It still decides the shape of `animation` and `classNames`.
- The overlay's values left `animation`. The highlight color is `classNames.highlight`, the ripple color `classNames.ripple` (`bg-*`, the alpha is the strength). Default colors per variant are CSS.
- `animation` on the root times the press (`transform`) and takes `'disable-all'`. `animation.highlight` / `animation.ripple` keep only timing; `false` makes the highlight instant / turns the ripple off.
- `feedbackVariant="none"` now accepts a timing too, for your own `data-[pressed=true]:` classes (v1 took only `'disable-all'`).
- The root carries `data-pressed` and `data-disabled`. A disabled button fades to its disabled look instead of snapping.
- `LinkButton` is a plain ghost Button, so `animation={false}` and `'disable-all'` pass straight through (v1 turned them into `{ highlight: false }`, so the press scale kept animating).
- `CloseButton` `iconProps.colorClassName`: the icon color is an `accent-*` class (default `accent-muted`); `iconProps.color` still wins.
- `Button.Label` carries the button's `data-pressed` and `data-disabled` and is animated (`animation` prop), so `data-[pressed=true]:text-*` works. `Button` takes `render` (see [The `render` prop](../render-prop.md)): the button's layers go to the rendered element as children, so they stay. `asChild`, which rendered nothing on `Button`, is gone.

## Migration

| v1                                                            | v2                                                             |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| `animation.scale.value` / `.timingConfig`                     | `data-[pressed=true]:scale-*` / `animation={{ transform: … }}` |
| `animation.highlight.backgroundColor.value`, `.opacity.value` | `classNames={{ highlight: 'bg-black/10' }}`                    |
| `animation.highlight.*.timingConfig`                          | `animation={{ highlight: { duration } }}`                      |
| `animation.ripple.backgroundColor.value`                      | `classNames={{ ripple: 'bg-white/30' }}`                       |
| `animation.ripple.progress.*`                                 | `animation={{ ripple: { duration } }}`                         |

```tsx
// v1
<Button animation={{ highlight: { backgroundColor: { value: '#000' }, opacity: { value: [0, 0.1] } } }} />

// v2
<Button classNames={{ highlight: 'bg-black/10' }} animation={{ highlight: { duration: 150 } }} />
```
