# BottomSheet: `'disable-all'` reaches the native sheet

> Work in progress

API reference: [BottomSheet](../../../src/components/bottom-sheet/bottom-sheet.md). Shared rules: [Animations](../animations.md).

## What changed

- The global setting, Reduce Motion and `animation="disable-all"` now stop the sheet's own animation. The ref's `present`, `dismiss`, `dismissStack` and `initialDetentAnimated` default to the animation settings; an explicit `animated` argument still wins. v1 never passed TrueSheet's `animated` flag. Popover, Select and Menu sheets go through the same ref.
- The root's `animation` type is `MotionDisableAllAnimation` (`'disable-all'`), renamed from `AnimationRootDisableAll`.

## Migration

No changes needed. Sheets that should animate with motion off: pass `animated: true` to `present` / `dismiss`.
