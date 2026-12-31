# Slider: knob squeeze from className, drag on the UI thread

> Work in progress

API reference: [Slider](../../../packages/react-native/src/components/slider/slider.md). Shared rules: [Animations](../animations.md).

## What changed

- The knob carries `data-dragging` and `data-disabled`; the squeeze while dragged is a class (`data-[dragging=true]:scale-90` by default). The thumb container carries them too, for custom thumbs (`children`).
- `Slider.Thumb` `animation` times the knob's `transform` (default spring `{ 315, 0.25 }`). The root takes `'disable-all'`.
- The drag runs on the UI thread. The thumb and the fill follow the finger even while JavaScript is busy; React hears only about a new step, so `onChange` fires once per step. Adjacent thumbs bound the drag on the UI thread. `onChange`, `onChangeEnd` and `Slider.Output` keep their meaning.
- `styles.thumbKnob` is a `MotionStyle` (it accepts animated styles).
- The root carries `data-disabled` (the `slider__root--is-disabled` class is gone). `Slider.Track`, `Slider.Fill` and `Slider.Output` carry `data-dragging` (any thumb) and `data-disabled`.

## Migration

| v1                                         | v2                                                      |
| ------------------------------------------ | ------------------------------------------------------- |
| Thumb `animation.scale.value` (`[1, 0.9]`) | `classNames.thumbKnob="data-[dragging=true]:scale-*"`   |
| Thumb `animation.scale.springConfig`       | Thumb `animation={{ transform: { duration, bounce } }}` |
