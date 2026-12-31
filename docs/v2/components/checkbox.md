# Checkbox: looks from className, motion from `animation`

> Work in progress

API reference: [Checkbox](../../../packages/react-native/src/components/checkbox/checkbox.md). Shared rules: [Animations](../animations.md).

## What changed

- The root and `Checkbox.Indicator` carry `data-selected`, `data-pressed`, `data-disabled` and `data-invalid`. The fill's look per state (opacity, corners, slide, scale) and the press squeeze are classes.
- `animation` on the root times the press (`transform`) and takes `'disable-all'`. On the indicator it times the fill (`opacity`, `borderRadius`, `transform`) and the check icon's stroke through the `check` key (`Motion` or `false`).
- `iconProps.colorClassName`: the default check icon takes its color from an `accent-*` class (default `accent-accent-foreground`). The icon carries the indicator's `data-*`, so `data-[invalid=true]:accent-danger-foreground` works. `iconProps.color` still wins.
- Removed: `isAnimatedStyleActive`, `CheckboxAnimationContextValue`, `iconProps.enterDuration` / `exitDuration`. Render props hold `isPressed` as a boolean.
- Every part's attributes come from the root and are always `true` or `false`. The danger look while invalid and unselected is a `[data-invalid='true'][data-selected='false']` rule; the `checkbox__root--is-selected-false--is-invalid` class is gone.

## Migration

| v1                                                                | v2                                                              |
| ----------------------------------------------------------------- | --------------------------------------------------------------- |
| `animation.scale.value` / `.timingConfig`                         | `data-[pressed=true]:scale-*` / `animation={{ transform: … }}`  |
| Indicator `opacity`, `borderRadius`, `translateX`, `scale` values | classes on `data-[selected=true]:` / `data-[selected=false]:`   |
| Indicator timings                                                 | `animation={{ duration: 100, borderRadius: { duration: 50 } }}` |
| `iconProps.enterDuration` / `exitDuration`                        | Indicator `animation={{ check: { duration } }}`                 |
| `iconProps.color` (theme color in JS)                             | `iconProps.colorClassName="accent-*"` (`color` still works)     |
| `isAnimatedStyleActive={false}`                                   | Remove                                                          |

`translateX` and `scale` share the `transform` key.
