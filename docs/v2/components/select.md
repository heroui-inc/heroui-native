# Select selection and animation

> Work in progress

API reference: [Select](../../../packages/react-native/src/components/select/select.md). Shared rules: [Animations](../animations.md), [Popups](../popups.md).

## What changed

- Select keeps `{ value, label }` options. Use `defaultValue` for uncontrolled selection or `value` and `onValueChange` for controlled selection. Multiple selection uses an array.
- Read the accepted selection with `ref.current?.getValue()`. Use [`useSelectSubscription`](../../../packages/react-native/src/components/select/select.md#useselectsubscription) or `ref.current?.subscribe()` for notifications without rerendering the listener.
- Replace function children and `SelectItemRenderProps` with JSX. Read `isSelected`, `isPressed`, `isDisabled`, `itemValue` and `label` with `useSelectItem()` inside a child. The `render` prop still composes the native element.
- A disabled root disables its options. Pressing an already selected single option still calls `onPress` and respects `closeOnPress` without publishing a duplicate selection.

- `Select.TriggerIndicator` carries `data-open`; the chevron's turn is a class (`data-[open=true]:-rotate-180` by default). `animation` times `transform` (default spring `{ 395, -0.1 }`). `iconProps.colorClassName` sets the chevron color from an `accent-*` class (default `accent-foreground`; the icon carries `data-open`).
- `Select.Item` gains `data-pressed`, `data-selected` and `data-disabled`, an `animation` prop and `isPressed` in `useSelectItem()`. It still has no pressed look by default.
- `Select.ItemIndicator` mounts only for selected items. Remove `forceMount`. For a custom indicator that stays mounted, use `useSelectItem().isSelected` in a child of `Select.Item`. The default `iconProps.colorClassName` is `accent-accent-soft-foreground`.
- `Select.Overlay` is visual only: the select closes on an outside press with or without it, and it no longer takes `onPress`, `closeOnPress` or `render`. Its strength is its color class (`bg-black/40`); v1's `opacity.value` triple is gone. `animation` times its fade (`entering` / `exiting` as timings); in the dialog presentation its opacity also follows the swipe. Both run on views around the overlay, so `opacity-*` classes and `style` on it still apply. A bottom sheet dims the screen itself.
- `Select.Content`, popover presentation: the content carries `data-open`; it mounts with its `data-open=false` look (opacity 0, `scale-90`), is measured and placed, then transitions to its open look, and back on close. It grows from its trigger. `className` restyles both states; `animation` times them (a timing for both directions, property keys, `entering` / `exiting` as a timing for one direction). It stays on screen and above the keyboard, its items scroll inside it when its height is limited, and it opens with the selected item in view (`isScrollable={false}` for content with its own list).
- `Select.Content`, dialog presentation: the content carries `data-open` and transitions from opacity 0 and `scale-96` (200 ms in, 150 ms out); `entering` / `exiting` take a timing per direction, and a spring works. The swipe's release springs continue the finger's speed. The content stays clear of the keyboard (`dialogProps={{ avoidKeyboard: false }}` turns that off).
- `Select` takes `isDismissable` (default `true`): `false` turns off the outside press, the Android back button, the accessibility escape gesture and the swipe. `presentation` is set on `Select` only. `Select.Content` takes the popover props directly and the props of the other two presentations in `dialogProps` (`isSwipeable`, `avoidKeyboard`, `classNames`, `styles`) and `bottomSheetProps`.
- The root takes `'disable-all'`.
- `Select.Trigger` carries `data-open`, `data-disabled` (the trigger's `isDisabled` or the root's) and, when it renders itself, `data-pressed`; it reports `aria-expanded`. While the select is open its border is highlighted (a `data-open` rule); it does not scale. With `render` the rendered element gets the class and the attributes (see [The `render` prop](../render-prop.md)), and the trigger has no form field look there: the rendered element brings its own. The `variant` prop is removed: `variant="unstyled"` next to `render` just goes, and a bare trigger that had `variant="unstyled"` alone becomes `render={<Pressable />}`. The `select__trigger--is-disabled` class is gone; the disabled look is a `[data-disabled='true']` rule on `select__trigger`, a class the trigger now always has. The trigger's own `isDisabled` now also disables pressing; before it only dimmed the trigger.
- `Select.Value` carries `data-placeholder` (`true` while no value is selected). The `select__value--is-selected` / `select__value--is-selected-false` classes are gone: v1's `isSelected` meant "has a value", so `--is-selected-false` is now `data-[placeholder=true]`.
- `Select.ItemLabel`, `Select.ItemDescription`, `Select.ItemIndicator` and the default check icon carry the item's `data-selected`, `data-pressed` and `data-disabled`.
- A disabled `Select.Item` is now dimmed (`opacity-disabled`, like `Menu.Item`). Before it had no disabled look.
- Removed: `isAnimatedStyleActive` (trigger indicator, overlay), v1's `state` key, layout presets in the content's and the overlay's `animation`, `data-ready`, `forceMount` on the overlay and the content (it is on `Select.Portal`). `useSelect` no longer returns the trigger and content measurements.

## Migration

| v1                                                                          | v2                                                                                                                    |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| TriggerIndicator `rotation.value` (`[0, -180]`)                             | `data-[open=true]:-rotate-180` (or your own `rotate-*`)                                                               |
| TriggerIndicator `rotation.springConfig`                                    | `animation={{ transform: { duration, bounce } }}`                                                                     |
| Overlay `opacity.value`                                                     | the overlay's color class (`bg-black/60`)                                                                             |
| Overlay `isAnimatedStyleActive={false}`                                     | Remove. A backdrop that animates itself: `animation={false}`                                                          |
| Content `animation.entering` / `.exiting` (presets)                         | A timing per direction, `{ entering: { duration: 250, bounce: 0.2 } }`, and `data-[open=false]:` classes for the look |
| `data-[ready=false]:` classes                                               | `data-[open=false]:`                                                                                                  |
| `<Select.Overlay closeOnPress={false} />`                                   | `<Select isDismissable={false}>`                                                                                      |
| A `ScrollView` around the items                                             | Remove it. With your own `FlatList`: `isScrollable={false}`                                                           |
| `{ state: false }`                                                          | `false`                                                                                                               |
| `<Select.Content presentation="dialog" isSwipeable={false} classNames={…}>` | `<Select presentation="dialog">` with `<Select.Content dialogProps={{ isSwipeable: false, classNames: … }}>`          |
| `<Select.Content presentation="bottom-sheet" detents={…}>`                  | `<Select.Content bottomSheetProps={{ detents: … }}>`                                                                  |
