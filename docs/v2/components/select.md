# Select selection and animation

> Work in progress

API reference: [Select](../../../src/components/select/select.md). Shared rules: [Animations](../animations.md).

## What changed

- Select keeps `{ value, label }` options. Use `defaultValue` for uncontrolled selection or `value` and `onValueChange` for controlled selection. Multiple selection uses an array.
- Read the accepted selection with `ref.current?.getValue()`. Use [`useSelectSubscription`](../../../src/components/select/select.md#useselectsubscription) or `ref.current?.subscribe()` for notifications without rerendering the listener.
- Replace function children and `SelectItemRenderProps` with JSX. Read `isSelected`, `isPressed`, `isDisabled`, `itemValue` and `label` with `useSelectItem()` inside a child. The `render` prop still composes the native element.
- A disabled root disables its options. Pressing an already selected single option still calls `onPress` and respects `closeOnPress` without publishing a duplicate selection.

- `Select.TriggerIndicator` carries `data-open`; the chevron's turn is a class (`data-[open=true]:-rotate-180` by default). `animation` times `transform` (default spring `{ 395, -0.1 }`). `iconProps.colorClassName` sets the chevron color from an `accent-*` class (default `accent-foreground`; the icon carries `data-open`).
- `Select.Item` gains `data-pressed`, `data-selected` and `data-disabled`, an `animation` prop and `isPressed` in `useSelectItem()`. It still has no pressed look by default.
- `Select.ItemIndicator` mounts only for selected items. Remove `forceMount`. For a custom indicator that stays mounted, use `useSelectItem().isSelected` in a child of `Select.Item`. The default `iconProps.colorClassName` is `accent-accent-soft-foreground`.
- `Select.Overlay`: its strength is its color class (`bg-black/40`); v1's `opacity.value` triple is gone. In the popover presentation `animation` times the fade (`entering` / `exiting`: timing or preset). In the dialog and bottom-sheet presentations the opacity follows the content and the swipe, on a view around the overlay, so `opacity-*` classes and `style` on it still apply.
- `Select.Content`, popover presentation: the content carries `data-ready`; it appears from its `data-ready=false` look (opacity 0, `scale-97`) with a CSS transition once it is measured and placed, then slides toward the trigger. `className` restyles both states; `animation` times them (a top-level timing, property keys, `entering` as a timing for the entrance or a preset that replaces it). The default exit is a slide-fade worklet; `exiting` takes a timing or a preset.
- `Select.Content`, dialog presentation: `entering` / `exiting` take a timing per direction or a preset. The default scales from 0.96 and fades (200 ms in, 150 ms out) and is a worklet, so a spring works. The swipe's release springs continue the finger's speed.
- The root takes `'disable-all'`.
- `Select.Trigger` carries `data-open`, `data-disabled` (the trigger's `isDisabled` or the root's) and `data-pressed`; with `render` the rendered element gets them (see [The `render` prop](../render-prop.md)). The `select__trigger--is-disabled` class is gone; the disabled look is a `[data-disabled='true']` rule on `select__trigger`, a class the trigger now always has. The trigger's own `isDisabled` now also disables pressing; before it only dimmed the trigger.
- `Select.Value` carries `data-placeholder` (`true` while no value is selected). The `select__value--is-selected` / `select__value--is-selected-false` classes are gone: v1's `isSelected` meant "has a value", so `--is-selected-false` is now `data-[placeholder=true]`.
- `Select.ItemLabel`, `Select.ItemDescription`, `Select.ItemIndicator` and the default check icon carry the item's `data-selected`, `data-pressed` and `data-disabled`.
- A disabled `Select.Item` is now dimmed (`opacity-disabled`, like `Menu.Item`). Before it had no disabled look.
- Removed: `isAnimatedStyleActive` (trigger indicator, overlay), v1's `state` key.

## Migration

| v1                                                  | v2                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| TriggerIndicator `rotation.value` (`[0, -180]`)     | `data-[open=true]:-rotate-180` (or your own `rotate-*`)                                 |
| TriggerIndicator `rotation.springConfig`            | `animation={{ transform: { duration, bounce } }}`                                       |
| Overlay `opacity.value`                             | the overlay's color class (`bg-black/60`)                                               |
| Overlay `isAnimatedStyleActive={false}`             | Remove. A backdrop that animates itself: `animation={false}`                            |
| Content `animation.entering` / `.exiting` (presets) | Same presets, or a timing per direction: `{ entering: { duration: 250, bounce: 0.2 } }` |
| `{ state: false }`                                  | `false`                                                                                 |
