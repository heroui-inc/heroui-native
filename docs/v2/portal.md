# Portal on react-native-teleport

Dialog, Popover, Menu and Select render through a portal. In v2 that portal is built on [`react-native-teleport`](https://github.com/kirillzyusko/react-native-teleport) instead of an in-house JavaScript store.

API reference: [Portal](../portal.md).

PR: https://github.com/heroui-inc/heroui-native/pull/566

## What changed

- `Portal` and `PortalHost` are thin wrappers over react-native-teleport. Native views move into the host, while the React tree stays where `<Portal>` is written.
- New `PortalScope`. Wrap the root of a native modal, a `formSheet`/`pageSheet` screen or a React Native `<Modal>` with it. Overlays inside then render into that scope.
- `HeroUINativeProvider` mounts react-native-teleport's `PortalProvider`. The new `config.portalProvider: false` turns that off for apps that mount their own.
- A portal whose host is not mounted renders nothing and logs a development warning that names the host.
- Popover, Menu and Select with `presentation="bottom-sheet"` render in place. The sheet presents natively, so it needs no portal.
- `Portal`'s `name` is optional and no longer needs to be unique.
- `useModalPortalRoot` is removed.

## Why

The v1 portal stored each overlay's `children` in a module-level store and rendered them under `PortalHost` at the app root. That caused three problems:

- **Context was lost.** Overlay content only saw the providers above `PortalHost`, not the ones around the overlay. Your own providers, navigation context and `LayoutDirectionScope` did not reach Dialog or Popover content ([D#310](https://github.com/heroui-inc/heroui-native/discussions/310)). The library had to pass its own contexts into each portal by hand.
- **Updates arrived one commit late.** Content was registered from an effect, so every update needed an extra render, and every host re-rendered. Controlled inputs inside a Dialog could lose IME composition and suggestions ([#181](https://github.com/heroui-inc/heroui-native/issues/181)). The docs told users to move input state into the dialog as a workaround.
- **Overlays in native modals were misplaced.** The trigger was measured relative to the modal, but the overlay was drawn relative to the window, so it landed on top of its trigger. The only fix was an `offset={insets.top + N}` workaround ([#405](https://github.com/heroui-inc/heroui-native/issues/405)).

## What improved

- **Context reaches overlay content.** Content inside a Dialog, Popover, Menu or Select reads every provider above the place it is written. The library no longer re-provides its contexts inside portals.
- **State stays ordinary React state.** Overlay content renders in the same commit as the screen that owns its state. Typing into a Dialog whose value lives in the parent screen took about a third of the React commits it took in v1 (49 vs 135 in the same test), and the portal host no longer re-renders.
- **Overlays inside modals line up with their trigger** when the modal is wrapped in `PortalScope`, including React Native `<Modal>`.
- **A missing host is reported.** v1 rendered nothing without saying why.

These stay the same:

- On iOS, overlays still render in a full-window overlay above native modals and the keyboard.
- Overlays still render above presented TrueSheet sheets.
- Toasts stay above dialogs.
- `disableFullWindowOverlay` and `unstable_accessibilityContainerViewIsModal` work as before.

## How it affects your app

| Area                           | Impact                                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Dependencies                   | `react-native-teleport` is a required peer dependency with native code. Rebuild the app. Expo Go is not supported; use a development build. |
| React Native                   | 0.82 or newer (New Architecture).                                                                              |
| Overlay content                | Receives context from where it is written. Code that only worked around the missing context can go.           |
| `HeroUINativeProviderRaw`      | You mount `PortalProvider` from react-native-teleport yourself, above the raw provider.                        |
| Your own teleport `PortalProvider` | Set `config.portalProvider: false` so the registry is not mounted twice.                                   |
| `useModalPortalRoot`           | Removed.                                                                                                       |
| Bottom-sheet presentation      | `className` on `Popover.Portal`, `Menu.Portal` and `Select.Portal` has no effect in that mode.                 |

## Migration

1. Install react-native-teleport and rebuild:

   ```bash
   npx expo install react-native-teleport
   # bare React Native
   npm install react-native-teleport && cd ios && pod install
   ```

2. If you use `HeroUINativeProviderRaw`, mount `PortalProvider` yourself:

   ```tsx
   import { PortalProvider } from 'react-native-teleport';

   <PortalProvider>
     <HeroUINativeProviderRaw>
       {/* app */}
       <PortalHost />
     </HeroUINativeProviderRaw>
   </PortalProvider>;
   ```

   If your app already renders react-native-teleport's `PortalProvider` above `HeroUINativeProvider`, pass `config={{ portalProvider: false }}`.

3. Replace offset workarounds in native modals with `PortalScope`:

   ```tsx
   // v1
   <Popover.Content offset={insets.top + 20}>…</Popover.Content>

   // v2
   import { PortalScope } from 'heroui-native';

   export default function FormSheetScreen() {
     return (
       <PortalScope>
         {/* screen content, overlays without offset workarounds */}
       </PortalScope>
     );
   }
   ```

4. Remove context workarounds:
   - drop an extra `<PortalHost name="…" />` and the matching `hostName` you added only so overlays follow a `LayoutDirectionScope`;
   - drop providers you re-rendered inside `*.Portal` only to reach your context;
   - input state no longer has to live inside the dialog.

5. Replace `useModalPortalRoot` with `PortalScope`.
