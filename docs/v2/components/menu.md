# Menu selection and animation

> Work in progress

API reference: [Menu](../../../packages/react-native/src/components/menu/menu.md). Shared rules: [Animations](../animations.md), [Popups](../popups.md), [SubMenu](./sub-menu.md).

## What changed

- `Menu.Item` carries `data-pressed` and `data-disabled`. The pressed color (per variant) and scale are CSS rules, overridable with `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*`. `animation` times `backgroundColor` and `transform` (150 ms).
- `Menu.Group` tracks selection and disabled state by string value. Use `defaultValue` for an initial selection or `value` with `onValueChange` for controlled selection. Keep controlled state above the portal to persist selection across openings.
- `Menu.Item` takes text or JSX children. Use state classes or `useMenuItem()` inside a child for custom content. The `render` prop still composes the underlying element.
- Read the group with `useMenuGroup()` or `ref.current?.getValue()`. [Subscribe to accepted changes](../../../packages/react-native/src/components/menu/menu.md#usemenugroupsubscription) with `useMenuGroupSubscription` or the ref's `subscribe` method.
- `Menu.Content` (popover presentation) carries `data-open` and transitions between its hidden look (`data-[open=false]:`, by default opacity 0 and `scale-90`) and its open look, like [Popover.Content](./popover.md). It stays on screen and above the keyboard, and its items scroll inside it when its height is limited (`isScrollable={false}` for content with its own list). It also carries `data-nested-open`: behind a sub-menu card it steps back (`scale-95`, rows faded).
- `Menu` takes `isDismissable` (default `true`) and a third presentation, `dialog`. `presentation` is set on `Menu` only. `Menu.Content` takes the popover props directly and the props of the other two presentations in `dialogProps` and `bottomSheetProps`.
- Rows are at least 44 px tall. Every item scales while pressed, inside a sub-menu card too.
- `Menu.Overlay` is visual only: the menu closes on an outside press with or without it. Strength from its color class; timing as in [Select.Overlay](./select.md).
- The root takes `'disable-all'`.
- Removed: `isAnimatedStyleActive` (item, overlay), v1's `state` key, layout presets in the content's and the overlay's `animation`, `data-ready`, `forceMount` on the overlay and the content (it is on `Menu.Portal`), function children of `Menu.Item` and `MenuItemRenderProps`. `useMenu` no longer returns the trigger and content measurements.
- Data attributes: `Menu.Content`'s sub-menu attribute is `data-nested-open` (`data-sub-menu-open` and `data-submenu-open` in earlier v2 builds); the `menu__content--is-sub-menu-open` classes are gone. `Menu.Trigger` carries `data-open` and `data-disabled`, reports `aria-expanded`, and scales down while the menu is open (`data-[open=true]:scale-100` keeps it still). `Menu.Item` also carries `data-selected`, and its effective `data-disabled` and `data-selected` count the group's `isDisabled`, `disabledValues` and `value`. `Menu.ItemTitle`, `Menu.ItemDescription`, `Menu.ItemIndicator` and its default icon carry the item's `data-pressed`, `data-selected`, `data-disabled`.
- `Menu.ItemIndicator`: the default icon's color is a class, `iconProps.colorClassName` (default `accent-muted`), for the check and the dot. `iconProps.color` still wins.

## Migration

The deprecated `MenuKey` type remains available for existing imports. Convert numeric keys to strings at the item and group boundaries.

| v1                                                       | v2                                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Item `animation.backgroundColor.value` / `.scale.value`  | `data-[pressed=true]:bg-*` / `data-[pressed=true]:scale-*`                                             |
| Item `*.timingConfig`                                    | Item `animation={{ duration }}` or per-property keys                                                   |
| Group `selectedKeys` / `defaultSelectedKeys`             | `value` / `defaultValue` using a string for single selection or a string array for multiple selection  |
| `onSelectionChange` receiving a set                      | `onValueChange` receiving a string or `undefined` in single mode and an array in multiple mode         |
| `disabledKeys`                                           | `disabledValues` as a string array                                                                     |
| `MenuKey`, item `id` and `useMenuItem().id`              | Use strings, item `value` and `useMenuItem().value`                                                    |
| Function children and `MenuItemRenderProps`              | JSX children, `data-[pressed=true]`, `data-[selected=true]`, `data-[disabled=true]` or `useMenuItem()` |
| Item `isAnimatedStyleActive={false}`                     | Remove. A class or `animation={false}` replaces the look                                               |
| Content `entering` / `exiting` presets                   | A timing per direction, and `data-[open=false]:` classes for the look                                  |
| `data-[sub-menu-open=true]:` on the content              | `data-[nested-open=true]:`                                                                             |
| `<Menu.Overlay closeOnPress={false} />`                  | `<Menu isDismissable={false}>`                                                                         |
| `<Menu.Content presentation="bottom-sheet" detents={…}>` | `<Menu presentation="bottom-sheet">` with `<Menu.Content bottomSheetProps={{ detents: … }}>`           |
