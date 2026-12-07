# HeroUI Native v2: what changed

Each page covers one change in v2: what changed, why, what got better, how it affects your app, and how to migrate.

| Change                                                     | Breaking    | Summary                                                                                                                                                                               |
| ---------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Portal on react-native-teleport](./portal.md)             | Yes         | Overlays keep the React context of the place they are written. Overlays inside native modals need `PortalScope` (iOS and Android). Needs a native rebuild.                            |
| [Accordion on the signal store](./components/accordion.md) | Yes (small) | A toggle re-renders only the items that open or close. New `items` API and ref `getValue()` / `subscribe()`. `forceMount` is removed; the indicator uses a CSS transition by default. |

## Upgrade checklist

1. Install the new native peer dependency `react-native-teleport` and rebuild the app ([Portal](./portal.md#migration)).
2. Make sure the app runs on React Native 0.82 or newer (New Architecture).
3. Wrap native modals that open overlays in `PortalScope` ([Portal](./portal.md#migration)).
4. Remove `forceMount` from `Accordion.Content`, and pass `rotation.springConfig` to `Accordion.Indicator` where you want to keep the spring ([Accordion](./components/accordion.md#migration)).
5. Go through the migration section of each page above.
