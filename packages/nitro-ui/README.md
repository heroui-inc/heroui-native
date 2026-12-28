# heroui-nitro

[HeroUI Native](https://github.com/heroui-inc/heroui-native) components for [NitroUI](https://nitro-ui.com), which renders React straight to UIKit and Android views, with no React Native. They share HeroUI Native's theme and class names, compiled by [Uniwind](https://uniwind.dev).

> **Alpha.** The API can change between releases, and some features are [missing](#known-limitations). It works with **NitroUI 0.8.0** only.

## Requirements

- An app on NitroUI 0.8.0
- [Bun](https://bun.sh) 1.4 or newer
- Xcode 27 for iOS; JDK 17, Android SDK 36 and NDK 29 for Android

## Install

No app yet? Create one:

```sh
bunx create-nitro-ui@0.8.0 MyApp
cd MyApp
```

### 1. Add the packages

```sh
bun add heroui-nitro@alpha heroui-nitro-sheet@alpha heroui-nitro-teleport@alpha heroui-nitro-toast@alpha uniwind@alpha tailwindcss
```

`heroui-nitro-sheet`, `-teleport` and `-toast` hold native code. They must be in your app's own `dependencies`, because NitroUI looks for native code only there.

### 2. Patch NitroUI

```sh
bunx heroui-nitro init
```

The components need a few features NitroUI doesn't have yet, so we ship a patch for `nitro-ui-renderer`. `init` copies it to `patches/heroui-nitro/`, adds it to `patchedDependencies` in `package.json` (the root one in a monorepo) and runs `bun install`. Commit all three: the patch, `package.json` and `bun.lock`.

### 3. Turn on Uniwind

Add its plugin to `app.json`:

```json
{
  "name": "MyApp",
  "bundler": {
    "plugins": [
      ["uniwind/nitro-ui", { "cssEntryFile": "./src/global.css", "dtsFile": "./src/uniwind-types.d.ts" }]
    ]
  }
}
```

Create `src/global.css`, with the imports in this order:

```css
@import 'tailwindcss';
@import 'uniwind';
@import 'heroui-nitro/styles';
```

### 4. Add the providers

Import the CSS and wrap your app in `src/App.tsx`. Dialog, Popover, Menu and Select need `PortalProvider`; toasts need `ToastProvider`.

```tsx
import './global.css'
import { Button, PortalProvider, ToastProvider, useToast } from 'heroui-nitro'
import { View } from 'nitro-ui-renderer'

function Home() {
  const { toast } = useToast()

  return (
    <View className="flex-1 items-center justify-center bg-background">
      <Button onPress={() => toast.show({ variant: 'success', label: 'It works' })}>Press me</Button>
    </View>
  )
}

export function App() {
  return (
    <PortalProvider>
      <ToastProvider>
        <Home />
      </ToastProvider>
    </PortalProvider>
  )
}
```

### 5. Build the app

The patch and the three modules are native code, so a reload isn't enough.

```sh
bun run start                              # keep it running
bun run ios --device <simulator-udid>      # in a second terminal
bun run android --device <adb-serial>
```

## Updating

After updating `heroui-nitro`, run `bunx heroui-nitro init` again and rebuild the app. Update the four `heroui-nitro` packages together, and stay on the NitroUI version listed above.

## Components

| | |
| --- | --- |
| Buttons | Button, CloseButton, LinkButton, PressableFeedback |
| Forms | Checkbox, ControlField, Description, FieldError, Input, InputGroup, InputOTP, Label, Radio, RadioGroup, SearchField, Select, Slider, Switch, TextArea, TextField |
| Overlays | BottomSheet, Dialog, Menu, Popover, SubMenu, Toast |
| Navigation | Accordion, ListGroup, Tabs |
| Display | Alert, Avatar, Card, Chip, GlassView, ScrollShadow, Separator, Skeleton, SkeletonGroup, Spinner, Surface, TagGroup, Text |

### Differences from heroui-native

- **`render` instead of `asChild`:** `<Dialog.Trigger render={<Button />}>Open</Dialog.Trigger>`.
- **No `zIndex` in NitroUI:** later siblings draw on top, so put `Dialog.Close` and `Popover.Close` last.
- **Popover, Menu and Select** have no bottom-sheet presentation.

## Known limitations

- **Accessibility:** NitroUI views have no accessibility props yet, so screen readers can't read the components properly.
- **RTL:** NitroUI always lays out left to right.
- **Styles Uniwind ignores on NitroUI:** `box-shadow`, separate corner radii, single-side borders, `fontFamily`, `zIndex`, and breakpoints such as `sm:`. The components apply their theme shadows themselves.
- **Android:** a vertical `ScrollView` inside a vertical `List` doesn't scroll.
- **SVG files:** a newly added `.svg` shows only after a native rebuild.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| The build says `RendererContext` is not exported by `nitro-ui-renderer` | The patch is missing. Run `bunx heroui-nitro init`, then rebuild |
| `init` says another NitroUI version is installed | Set every `nitro-ui-*` package and `nitro-links` to 0.8.0, then run it again |
| `init` says your app already patches `nitro-ui-renderer` | Merge our patch from `node_modules/heroui-nitro/patches` into yours by hand |

## Contributing

See [CONTRIBUTING.md](https://github.com/heroui-inc/heroui-native/blob/main/packages/nitro-ui/CONTRIBUTING.md).

## License

Apache 2.0
