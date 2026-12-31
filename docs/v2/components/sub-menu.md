# SubMenu: a card over the menu, to any depth

> Work in progress

API reference: [SubMenu, in the Menu docs](../../../packages/react-native/src/components/menu/menu.md#submenu). Shared rules: [Animations](../animations.md), [Popups](../popups.md).

## What changed

- A sub-menu opens as a card on top of the menu. In v1 it expanded inside the menu card. The card has the width of the card it opens from and sits with its first row over the trigger row; that row repeats the trigger and goes back when pressed.
- The card behind steps back: `Menu.Content` (or the `SubMenu.Content` it opened from) carries `data-nested-open`, scales to `scale-95` and fades its rows.
- Sub-menus nest to any depth: a `SubMenu` inside a `SubMenu.Content` opens another card. v1 had one level.
- Going back: a press on the card's first row goes back one level; a press on a card behind goes back to that card; a press beside every card closes the menu, unless the menu sets `isDismissable={false}`; the Android back button closes one card at a time. Selecting an item closes the whole menu.
- The card stays on screen: near an edge it shifts, and its items scroll inside it when its height is limited (`isScrollable`).
- `SubMenu.Content` carries `data-open` and transitions between its hidden look (`data-[open=false]:`, by default transparent at `scale-y-90`) and its open look. It grows downward from the trigger row: only its height scales, so its first row stays on the trigger row. It enters in two steps, because a card that fades in slowly shows its rows and the rows of the menu behind at once: the card turns solid in 60 ms, then its rows below the first fade in on it. It leaves in 200 ms: it shrinks back for 150 ms, stays solid for the first 100 ms and fades out over the next 100 ms. The menu behind starts to step back in the same frame, and the chevron of the card's first row turns as the card grows. `animation` takes a timing for both directions, per-property timings and `entering` / `exiting` as a timing for one direction. It also carries `data-side`, `data-align` and `data-nested-open`.
- `SubMenu.Content` takes `background` (default `<SubMenu.Background />`, which follows the library theme), `header` (replaces the repeated trigger row; `null` removes it) and `dismissLabel`.
- `SubMenu.Trigger` carries `data-open`, `data-pressed` and `data-disabled` (its own `isDisabled` or the sub-menu's), reports `aria-expanded` and is animated (`animation` prop, base timing). Its `style` is a Motion style: an object, or a function of the pressed state. Rows are at least 44 px tall.
- `SubMenu.TriggerIndicator` carries the trigger's three attributes; only the default chevron turns (`data-[open=true]:rotate-90`). Custom children turn only with a class of their own. `animation` times `transform` (default spring `{ 395, -0.1 }`). The chevron's color is a class, `iconProps.colorClassName` (default `accent-muted`); `iconProps.color` still wins.
- The root takes `'disable-all'`.
- SubMenu works in the popover presentation of Menu only.
- Removed: `isAnimatedStyleActive`, `animation.rootContent.*`, `animation.background.exiting`, the root's `animation` for height, margins and padding, its open margin and padding classes and its `background`, and the dimming of the other rows while a sub-menu is open.

## Migration

| v1                                                                                               | v2                                                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `animation.rootContent.marginHorizontal` / `marginVertical` / `paddingHorizontal` / `paddingTop` | Removed: nothing expands in place. The card's look is `SubMenu.Content`'s `className` |
| `animation.rootContent.springConfig`                                                             | `SubMenu.Content` `animation={{ duration, bounce }}`                                  |
| `animation.background.exiting`                                                                   | Removed                                                                               |
| Root `background`                                                                                | `SubMenu.Content` `background`                                                        |
| `data-[sub-menu-open=true]:` on `Menu.Content`                                                   | `data-[nested-open=true]:`                                                            |
| TriggerIndicator `rotation.value` / `.springConfig`                                              | `data-[open=true]:rotate-*` / `animation={{ transform: … }}`                          |
