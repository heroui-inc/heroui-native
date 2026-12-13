# Menu: item and content looks from className, timing from `animation`

> Work in progress

API reference: [Menu](../../../src/components/menu/menu.md). Shared rules: [Animations](../animations.md), [SubMenu](./sub-menu.md).

## What changed

- `Menu.Item` carries `data-pressed` and `data-disabled`. The pressed color (per variant) and scale are CSS rules, overridable with `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*`. `animation` times `backgroundColor` and `transform` (150 ms).
- `Menu.Item`'s `isPressed` render prop is a boolean, no longer a `SharedValue<boolean>` (breaking).
- `Menu.Content` (popover presentation) carries `data-ready` and appears with a CSS transition once placed, like [Select.Content](./select.md). It also carries `data-submenu-open` and sinks behind an open sub-menu (default `transform` spring `{ 420, 0 }`). The sub-menu's shadow swap and the dimmed items' `opacity: 0.4` now fade.
- `Menu.Overlay`: strength from its color class; timing as in [Select.Overlay](./select.md).
- The root takes `'disable-all'`.
- Removed: `isAnimatedStyleActive` (item, overlay), v1's `state` key.

## Migration

| v1                                                      | v2                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| Item `animation.backgroundColor.value` / `.scale.value` | `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*` |
| Item `*.timingConfig`                                   | Item `animation={{ duration }}` or per-property keys       |
| Item render prop `isPressed.value`                      | `isPressed`                                                |
| Item `isAnimatedStyleActive={false}`                    | Remove. A class or `animation={false}` replaces the look   |
