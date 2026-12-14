# Popover: content and overlay looks from className, timing from `animation`

> Work in progress

API reference: [Popover](../../../src/components/popover/popover.md). Shared rules: [Animations](../animations.md).

## What changed

- `Popover.Content` (popover presentation) carries `data-ready` and appears with a CSS transition once placed, then slides toward the trigger, like [Select.Content](./select.md). `className` restyles the hidden and shown looks; `animation` takes a top-level timing, property keys and `entering` / `exiting` as a timing or a preset. The default exit is a slide-fade worklet.
- `Popover.Overlay`: its strength is its color class; `animation` times its fade (`entering` / `exiting`). Classes and `style` on it are never overridden.
- The root takes `'disable-all'`.
- `Popover.Trigger` carries `data-open` and `data-disabled` (the trigger's `isDisabled` or the root's); with `render` the rendered element gets them (see [The `render` prop](../render-prop.md)).
- `Popover.Arrow` takes its colors from classes: `fillClassName` (default `accent-overlay`) and `strokeClassName` (default `accent-border`). `fill` and `stroke` still win.
- Removed: `isAnimatedStyleActive` (overlay), v1's `state` key, the overlay's `opacity.value`.

## Migration

| v1                                      | v2                                                              |
| --------------------------------------- | --------------------------------------------------------------- |
| Content `entering` / `exiting` presets  | Same, or a timing per direction                                 |
| Overlay `opacity.value`                 | the overlay's color class                                       |
| Overlay `isAnimatedStyleActive={false}` | Remove; `animation={false}` for a backdrop that animates itself |
| `{ state: false }`                      | `false`                                                         |
