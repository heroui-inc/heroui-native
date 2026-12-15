# Menu selection and animation

> Work in progress

API reference: [Menu](../../../src/components/menu/menu.md). Shared rules: [Animations](../animations.md), [SubMenu](./sub-menu.md).

## What changed

- `Menu.Item` carries `data-pressed` and `data-disabled`. The pressed color (per variant) and scale are CSS rules, overridable with `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*`. `animation` times `backgroundColor` and `transform` (150 ms).
- `Menu.Group` tracks selection and disabled state by string value. Use `defaultValue` for an initial selection or `value` with `onValueChange` for controlled selection. Keep controlled state above the portal to persist selection across openings.
- `Menu.Item` takes text or JSX children. Use state classes or `useMenuItem()` inside a child for custom content. The `render` prop still composes the underlying element.
- Read the group with `useMenuGroup()` or `ref.current?.getValue()`. [Subscribe to accepted changes](../../../src/components/menu/menu.md#usemenugroupsubscription) with `useMenuGroupSubscription` or the ref's `subscribe` method.
- `Menu.Content` (popover presentation) carries `data-ready` and appears with a CSS transition once placed, like [Select.Content](./select.md). It also carries `data-sub-menu-open` and sinks behind an open sub-menu (default `transform` spring `{ 420, 0 }`). The sub-menu's shadow swap and the dimmed items' `opacity: 0.4` now fade.
- `Menu.Overlay`: strength from its color class; timing as in [Select.Overlay](./select.md).
- The root takes `'disable-all'`.
- Removed: `isAnimatedStyleActive` (item, overlay), v1's `state` key.
- Data attributes: `Menu.Content`'s sub-menu attribute is `data-sub-menu-open` (`data-submenu-open` in earlier v2 builds). The content's shadow behind an open sub-menu is a `data-sub-menu-open` rule; the `menu__content--is-sub-menu-open` classes are gone. `Menu.Trigger` carries `data-open` and `data-disabled`. `Menu.Item` also carries `data-selected`, and its effective `data-disabled` and `data-selected` count the group's `isDisabled`, `disabledValues` and `value`. `Menu.ItemTitle`, `Menu.ItemDescription`, `Menu.ItemIndicator` and its default icon carry the item's `data-pressed`, `data-selected`, `data-disabled`.
- `Menu.ItemIndicator`: the default icon's color is a class, `iconProps.colorClassName` (default `accent-muted`), for the check and the dot. `iconProps.color` still wins.

## Migration

The deprecated `MenuKey` type remains available for existing imports. Convert numeric keys to strings at the item and group boundaries.

| v1                                                      | v2                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Item `animation.backgroundColor.value` / `.scale.value` | `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*`                                             |
| Item `*.timingConfig`                                   | Item `animation={{ duration }}` or per-property keys                                                   |
| Group `selectedKeys` / `defaultSelectedKeys`            | `value` / `defaultValue` using a string for single selection or a string array for multiple selection  |
| `onSelectionChange` receiving a set                     | `onValueChange` receiving a string or `undefined` in single mode and an array in multiple mode         |
| `disabledKeys`                                          | `disabledValues` as a string array                                                                     |
| `MenuKey`, item `id` and `useMenuItem().id`             | Use strings, item `value` and `useMenuItem().value`                                                    |
| Function children and `MenuItemRenderProps`             | JSX children, `data-[pressed=true]`, `data-[selected=true]`, `data-[disabled=true]` or `useMenuItem()` |
| Item `isAnimatedStyleActive={false}`                    | Remove. A class or `animation={false}` replaces the look                                               |
