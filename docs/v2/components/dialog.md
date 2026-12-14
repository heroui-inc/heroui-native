# Dialog: presence per direction, swipe with the finger's speed

> Work in progress

API reference: [Dialog](../../../src/components/dialog/dialog.md). Shared rules: [Animations](../animations.md).

## What changed

- `Dialog.Content` `animation`: `entering` / `exiting` take a timing per direction or a preset. The default scales from 0.96 and fades (200 ms `ease-out` in, 150 ms `ease-in` out) and is a worklet, so `{ duration, bounce }` works.
- The swipe's release springs continue the finger's speed. A swiped dialog closes when its spring finishes, not after fixed timers, and stays open if it is caught again on its way out.
- The swipe and the entrance run on wrapper views, so every class on the content applies.
- `Dialog.Overlay`: its strength is its color class (`bg-black/40`); v1's `opacity.value` triple is gone. `entering` / `exiting` time its fade; during a swipe its opacity follows the content, on a view around the overlay, so `opacity-*` classes and `style` on it still apply. `variant="blur"` animates blur intensity instead.
- The root takes `'disable-all'`.
- `Dialog.Trigger` carries `data-open` and `data-disabled` (its `disabled` prop); with `render` the rendered element gets them (see [The `render` prop](../render-prop.md)).
- `animation={false}` and Reduce Motion also turn off swipe-to-dismiss (open decision; Toast keeps its gesture).
- Removed: `isAnimatedStyleActive` (overlay).

## Migration

| v1                                      | v2                                                                                  |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| Content `entering` / `exiting` presets  | Same, or `{ entering: { duration: 300, bounce: 0.3 }, exiting: { duration: 120 } }` |
| Overlay `opacity.value` (`[0, 1, 0]`)   | the overlay's color class                                                           |
| Overlay `isAnimatedStyleActive={false}` | Remove. Blur backdrop: `variant="blur"`; your own: `animation={false}`              |
