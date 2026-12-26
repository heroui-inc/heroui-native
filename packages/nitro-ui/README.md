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
├── cli/                       `bunx heroui-nitro init`, which adds the renderer patch to an app
└── patches/                   NitroUI 0.7.0 patches: renderer, navigation, runtime (see PATCHES.md)
apps/nitro-ui                  create-nitro-ui example app (iOS + Android projects are app-owned)
```

The package, its modules and the app are workspaces of the repository's bun monorepo, next to `packages/react-native` (heroui-native) and `apps/react-native` (its Expo example).

## Install in an app

The components need features NitroUI doesn't have yet, so the package ships a patch for `nitro-ui-renderer`. From the folder of an app on NitroUI 0.7.0:

```sh
bun add heroui-nitro@alpha heroui-nitro-sheet@alpha heroui-nitro-teleport@alpha heroui-nitro-toast@alpha uniwind@alpha tailwindcss
bunx heroui-nitro init
```

The three native modules must be in the app's own `dependencies`, because NitroUI looks for native code only there. Import `heroui-nitro/styles` in the app's CSS after Tailwind and Uniwind.

`init` copies the patch to `patches/heroui-nitro/`, adds it to `patchedDependencies` in `package.json` (the workspace root's, in a monorepo) and runs `bun install`. Then rebuild the app, because the patch changes native code, and commit the patch, `package.json` and `bun.lock`. Run it again after updating `heroui-nitro` or NitroUI. If the app already patches `nitro-ui-renderer`, it changes nothing and asks you to merge the two by hand.

Without the patch the app doesn't build, and the error shows this command.

## Run

Requirements: Bun ≥ 1.4, Xcode 27 (iOS), and JDK 17 + Android SDK 36 + NDK 29 (Android).

```sh
bun install                                    # from the repository root
bun run typecheck:nitro-ui
bun run nitro-ui start                         # dev server (press i / a)
bun run nitro-ui ios --device <simulator-udid>
bun run nitro-ui android --device <adb-serial>
```

## Tests

```sh
bun run test:nitro-ui                          # Node 22.12 or newer
```

The tests in `__tests__` run on Vitest with [nitro-ui-testing-library](https://github.com/callstack/nitro-ui-testing-library). They tap, type and read text through the components' real JS, and `className` resolves through Uniwind to the real theme (`vitest.config.ts`). Import `render` from `__tests__/setup/render`, not from the library: it adds the root portal that overlays need.

Every test runs twice, as iOS and as Android (`process.env.TEST_PLATFORM`). Run one with `bun run test --project android`.

What `__tests__/setup` fakes: a view's frame is the size its `layout` gives it in points, or 120 × 40; animations finish at once; portals render where they are declared; and the sheet, teleport and toast native modules are small stand-ins. `drag` and `pressDown` from `setup/render` cover what the library's `userEvent` can't, and `nativeState` reads the scale, translation, rotation, color and opacity a component set on a native view. Real layout, motion and native behaviour (sheet and toast gestures, blur) still need a device.

A new export needs a test: `coverage.test.ts` fails when no test mentions it.

## How a component is ported

1. Create `src/components/<name>/` with the same files as heroui-native (`<name>.tsx`, `.styles.ts`, `.types.ts`, `.constants.ts`, `index.ts`) and copy the `tv()` definitions into `<name>.styles.ts`. The BEM class names stay identical, so the CSS is shared.
2. Render `View` / `Text` from `nitro-ui-renderer` with `className`. The `uniwind/nitro-ui` bundler plugin swaps them for wrappers that resolve classes into NitroUI's `layout` and `style` props.
3. Replace React Native-only behaviour:
   - `Pressable` → `usePress` (a zero-duration `LongPressGestureRecognizer`, with a native `view.animate` scale)
   - Reanimated → `view.animate` / `animateSpring`
   - `StyleSheet` `borderCurve` → `style={{ cornerCurve: 'continuous' }}`
4. Slot text (labels, titles) uses the internal `HeroText` with no utility defaults. Tailwind utilities beat `@layer components`, so a default like `text-foreground` would override BEM colours.
5. Parts render through the `Render.View` / `Render.Text` / `Render.Image` / `Render.Pressable` hosts (`src/primitives/render.tsx`), which gives them heroui-native v2's `render` prop (there is no `asChild`). Without `render` a host renders its element. With an element, the part's props are merged into it: handlers both run, `className` is joined, and `style` and `layout` are combined. With a function, it gets the props and the part's state (`isOpen`, `isPressed`…). The part keeps its children.

## Release

`bun run pack:nitro-ui <folder>` writes the four npm packages, with heroui-native's theme copied into `heroui-nitro`. The "Release NitroUI" workflow does this too and publishes them. All four share one version, so bump them together.

## Status (verified on an iOS 27 simulator and an Android phone, light and dark)

| Component | Status |
| --- | --- |
| Button (all variants, sizes, icon-only, disabled, press scale) | ✅ |
| Chip (4 variants × 5 colors, 3 sizes) | ✅ |
| Card, Surface | ✅ |
| Separator | ✅ (`hairlineWidth()` = 1 until NitroUI exposes the pixel ratio) |
| Text | ✅ |
| Alert, Avatar, CloseButton, LinkButton, ListGroup | ✅ (Avatar shows its fallback under the image: NitroUI's Image has no load events) |
| Spinner (sizes, colors, custom content, speed) | ✅ a frame loop sets the native rotation (`useRotationLoop`, like Reanimated's `withRepeat`); no exiting fade |
| Dialog, Toast, BottomSheet | ✅ on the `heroui-nitro-teleport`, `-toast` and `-sheet` modules |
| Popover (placement, align, width, Arrow, controlled) | ✅ on the full-window `root` portal; placed from the trigger's window frame with heroui-native's rules plus a flip to the opposite side when the requested one is too small and the opposite has more room (heroui-native only clamps), then clamped into the window. Its height is capped to the roomier side above or below the trigger (heroui-native leaves this to the app), so in landscape it opens beside the trigger instead of covering it. Content that can be taller needs a `ScrollView` with `layout={{ flex: 0, flexShrink: 1 }}`: NitroUI's default `flex: 1` collapses it in a content-sized popover. Fades, scales and slides in from the trigger; Arrow is a clipped rotated square; no bottom-sheet presentation |
| Menu (items, labels, groups with single/multiple selection, indicators, danger variant) | ✅ built on Popover with `menu__*` classes; items fade a highlight layer in and scale on press (NitroUI can't animate a background colour); no bottom-sheet presentation |
| SubMenu (trigger, rotating indicator, one open at a time) | ✅ NitroUI has no z-order, so the open sub-menu is redrawn as a panel in the root portal over the row and the items below. Tapping the menu around it closes the sub-menu, tapping outside closes the menu, and Back closes the sub-menu first. It fades in rather than growing in place (no layout animations) |
| ScrollShadow (vertical/horizontal, visibility, color, size, isEnabled) | ✅ wraps a NitroUI `ScrollView` whose single child is its `ScrollViewContent` (measured for the content size, since NitroUI has no `onContentSizeChange`); the gradients are native `linear-gradient` backgrounds with eased alpha stops and let touches through (`isUserInteractionEnabled={false}`); horizontal content needs a `minWidth` (see Horizontal scroll content); `List` children get only the start shadow, its content size isn't readable; no `LinearGradientComponent` |
| Select (single/multiple, field or `render` trigger, popover and dialog presentations) | ✅ the popover presentation is built on Popover with `select__*` classes; the dialog presentation is centered by the portal (heroui-native's `classNames.wrapper` goes on `Select.Portal`) and fades and scales in; no bottom-sheet presentation, no swipe-to-dismiss on the dialog |
| PressableFeedback (Highlight, Ripple, Scale, `render`) | ✅ the scale, highlight fade and ripple run as native `view.animate`. The ripple grows from the centre, not from the touch point, because NitroUI gestures report no location. It is a plain circle with no radial gradient. A `render` element must take press props (`onPress`, `isDisabled`, `pressScale`), as a Button does. The default highlight and ripple color is the theme's `--color-foreground` (heroui-native hardcodes zinc-300 on dark and zinc-700 on light) |
| GlassView (`useIsGlassTheme`) | ✅ Android verified; the iOS blur path is untested. iOS: NitroUI's native `BlurView` (`intensity` 0-100 scaled to its 0-1, `tint` is a `BackgroundBlur` style name) under the children, since BlurView hosts none; Android: the opaque `fallbackColor` token alpha-composited over `--background`, as in heroui-native; `fallbackColor` is a token name string; not yet mounted by other components' theme backgrounds (no ThemeBackground port) |
| Inputs (Input, TextField, TextArea, InputGroup, InputOTP, SearchField) | ✅ Uniwind's `focus:` variants are unsupported, so Input tracks focus in state and applies the focus border itself. Android verified: typing, focus border, password reveal, disabled, invalid, multiline, prefix/suffix (with a Select prefix), OTP slots, caret, completion and validation, search clear button. On Android the cursor jumps to the start when a password is revealed. In the example the keyboard covers the InputOTP slots, as it does in the heroui-native example |
| Switch, ControlField, Label, Description | ✅ track color, thumb spring and press scale run as native `view.animate`/`animateSpring`; inside a ControlField the field takes the press |
| Checkbox | ✅ native press scale and indicator animations; the check reveals left to right with two synced translations (RN animates the stroke); `strokeWidth` picks the 2.5 or 1.5 icon |
| Tabs (primary/secondary, ScrollView, Separator, function children) | ✅ the indicator springs FLIP-style (jumps to the new trigger's frame, then animates translation and scale back to identity); no `scrollAlign` (NitroUI's ScrollView has no `scrollTo`); no glass list background |
| Radio, RadioGroup | ✅ |
| Accordion (default/surface, single/multiple, custom indicator) | ✅ chevron springs natively, content fades in and out; no layout spring (NitroUI has no layout animations, so items below move at once) |
| Slider (single, range, vertical, formatted output) | ✅ thumbs drag with a native pan, knob scale springs; no tap-on-track (NitroUI gestures report no touch location) |

## Known gaps (NitroUI 0.7.0 / Uniwind alpha)

- **Accessibility**: NitroUI views have no accessibility props yet.
- **Uniwind's NitroUI bridge drops**: `box-shadow`, per-corner radii, per-side borders and `fontFamily`. Components apply the theme's `--surface-shadow`, `--field-shadow` and `--overlay-shadow` natively in light and dark (`useThemeShadow` parses them into NitroUI's `boxShadow`); every color comes from the theme. The exception is the Toast shadow, which the native toast module still draws in black. Responsive (`sm:`…) and RTL variants are inert because the host reports a 0×0 window and LTR.
- **Horizontal scroll content**: NitroUI 0.7 lays out with Lynx Starlight by default, which sizes `ScrollViewContent` to the viewport. Tabs.ScrollView measures its triggers and sets the row's `minWidth` so it can scroll sideways.
- **Overlay z-order**: Uniwind drops `zIndex` (warnings from `accordion__trigger`, `popover__arrow`) and `pointerEvents` (from `menu__item--is-outside-sub-menu-on-open`; the press is disabled in code instead), so later siblings draw on top: put `Popover.Close` / `Dialog.Close` last.
- **Nested vertical scrolling (Android)**: a vertical `ScrollView` inside a vertical `List` never gets the drag, the parent intercepts it first, and `isNestedScrollingEnabled` doesn't help. NitroUI's List also can't turn its scrolling off (RN's `scrollEnabled={false}`), so the ScrollShadow example shows its two demos on one page instead of in the variant pager.
- **Touch location**: NitroUI's gesture recognizers report translation and velocity only, so Slider can't jump to a tapped point on the track.
- **New SVG assets need a native build**: SVGs are compiled into the app at build time, so a newly added `.svg` shows nothing until the app is rebuilt (dev server reloads aren't enough).
- **RTL**: NitroUI has no layout direction yet, so an RTL locale still lays out LTR.
- **Prerelease dependency**: `uniwind` is `1.15.0-alpha.0` (npm `alpha` tag), the first release with `uniwind/nitro-ui`.
- **Shared `tv` definitions**: these are copies for now. Moving heroui-native's `*.styles.ts` `StyleSheet` bits into separate files would let this package import them directly.
- **Later option**: the NitroUI bundler resolves a `nitro-ui` export condition (upstream since 0.4.0), so `heroui-native` could ship this build under its own name.
