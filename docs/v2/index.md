# HeroUI Native v2: what changed

Each page covers one change in v2: what changed, why, what got better, how it affects your app, and how to migrate.

| Change                                                                            | Breaking    | Summary                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Portal on react-native-teleport](./portal.md)                                    | Yes         | Overlays keep the React context of the place they are written. Overlays inside native modals need `PortalScope` (iOS and Android). Needs a native rebuild.                                                                                                                                        |
| [Accordion on the signal store](./components/accordion.md)                        | Yes (small) | A toggle re-renders only the items that open or close. New `items` API and ref `getValue()` / `subscribe()`. `forceMount` is removed; the indicator uses a CSS transition by default.                                                                                                             |
| [Toast: updates, promises and an expandable stack](./components/toast.md)         | Yes (small) | A toast can change in place with `toast.update()` and `toast.promise()`. The stack expands into a list, `onHide` gets a reason, and each screen edge has its own stack. `hide()` without an ID inside a toast hides that toast; timers stop in the background.                                    |
| [Animations: className decides the look, `animation` the motion](./animations.md) | Yes         | One `animation` shape (a curve or a spring, `false`, `'disable-all'`); values move to `data-*` state classes; `isAnimatedStyleActive` is removed; state changes and loops run as Reanimated CSS. One page per component in [components](./components/).                                           |
| [Data attributes: every state is a class](./data-attributes.md)                   | Yes (small) | Every part carries its runtime state as `data-*` (always `true`/`false`, the effective state), labels and icons included, so each state's look is a class. Several tv state classes became `data-*` rules; `data-submenu-open` is `data-sub-menu-open`.                                           |
| [The `render` prop replaces `asChild`](./render-prop.md)                          | Yes         | Every part that took `asChild` takes `render`: an element or a function that replaces the part's element, while the children stay on the part. Parts keep their own layers, so `Button`, `Surface` backgrounds and a custom `Avatar.Image` work with it. A render function gets the part's state. |

## Upgrade checklist

1. Install the new native peer dependency `react-native-teleport` and rebuild the app ([Portal](./portal.md#migration)).
2. Make sure the app runs on React Native 0.82 or newer (New Architecture).
3. Wrap native modals that open overlays in `PortalScope` ([Portal](./portal.md#migration)).
4. Remove `forceMount` from `Accordion.Content` ([Accordion](./components/accordion.md#migration)).
5. Check `hide()` calls without an ID inside custom toasts and `onActionPress`, and `toast.show()` calls that repeat with the same `id` ([Toast](./components/toast.md#migration)).
6. Move `animation` props to the v2 shape and remove `isAnimatedStyleActive`: values become `data-*` classes, timings become `{ duration, easing }` or `{ duration, bounce }` ([Animations](./animations.md), then the page of each component you use).
7. Replace overrides of removed state classes (`*--is-selected`, `*--is-disabled`, `*--is-invalid`…) with `data-*` classes ([Data attributes](./data-attributes.md)).
8. Replace `asChild` with `render`: the child's opening tag becomes the `render` element and its children move to the part ([The `render` prop](./render-prop.md#migration)).
9. Go through the migration section of each page above.
