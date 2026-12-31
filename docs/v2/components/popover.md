# Popover: content and overlay looks from className, timing from `animation`

> Work in progress

API reference: [Popover](../../../packages/react-native/src/components/popover/popover.md). Shared rules: [Animations](../animations.md), [Popups](../popups.md).

## What changed

- `Popover.Content` (popover presentation) carries `data-open`: it mounts with its hidden look (`data-[open=false]:`, by default opacity 0 and `scale-90`), is measured and placed, then transitions to its open look, and back on close. It grows from its trigger. `className` restyles both looks; `animation` takes a timing for both directions, property keys and `entering` / `exiting` as a timing for one direction. A close can be reversed by reopening. It also carries `data-side` and `data-align`: where it ended up.
- The content stays on screen and above the keyboard: it flips to the other side of the trigger, shifts along the edge and limits its height to the room that is left. `Popover.Arrow` follows the side the content ended on.
- `Popover` takes `isDismissable` (default `true`) and a third presentation, `dialog`. `presentation` is set on `Popover` only. `Popover.Content` takes the popover props directly and the props of the other two presentations in `dialogProps` and `bottomSheetProps`.
- `Popover.Overlay` is visual only: the popover closes on an outside press with or without it, and it no longer takes `onPress`, `closeOnPress` or `render`. Its strength is its color class; `animation` times its fade (`entering` / `exiting` as timings). Classes and `style` on it are never overridden.
- The root takes `'disable-all'`.
- `Popover.Trigger` carries `data-open` and `data-disabled` (the trigger's `isDisabled` or the root's) and reports `aria-expanded`. It scales down while the popover is open (`data-[open=true]:scale-100` keeps it still). With `render` the rendered element gets the class and the attributes and animates itself (see [The `render` prop](../render-prop.md)).
- `Popover.Arrow` takes its colors from classes: `fillClassName` (default `accent-overlay`) and `strokeClassName` (no default). `fill` and `stroke` still win. The arrow has no stroke unless it is given a stroke color: the content has no border by default, and the 1 px stroke the arrow used to have did not match it. An arrow on a content with a border takes `strokeClassName="accent-border"`.
- The arrow has the content's color on a content with no border too. On iOS React Native paints a view's shadow over child views that reach out of it when the view has no border, which tinted the arrow; the content now keeps its shadow below the arrow, so a border is no longer needed for that.
- Removed: `isAnimatedStyleActive` (overlay), v1's `state` key, the overlay's `opacity.value`, layout presets in `animation`, `data-ready`, `forceMount` on the overlay and the content (it is on `Popover.Portal`). `usePopover` no longer returns the trigger and content measurements.

## Migration

| v1                                                          | v2                                                                                                 |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Content `entering` / `exiting` presets                      | A timing per direction, and `data-[open=false]:` classes for the look                              |
| `data-[ready=false]:` classes                               | `data-[open=false]:`                                                                               |
| `<Popover.Overlay closeOnPress={false} />`                  | `<Popover isDismissable={false}>`                                                                  |
| Overlay `opacity.value`                                     | the overlay's color class                                                                          |
| Overlay `isAnimatedStyleActive={false}`                     | Remove; `animation={false}` for a backdrop that animates itself                                    |
| `{ state: false }`                                          | `false`                                                                                            |
| `<Popover.Content presentation="bottom-sheet" detents={…}>` | `<Popover presentation="bottom-sheet">` with `<Popover.Content bottomSheetProps={{ detents: … }}>` |
