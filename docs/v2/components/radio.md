# Radio and RadioGroup: looks from className, motion from `animation`

> Work in progress

API reference: [Radio](../../../packages/react-native/src/components/radio/radio.md), [RadioGroup](../../../packages/react-native/src/components/radio-group/radio-group.md). Shared rules: [Animations](../animations.md).

## What changed

- The Radio root, `Radio.Indicator` and `Radio.IndicatorThumb` carry `data-selected`, `data-pressed`, `data-disabled` and `data-invalid`. The dot's grow-in is a class (`scale-*` on `data-selected`).
- New: `animation` on the Radio root (timing and `'disable-all'`; v1 took only `'disable-all'`) and on `Radio.Indicator`.
- `Radio.IndicatorThumb` `animation`: `transform` times the grow-in (default 250 ms `ease-out`). Its `opacity` is instant by default, as in v1; a timing on the `opacity` key turns the fade on.
- `RadioGroup` keeps `animation="disable-all"`.
- Removed: `isAnimatedStyleActive` on the thumb. Render props hold `isPressed` as a boolean.
- `data-pressed` is also `true` while the `RadioGroup.Item` around the radio is pressed (as with `ControlField`). `RadioGroup.Item` is animated and carries `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`; it takes `animation`, and its render props hold `isPressed`.

## Migration

| v1                                         | v2                                                      |
| ------------------------------------------ | ------------------------------------------------------- |
| Thumb `animation.scale.value` (`[1.5, 1]`) | `scale-*` classes on `data-[selected=…]`                |
| Thumb `animation.scale.timingConfig`       | Thumb `animation={{ transform: { duration, easing } }}` |
| `isAnimatedStyleActive={false}`            | Remove                                                  |
