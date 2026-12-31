# Skeleton and SkeletonGroup: text lines, data, one sweep

API reference: [Skeleton](../../../packages/react-native/src/components/skeleton/skeleton.md), [SkeletonGroup](../../../packages/react-native/src/components/skeleton-group/skeleton-group.md). Shared rules: [Animations](../animations.md).

## What changed

New:

- `Skeleton.Text` draws a bar per line, sized by the text's own classes, so nothing moves as the text arrives.
- `data` with a function as children: no separate `isLoading`, no `?.`.
- `placeholder` shows content on the skeleton (an icon); `keepMounted` mounts the children while loading, so an `<Image onLoad>` can end it.
- The shimmer is one highlight crossing the window. Before, each skeleton swept from its own edge at its own speed.

Breaking:

- Every Skeleton inside a SkeletonGroup follows it. Before, only `SkeletonGroup.Item` did; it is now the same component as Skeleton. A plain Skeleton that must not follow its group sets its own props.
- Groups inside a group follow the outer one.
- `animation` and `classNames` of a skeleton add to the group's instead of replacing them, and `undefined` no longer overrides the group.
- View props of SkeletonGroup (`testID`, `onLayout`, `entering`, `exiting`…) go to its own view. Before, they went to every item.
- Without children, a loaded skeleton renders nothing instead of an empty view. `isSkeletonOnly` is needed only when your own views would stay behind.
- Placeholders are hidden from screen readers, and a loading group is marked as busy.
- Type: `SkeletonGroupContextValue` is gone (use `SkeletonSettings`).

Motion and look:

- The shimmer and the pulse are CSS keyframes. The top-level `animation` timing is the active variant's loop: one shimmer sweep (default 1500 ms `linear`) or one half of the pulse (default 1000 ms `ease-in-out`).
- `entering` / `exiting` time the swap to the content when `isLoading` flips (default fade, 300 ms): a timing per direction or a preset. `'disable-all'` turns everything off.
- The shimmer's highlight color is `classNames.highlight` (a `bg-*` class read and drawn as the sweep); `highlightColor` still wins; the default is the new `--skeleton-highlight` theme variable.
- The default highlight is brighter: translucent white, 50% in light and 8% in dark. v1 used a shade of the background, which in dark mode was darker than the skeleton itself.
- The highlight eases in and out instead of fading in a straight line, and is drawn with the native `backgroundImage` style instead of `react-native-svg`. The `react-native-svg` peer dependency stays: icons and Spinner use it.
- `opacity-*` on the skeleton dims the whole pulse; the shimmer runs on a layer inside it, so transform classes apply.
- With motion off, the highlight is no longer shown (v1 left it standing at the left edge).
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
| `entering` / `exiting` on SkeletonGroup       | the same, now for the group; per skeleton use `animation`      |
| `my-1 h-4` bars standing in for text          | `Skeleton.Text`                                                |
| a skeleton laid over an image that is loading | `keepMounted`                                                  |
