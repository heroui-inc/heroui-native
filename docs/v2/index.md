# HeroUI Native v2: what changed

Each page covers one change in v2: what changed, why, what got better, how it affects your app, and how to migrate.

| Change                                   | Breaking | Summary                                                                                                  |
| ---------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| [Portal on react-native-teleport](./portal.md) | Yes      | Overlays keep the React context of the place they are written. New `PortalScope` for overlays inside native modals. Needs a native rebuild. |

## Upgrade checklist

1. Install the new native peer dependency `react-native-teleport` and rebuild the app ([Portal](./portal.md#migration)).
2. Make sure the app runs on React Native 0.82 or newer (New Architecture).
3. Go through the migration section of each page above.
