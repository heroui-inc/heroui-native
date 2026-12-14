# Tabs: indicator and separator looks from className, one timing

> Work in progress

API reference: [Tabs](../../../src/components/tabs/tabs.md). Shared rules: [Animations](../animations.md).

## What changed

- `Tabs.Indicator`: its size and offset still come from the measurement of the selected tab; every other look is a class. `animation` is one `Motion` (default spring `{ 180, -0.42 }`) with keys `width`, `height` (layout, `Motion | boolean`) and `transform`.
- `Tabs.Separator` carries `data-visible`; its hidden look is a class. `animation` times `opacity` (default 200 ms).
- The Tabs root takes `'disable-all'`.
- A tab selected before it was measured, or a list whose width drops to 0, places the indicator without animating.
- Removed: `isAnimatedStyleActive` on the indicator and the separator.
- `Tabs.Trigger` and `Tabs.Label` carry `data-selected`, `data-pressed`, `data-disabled` and are animated (`animation` prop): the label's selected color now fades instead of switching at once. The `tabs__label--is-selected` classes and the trigger's `disabled:` class are gone; both looks are `data-*` rules. `Tabs.Indicator` carries `data-ready` (the selected tab is measured), `Tabs.Content` carries `data-selected`. Trigger render props hold `isPressed`.

## Migration

| v1                                                                   | v2                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Indicator `width` / `height` / `translateX`: `{ type, config }` each | `animation={{ duration, bounce }}` with `width` / `height` / `transform` keys |
| Separator `opacity.value` / `.timingConfig`                          | classes on `data-[visible=…]` / `animation={{ duration }}`                    |
| `isAnimatedStyleActive={false}`                                      | Remove                                                                        |

```tsx
// v1
<Tabs.Indicator animation={{ width: { type: 'spring', config: { damping: 30 } }, translateX: { type: 'timing', config: { duration: 200 } } }} />

// v2
<Tabs.Indicator animation={{ duration: 220, bounce: 0.1, width: { duration: 200, easing: 'ease-out' } }} />
```
