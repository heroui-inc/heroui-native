# Spinner: turn and presence timed by `animation`, color from className

> Work in progress

API reference: [Spinner](../../../packages/react-native/src/components/spinner/spinner.md). Shared rules: [Animations](../animations.md).

## What changed

- `Spinner.Indicator` turns with CSS keyframes. `animation` is the timing of one turn (default 910 ms `linear`) or `false`. The turn runs on a view inside the indicator, so `scale-*` and `opacity-*` classes on the indicator apply.
- The icon color is a class: `iconProps.colorClassName` (`accent-*`). The Spinner's `color` (`default`, `success`, `warning`, `danger`) maps to `accent-accent`, `accent-success`…; any other color string is used as is; `iconProps.color` still wins.
- The root's `animation` times its fade in and out when the Spinner mounts and unmounts: `entering` / `exiting` as a timing per direction or a preset (default 200 ms in, 100 ms out). It takes `'disable-all'`.
- The root carries `data-loading`. It stays mounted while `isLoading` is `false`, so `data-[loading=false]:…` styles the idle spinner.
- Removed: `isAnimatedStyleActive`, `rotation.speed`, `rotation.easing`, the `{ entering: { value } }` shape.

## Migration

| v1                                          | v2                                                          |
| ------------------------------------------- | ----------------------------------------------------------- |
| Indicator `rotation.speed` (1.1), `.easing` | Indicator `animation={{ duration: 910, easing: 'linear' }}` |
| Root `entering.value` / `exiting.value`     | Root `animation={{ entering, exiting }}`                    |
| Indicator `iconProps.color` (theme color)   | `iconProps.colorClassName="accent-*"` (`color` still works) |
| `isAnimatedStyleActive={false}`             | Remove                                                      |
