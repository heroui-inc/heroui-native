# Portal

Portals render their children in a different part of the native view tree. Overlays such as Dialog, Popover, Menu and Select use them so they draw above the rest of the screen.

HeroUI Native's portal is built on [`react-native-teleport`](https://github.com/kirillzyusko/react-native-teleport). The native views are moved into a `PortalHost`, while the React tree stays where `<Portal>` is written. As a result:

- **Context is preserved.** Content inside an overlay reads every provider above the place where you wrote it: theme, `LayoutDirectionScope`, navigation, form state, and your own providers.
- **State is ordinary React state.** Overlay content renders in the same commit as the rest of the screen, so controlled inputs inside a Dialog keep their value, IME composition and auto-suggestions.

## Installation

`react-native-teleport` is a native module and a required peer dependency:

```bash
npx expo install react-native-teleport
# or
npm install react-native-teleport && cd ios && pod install
```

It needs the New Architecture (React Native 0.82+). It does not run in Expo Go: use a development build.

## Default Setup

`HeroUINativeProvider` mounts react-native-teleport's `PortalProvider` and the default `PortalHost` for you, so overlays work without extra setup.

If your app already renders its own `PortalProvider` above `HeroUINativeProvider`, opt out so the registry is not mounted twice:

```tsx
<PortalProvider>
  <HeroUINativeProvider config={{ portalProvider: false }}>
    <App />
  </HeroUINativeProvider>
</PortalProvider>
```

## Overlays inside native modals

Overlays render into a host at the app root. A native modal (a `formSheet`/`pageSheet` screen or a React Native `<Modal>`) is presented above the app root, so an overlay opened inside it would render **behind** the modal. Wrap the modal's root with `PortalScope`. Overlays opened inside it render into the scope instead, so they:

- show above the modal's content on iOS and Android, and
- are positioned in the modal's own coordinate space, so they open right next to their trigger without any `offset` workaround.

Toasts don't need a scope: they show above native modals by default (`config.toast.fullWindow`).

A dialog in a scope covers the modal's content but not its native navigation header. On iOS, `fullWindow` on `Dialog.Portal` renders it above everything in the window instead (see [Dialog](../packages/react-native/src/components/dialog/dialog.md)). The same option exists on `Popover.Portal`, `Menu.Portal` and `Select.Portal`, but inside native modals those are positioned relative to the window while their trigger is measured relative to the modal, so prefer `PortalScope` for them.

```tsx
import { PortalScope, Select } from "heroui-native";

export default function FormSheetScreen() {
  return (
    <PortalScope>
      <View className="pt-24 px-5">
        <Select>{/* ... */}</Select>
      </View>
    </PortalScope>
  );
}
```

```tsx
<Modal visible={visible} onRequestClose={close}>
  <PortalScope>
    <ModalContent />
  </PortalScope>
</Modal>
```

With React Navigation 7 (and expo-router), you can scope every screen of a modal group at once with `screenLayout`:

```tsx
<Stack>
  <Stack.Screen name="index" />
  <Stack.Group
    screenOptions={{ presentation: "formSheet" }}
    screenLayout={({ children }) => <PortalScope>{children}</PortalScope>}
  >
    <Stack.Screen name="profile-sheet" />
    <Stack.Screen name="filters-sheet" />
  </Stack.Group>
</Stack>
```

## Custom hosts

You can render portals into your own host with `Portal` and `PortalHost`:

```tsx
import { Portal, PortalHost } from "heroui-native";
import { View, Text } from "react-native";

function AppLayout() {
  return (
    <View className="flex-1">
      <View className="flex-1 p-5">
        <Text>Main Content Area</Text>
        <CustomNotification />
      </View>

      {/* Fills its parent and lets touches through where nothing is rendered */}
      <PortalHost name="notification-host" />
    </View>
  );
}

function CustomNotification() {
  return (
    <Portal name="notification-portal" hostName="notification-host">
      <View className="absolute top-0 left-0 right-0 bg-blue-500 p-4">
        <Text>This notification appears at the top via Portal</Text>
      </View>
    </Portal>
  );
}
```

Component portals accept the same `hostName` prop, for example `<Dialog.Portal hostName="notification-host">`.

A portal whose host is not mounted renders nothing and logs a development warning that names the missing host.

## API Reference

### PortalHost

Target for portals. Fills its parent and passes touches through where no portal content is rendered.

| Prop | Type     | Note                                                                 |
|------|----------|----------------------------------------------------------------------|
| name | `string` | Host name that portals target. Defaults to the provider's default host |

### Portal

| Prop      | Type              | Note                                                                        |
|-----------|-------------------|-----------------------------------------------------------------------------|
| name      | `string`          | Optional label. Names do not need to be unique                              |
| hostName  | `string`          | Host to render into. Defaults to the nearest `PortalScope`, then the default host |
| children  | `React.ReactNode` | The content to render in the portal                                         |

### PortalScope

| Prop     | Type                   | Note                                                   |
|----------|------------------------|--------------------------------------------------------|
| children | `React.ReactNode`      | Content of the modal or screen                         |
| style    | `StyleProp<ViewStyle>` | Style of the scope's container (defaults to `flex: 1`) |

### HeroUINativeProvider `config.portalProvider`

| Value             | Behavior                                                                 |
|-------------------|--------------------------------------------------------------------------|
| `true` (default)  | Mounts react-native-teleport's `PortalProvider`                          |
| `false`           | Skips it; render your own `PortalProvider` above `HeroUINativeProvider`  |

## Migrating from v1

See [v2: Portal on react-native-teleport](./v2/portal.md) for what changed, why, and the migration steps.
