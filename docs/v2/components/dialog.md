# Dialog: `data-open` looks, one `isDismissable`, swipe with the finger's speed

> Work in progress

API reference: [Dialog](../../../packages/react-native/src/components/dialog/dialog.md). Shared rules: [Animations](../animations.md), [Popups](../popups.md).

## What changed

- `Dialog.Content` carries `data-open`: its hidden look is `data-[open=false]:` (by default opacity 0 and `scale-96`), its open look `data-[open=true]:`, and it transitions between the two (200 ms `ease-out` in, 150 ms `ease-in` out). `animation` takes a timing for both directions, per-property timings and `entering` / `exiting` as a timing for one direction; `{ duration, bounce }` works. A close can be reversed by reopening.
- `Dialog` takes `isDismissable` (default `true`): `false` turns off the outside press, the Android back button, the accessibility escape gesture and the swipe together.
- `Dialog.Content` stays clear of the keyboard: it moves up and limits its height to the space above it (`avoidKeyboard={false}` turns that off).
- The swipe's release springs continue the finger's speed. A swiped dialog closes when its spring finishes, not after fixed timers, and stays open if it is caught again on its way out.
- The swipe runs on a view around the content, so every class on the content applies.
- `Dialog.Overlay` is visual only: the dialog closes on an outside press with or without it, and it no longer takes `onPress`, `isCloseOnPress` or `render`. Its strength is its color class (`bg-black/40`); v1's `opacity.value` triple is gone. `animation` times its fade (`entering` / `exiting` as timings); during a swipe its opacity follows the content. Both run on views around the overlay, so `opacity-*` classes and `style` on it still apply. With `variant="blur"` the blur fades with the overlay and thins as the content is swiped away.
- The root takes `'disable-all'`.
- `Dialog.Trigger` carries `data-open`, `data-disabled` and, when it renders itself, `data-pressed`, and reports `aria-expanded`; it takes `isDisabled` (`disabled` before). With `render` the rendered element gets the attributes (see [The `render` prop](../render-prop.md)).
- `animation={false}` on the content and Reduce Motion also turn off swipe-to-dismiss (open decision; Toast keeps its gesture).
- Removed: `isAnimatedStyleActive` (overlay), layout presets in `animation` (`entering: FadeInDown`, a `Keyframe`), `forceMount` on the overlay and the content (it is on `Dialog.Portal`).

## Migration

| v1                                                                                      | v2                                                                                                                                  |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Content `entering` / `exiting` presets                                                  | A timing, `{ entering: { duration: 300, bounce: 0.3 }, exiting: { duration: 120 } }`, and `data-[open=false]:` classes for the look |
| Overlay `opacity.value` (`[0, 1, 0]`)                                                   | the overlay's color class                                                                                                           |
| Overlay `isAnimatedStyleActive={false}`                                                 | Remove. Blur backdrop: `variant="blur"`; your own: `animation={false}`                                                              |
| `<Dialog.Overlay isCloseOnPress={false} />` with `<Dialog.Content isSwipeable={false}>` | `<Dialog isDismissable={false}>`                                                                                                    |
| `<Dialog.Trigger disabled>`                                                             | `<Dialog.Trigger isDisabled>`                                                                                                       |
| A keyboard-avoiding view around `Dialog.Content`                                        | Remove it, or keep it and set `avoidKeyboard={false}`                                                                               |
