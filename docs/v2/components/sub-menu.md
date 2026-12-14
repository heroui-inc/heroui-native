# SubMenu: expansion from className and measurement, timing from `animation`

> Work in progress

API reference: [SubMenu, in the Menu docs](../../../src/components/menu/menu.md#submenu). Shared rules: [Animations](../animations.md).

## What changed

- The root carries `data-open`. Its expanded margins and padding are `data-[open=true]:` classes on the content; its height comes from the measured trigger and content. `animation` times the expansion (height, margins, padding; default spring `{ 355, 0.06 }`) and takes `'disable-all'`.
- `SubMenu.TriggerIndicator` carries `data-open`; only the default chevron turns (`data-[open=true]:rotate-90`). Custom children turn only with a class of their own. `animation` times `transform` (default spring `{ 395, -0.1 }`).
- `SubMenu.Content` fades its rows with `opacity` (150 ms), timed by its `animation`.
- The root's `style` is applied (v1 accepted it and ignored it).
- Measured heights live in React state, rounded to the pixel grid. `useSubMenuAnimation` and its shared values are gone (it was never exported from the package).
- Removed: `isAnimatedStyleActive`, `animation.rootContent.*`, `animation.background.exiting`.
- Data attributes: the root's open outline and shadow are a `data-open` rule; the `sub-menu__root--is-open` class is gone. `SubMenu.Trigger` carries `data-open`, `data-pressed`, `data-disabled` (its own `isDisabled` or the sub-menu's) and is animated (`animation` prop, base timing): its dim while another sub-menu is open now fades. The `sub-menu__trigger--is-disabled` class is gone; the disabled look is a `data-disabled` rule. `SubMenu.TriggerIndicator` and its chevron carry the trigger's three attributes.
- `SubMenu.TriggerIndicator`: the chevron's color is a class, `iconProps.colorClassName` (default `accent-muted`). `iconProps.color` still wins.
- `SubMenu.Trigger`'s `style` is a Motion style: an object, or a function of the pressed state.

## Migration

| v1                                                                                               | v2                                                                                                                     |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `animation.rootContent.marginHorizontal` / `marginVertical` / `paddingHorizontal` / `paddingTop` | `data-[open=true]:` edge classes on the root: `ml-* mr-* mt-* mb-* pl-* pr-* pt-*` (an edge wins over `mx-*` / `px-*`) |
| `animation.rootContent.springConfig`                                                             | root `animation={{ duration, bounce }}`                                                                                |
| `animation.background.exiting`                                                                   | Removed                                                                                                                |
| TriggerIndicator `rotation.value` / `.springConfig`                                              | `data-[open=true]:rotate-*` / `animation={{ transform: … }}`                                                           |
