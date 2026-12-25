# Skeleton and SkeletonGroup: one timing for the loop, highlight from className

> Work in progress

API reference: [Skeleton](../../../src/components/skeleton/skeleton.md), [SkeletonGroup](../../../src/components/skeleton-group/skeleton-group.md). Shared rules: [Animations](../animations.md).

## What changed

- The shimmer and the pulse are CSS keyframes. The top-level `animation` timing is the active variant's loop: one shimmer sweep (default 1500 ms `linear`) or one half of the pulse (default 1000 ms `ease-in-out`).
- `entering` / `exiting` time the swap to the content when `isLoading` flips (default fade, 300 ms): a timing per direction or a preset. `'disable-all'` turns everything off.
- The shimmer's highlight color is `classNames.highlight` (a `bg-*` class read and drawn as the sweep); `highlightColor` still wins; the default is the new `--skeleton-highlight` theme variable.
- The default highlight is brighter: translucent white, 50% in light and 8% in dark. v1 used a shade of the background, which in dark mode was darker than the skeleton itself.
- The highlight eases in and out instead of fading in a straight line, and is drawn with the native `backgroundImage` style instead of `react-native-svg`. The `react-native-svg` peer dependency stays: icons and Spinner use it.
- The pulse runs on a view around the skeleton, so `opacity-*` on the skeleton dims the whole pulse; the shimmer runs on a layer inside it, so transform classes apply.
- With motion off, the highlight is no longer shown (v1 left it standing at the left edge).
- SkeletonGroup passes these props to its items.
- Removed: `isAnimatedStyleActive`, `shimmer.speed`, `pulse.minOpacity` / `maxOpacity`, `SkeletonAnimationContextValue`.

## Migration

| v1                                            | v2                                                             |
| --------------------------------------------- | -------------------------------------------------------------- |
| `animation.shimmer.duration` / `.easing`      | `animation={{ duration, easing }}`                             |
| `animation.shimmer.speed`                     | `duration`                                                     |
| `animation.shimmer.highlightColor`            | `highlightColor` prop, or `classNames={{ highlight: 'bg-*' }}` |
| `animation.pulse.duration` / `.easing`        | `animation={{ duration, easing }}` with `variant="pulse"`      |
| `animation.pulse.minOpacity` / `maxOpacity`   | `opacity-*` on the skeleton                                    |
| `animation.entering.value` / `.exiting.value` | `animation={{ entering, exiting }}`                            |
