# Switch: looks from className, motion from `animation`

> Work in progress

API reference: [Switch](../../../packages/react-native/src/components/switch/switch.md). Shared rules: [Animations](../animations.md).

## What changed

- The root and the thumb carry `data-selected`, `data-pressed` and `data-disabled`. Each state's look is a class: track color, press squeeze, thumb color and size.
- The thumb sits at its `start-*` distance from the edges. Its travel is computed from the track and thumb sizes of the current state, so `w-16` on the switch, `w-8` on the thumb or a size that changes while pressed (`data-[pressed=true]:w-9`) needs no extra classes. Transform classes on the thumb apply on top of the travel.
- `animation` on the root and on `Switch.Thumb` is timing only (`Motion` plus property keys). The root also takes `'disable-all'`.
- Removed: `isAnimatedStyleActive` (root and thumb), `SwitchAnimationContextValue` and its shared values. `SwitchContextValue` and the render props hold booleans: `isSelected`, `isDisabled`, `isPressed`.
- `style` on the root accepts a function of the pressed state, like `Pressable`.
- `Switch.StartContent` and `Switch.EndContent` carry `data-selected`, `data-pressed`, `data-disabled` and are animated (`animation` prop), so a side icon that appears on one state is a class.

## Migration

| v1                                                        | v2                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| `animation.backgroundColor.value` (off, on)               | `bg-*` and `data-[selected=true]:bg-*` on the root                      |
| `animation.backgroundColor.timingConfig`                  | `animation={{ backgroundColor: { duration, easing } }}` or top-level    |
| `animation.scale.value` / `.timingConfig`                 | `data-[pressed=true]:scale-*` / `animation={{ transform: { … } }}`      |
| Thumb `animation.left.value`                              | `start-*` on the thumb                                                  |
| Thumb `animation.left.springConfig`                       | Thumb `animation={{ transform: { duration, bounce } }}`                 |
| Thumb `animation.backgroundColor.value` / `.timingConfig` | `data-[selected=true]:bg-*` on the thumb / thumb `animation`            |
| `isAnimatedStyleActive={false}`                           | Remove. Classes are never overridden; `animation={false}` for no motion |
| `'disabled'`, `{ state: … }`                              | `false` / `'disable-all'`                                               |

```tsx
// v1
<Switch animation={{ backgroundColor: { value: ['#e5e5e5', '#16a34a'] }, scale: { value: [1, 0.9] } }}>
  <Switch.Thumb animation={{ left: { value: 4, springConfig: { damping: 120, stiffness: 1600, mass: 2 } } }} />
</Switch>

// v2
<Switch className="data-[selected=true]:bg-success data-[pressed=true]:scale-90">
  <Switch.Thumb className="start-1" animation={{ transform: { duration: 222, bounce: -0.06 } }} />
</Switch>
```
