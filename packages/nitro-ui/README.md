# heroui-nitro: HeroUI × NitroUI

Early support for [NitroUI](https://nitro-ui.com) (Margelo): React rendering straight to UIKit and Android views, with no React Native.

Components are styled by the **same CSS as heroui-native** (`packages/react-native/src/styles/**`: theme variables, `color-mix` tokens, `@layer components` BEM classes). [Uniwind](https://uniwind.dev) compiles that CSS for NitroUI exactly as it does for React Native.

```
packages/nitro-ui              this package, heroui-nitro (TS source, like the nitro-ui-* packages)
├── styles.css                 @import '../react-native/src/styles/index.css' + @source './src'
├── src                        same layout as heroui-native's src/
│   ├── components/<name>/     <name>.tsx, .styles.ts, .types.ts, .constants.ts, index.ts
│   ├── helpers/               external/utils (cn, tv, registerFonts), internal (HeroText, types)
│   └── primitives/            usePress
├── modules/                   local Nitro modules (workspaces) behind the overlay components
│   ├── sheet                  heroui-nitro-sheet: native bottom sheets (BottomSheet)
│   ├── teleport               heroui-nitro-teleport: portals and a root host (Dialog, Popover, Select, Menu)
│   └── toast                  heroui-nitro-toast: native toast stack (Toast)
├── patches/                   NitroUI 0.3.0 patches: bundler/cli/harness, renderer, navigation, runtime (see PATCHES.md)
└── vendor/                    uniwind built from uni-stack/uniwind@nitro-ui (7afb2b52)
apps/nitro-ui                  create-nitro-ui example app (iOS + Android projects are app-owned)
```

The package, its modules and the app are workspaces of the repository's bun monorepo, next to `packages/react-native` (heroui-native) and `apps/react-native` (its Expo example).

## Run

Requirements: Bun ≥ 1.4, Xcode 27 (iOS), and JDK 17 + Android SDK 36 + NDK 29 (Android).

```sh
bun install                                    # from the repository root
bun run typecheck:nitro-ui
bun run nitro-ui start                         # dev server (press i / a)
bun run nitro-ui ios --device <simulator-udid>
bun run nitro-ui android --device <adb-serial>
```

## How a component is ported

1. Create `src/components/<name>/` with the same files as heroui-native (`<name>.tsx`, `.styles.ts`, `.types.ts`, `.constants.ts`, `index.ts`) and copy the `tv()` definitions into `<name>.styles.ts`. The BEM class names stay identical, so the CSS is shared.
2. Render `View` / `Text` from `nitro-ui-renderer` with `className`. The `uniwind/nitro-ui` bundler plugin swaps them for wrappers that resolve classes into NitroUI's `layout` and `style` props.
3. Replace React Native-only behaviour:
   - `Pressable` → `usePress` (a zero-duration `LongPressGestureRecognizer`, with a native `view.animate` scale)
   - Reanimated → `view.animate` / `animateSpring`
   - `StyleSheet` `borderCurve` → `style={{ cornerCurve: 'continuous' }}`
4. Slot text (labels, titles) uses the internal `HeroText` with no utility defaults. Tailwind utilities beat `@layer components`, so a default like `text-foreground` would override BEM colours.

## Status (verified on an iOS 27 simulator and an Android phone, light and dark)

| Component | Status |
| --- | --- |
| Button (all variants, sizes, icon-only, disabled, press scale) | ✅ |
| Chip (4 variants × 5 colors, 3 sizes) | ✅ |
| Card, Surface | ✅ (shadow applied natively in light mode) |
| Separator | ✅ (`hairlineWidth()` = 1 until NitroUI exposes the pixel ratio) |
| Text | ✅ |
| Alert, Avatar, CloseButton, LinkButton, ListGroup | ✅ (Avatar shows its fallback under the image: NitroUI's Image has no load events) |
| Spinner (sizes, colors, custom content, speed) | ✅ a frame loop sets the native rotation (`useRotationLoop`, like Reanimated's `withRepeat`); no exiting fade |
| Overlays (Dialog, Popover, Select, Menu, Toast, BottomSheet) | ⛔ needs a NitroUI portal/overlay API: see `nitro-ui-missing-api` / `nitro-ui-native-code` skills |
| Inputs (TextField, InputOTP, SearchField) | 🔜 `TextInput` exists; Uniwind's `focus:` variants are unsupported |
| Switch, ControlField, Label, Description | ✅ track color, thumb spring and press scale run as native `view.animate`/`animateSpring`; inside a ControlField the field takes the press |
| Checkbox | ✅ native press scale and indicator animations; the check reveals left to right with two synced translations (RN animates the stroke); `strokeWidth` picks the 2.5 or 1.5 icon |
| Radio, Slider, Tabs, Accordion | 🔜 gestures + `view.animate` |

## Known gaps (NitroUI 0.3.0 / Uniwind alpha)

- **Accessibility**: NitroUI views have no accessibility props yet.
- **Uniwind's NitroUI bridge drops**: `box-shadow`, per-corner radii, per-side borders and `fontFamily`. Responsive (`sm:`…) and RTL variants are inert because the host reports a 0×0 window and LTR.
- **Unreleased dependencies**: `uniwind` is vendored from its `nitro-ui` branch, and the bundler-plugin patches mirror the open [margelo/nitro-ui#927](https://github.com/margelo/nitro-ui/pull/927). Drop both once they ship.
- **Shared `tv` definitions**: these are copies for now. Moving heroui-native's `*.styles.ts` `StyleSheet` bits into separate files would let this package import them directly.
- **Later option**: the patched bundler resolves a `nitro-ui` export condition, so `heroui-native` could ship this build under its own name.
