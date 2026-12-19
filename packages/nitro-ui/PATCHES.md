# Patches and vendored code

Everything here is a temporary change to a third-party package. Before upgrading NitroUI or Uniwind,
go through this list: when the upstream version has a feature, drop that part of the patch and
switch our code to the upstream API if its name differs.

Patches live in `patches/` next to this file and are applied by `bun install` (bun reads `patchedDependencies` from the repository root `package.json` only, so the entries there point here).

## Checking an upgrade

1. Bump the versions in `package.json`, `modules/*/package.json` and `apps/nitro-ui/package.json`, and the `patchedDependencies` keys and patch file names in the root `package.json`.
2. Run `bun install`. A patch that no longer applies fails the install; that is usually the sign
   upstream changed or shipped that file.
3. For every row below whose status says "check on upgrade", look for the feature in the new release
   (changelog, the PR link, or the package source). If it's there, remove those hunks.
4. Typecheck (`bun run typecheck:nitro-ui`) and build both platforms.

## Editing a patch

```sh
# from the repository root
bun patch nitro-ui-renderer@0.3.0                     # prints the folder to edit
# edit files under node_modules/.bun/nitro-ui-renderer@0.3.0+…/node_modules/nitro-ui-renderer
# after changing a *.nitro.ts spec, regenerate its bindings from that folder:
node ../../../nitrogen@<version>/node_modules/nitrogen/bin/nitrogen.js
bun patch --commit 'node_modules/.bun/nitro-ui-renderer@0.3.0+…/node_modules/nitro-ui-renderer' --patches-dir packages/nitro-ui/patches
```

To remove one change, edit the package back to upstream in the same way and commit the patch. To
drop a whole patch, delete its file and its `patchedDependencies` entry.

## nitro-ui-renderer@0.3.0

| Change | Files | Why | Upstream | Remove when |
| --- | --- | --- | --- | --- |
| `TextInput` focus/blur/submit events, text color, placeholder and selection color, font, `textAlign`, `inputMode`, `enterKeyHint`, `autoCapitalize`, `autoCorrect`, `autoComplete` (HTML values; `one-time-code` → iOS `oneTimeCode` / Android `smsOTPCode`), `secureTextEntry`, `readOnly`, `maxLength`, `autoFocus`, deferred `focus()` | `src/specs/TextInput/TextInput.nitro.ts`, `src/components/TextInput/*`, `Sources/…/TextInput/*`, `android/…/HybridTextInput.kt`, `NativeTextInputView.kt`, TextInput nitrogen files | heroui's Input, TextField and InputOTP need focus state and theming; InputOTP needs SMS code autofill | API proposed in [#924](https://github.com/margelo/nitro-ui/pull/924) (draft, docs only). Our names match it | #924 ships. Then check whether its event names differ (we use `addOnFocusChangedListener` / `addOnSubmitEditingListener` natively and `onFocus` / `onBlur` / `onSubmitEditing` in JS) |
| `KeyboardAvoidingView`, `renderer.addLayoutListener()`, iOS keyboard inset tracking fix | `src/components/KeyboardAvoidingView.tsx`, `src/NitroRendererHostConfig.ts`, `src/index.ts`, `Sources/…/KeyboardInsets.swift` | Inputs above the keyboard | Copied as-is from [#984](https://github.com/margelo/nitro-ui/pull/984) (open) | #984 ships |
| Export `RendererContext`, `RootLayoutContext`, `ReactRoot` | `src/index.ts` | `heroui-nitro-sheet` renders the sheet content as its own React root (a portal), like List cells | [#894](https://github.com/margelo/nitro-ui/issues/894) (issue, open) | NitroUI exposes portal roots or custom-view layout |
| Android text measured in whole points | `android/…/TextMeasurement.kt` | The layout engine snapped a label's frame below its measured width, so the last word wrapped and was clipped (BottomSheet trigger label) | Not reported yet | Upstream fixes text measurement / frame rounding |
| `Animator.addCompletion(completion)` | `src/specs/Animations/Animator.nitro.ts`, `Sources/…/Animations/HybridAnimator.swift`, `android/…/HybridAnimator.kt`, Animator nitrogen files | Dialog removes its overlay when the content's exit animation ends (no timers). Named after `UIViewPropertyAnimator.addCompletion` | Not upstream | Animators report completion upstream |
| Android: a child that claims the touch (a scroll view starting to drag) wins over its ancestors' pan gestures | `android/…/NitroViewGroup.kt` | Scrolling a dialog's long content dragged the whole dialog (swipe to dismiss) on Android. iOS already behaves this way through UIKit | Not reported yet | Upstream arbitrates nested gestures on Android |
| Layout `width`/`height` (and min/max) accept `'auto'` as the automatic size | `src/LayoutPropSetters.ts` | heroui's `link-button.css` sets `height: auto`; the string threw "Invalid layout percentage" and blanked the LinkButton screen | Not reported yet | Upstream accepts `auto` lengths |
| A long press (`usePress`'s zero-duration press) cancels once the finger moves past `allowableMovement`, also while a scroll view scrolls under it. iOS: it recognizes beside the enclosing scroll view's pan; Android: movement is measured on screen, not in the (scrolling) view | `Sources/…/Gestures/GestureRecognizerDelegate.swift`, `HybridLongPressGestureRecognizer.swift`, `android/…/HybridLongPressGestureRecognizer.kt` | Dragging on a pressable row (the variant picker, any list of pressables) pressed it instead of scrolling: UIKit checks `allowableMovement` only before a long press begins, and a recognized press blocks the scroll view's pan. On Android the list scrolled but the row stayed pressed (scaled), as it moved with the finger | Not reported yet | Upstream presses cancel on movement on iOS |
| Android: an image view checks whether it's on screen when its size changes | `android/…/VisibleImageView.kt` | NitroUI sizes views itself (`ViewState.setFrame`), with no layout pass to reach `onGlobalLayout`, so an image attached at zero size never loaded (SearchField's icon stayed blank) | Not reported yet | Upstream re-checks image visibility after its own layout |
| List `pagingEnabled` and `onScroll` | `src/specs/ListView.nitro.ts`, `src/components/List/*`, `Sources/…/List/*`, `android/…/HybridListView.kt`, List nitrogen files | Example screens page between usage variants | Not upstream | List gets paging and scroll events |
| `AssetFonts` made public | `Sources/…/AssetFonts.swift`, `android/…/AssetFonts.kt` | nitro-ui-navigation's patched header title font loads the app's fonts | Not upstream | Navigation supports header fonts upstream |
| Android: splash screen no longer held by a stale layout flag | `android/…/ViewState.kt`, `android/…/HybridWindow.kt` | The splash screen stayed up forever when an image arrived while drawing was held | Not reported yet | Fixed upstream (check `HybridWindow.hasPendingLayout`) |

## nitro-ui-navigation@0.3.0

| Change | Why | Upstream | Remove when |
| --- | --- | --- | --- |
| Stack options `headerRightButton`, `headerTitleAlign`, `headerTitleFont`, `headerBackgroundColor`, `statusBarStyle`, `animation: 'slide_from_right'` (Android) | Header theme toggle, matching the React Native example's headers, status bar color per theme | Not upstream | Navigation supports these options |

Depends on the runtime patch (slide animations) and the public `AssetFonts` in the renderer patch.

## nitro-ui-runtime@0.3.0

| Change | Why | Remove when |
| --- | --- | --- |
| Android `nitro_slide_*` animation resources | Used by the navigation patch's `animation: 'slide_from_right'` | The navigation patch goes |

## nitro-ui-bundler, nitro-ui-cli, nitro-ui-harness @0.3.0

| Change | Why | Upstream | Remove when |
| --- | --- | --- | --- |
| Rolldown plugins from `app.json` (`bundler.plugins`), the `nitro-ui` resolve condition, `.css`/`.svg` in the Android Gradle inputs | Uniwind's NitroUI plugin (`uniwind/nitro-ui`) | Merged as [#927](https://github.com/margelo/nitro-ui/pull/927) on `main` after 0.3.0 | **Next release (0.3.1+)**: drop all three patches and check the `.css`/`.svg` Gradle inputs and the `nitro-ui` condition are included |

## Vendored packages

| Package | Where | Why | Remove when |
| --- | --- | --- | --- |
| `uniwind` built from the `nitro-ui` branch of [uni-stack/uniwind](https://github.com/uni-stack/uniwind/tree/nitro-ui), commit `7afb2b52` | `vendor/uniwind-1.14.0-nitro-ui.7afb2b52.tgz`, used by this package and `apps/nitro-ui` | npm `uniwind` (1.14.0) has no `uniwind/nitro-ui` entry point | A published `uniwind` includes `./nitro-ui`; switch both `package.json` files to that version and delete the tarball |

## Workarounds in our own code

Not patches, but tied to upstream issues. Remove them with the fix.

| Workaround | Where | Upstream |
| --- | --- | --- |
| `usePress` catches errors thrown from press callbacks | `src/primitives/use-press.ts` | [#925](https://github.com/margelo/nitro-ui/pull/925): a JS error thrown in a gesture callback corrupts memory on iOS |
| Sheet footer reads the page's bottom inset instead of its own controller's | `modules/sheet/src/NativeBottomSheet.tsx` (`SheetFooter`) | `useSafeAreaInsets()` in a sliding sheet counts the part below the window as unsafe (not reported) |
| Sheet prompts on-screen visibility checks when it slides in | `modules/sheet/android/…/SheetOverlay.kt` (`revealContent`) | Android `VisibleImageView` ignores `offsetTopAndBottom` moves (not reported) |
| Toast cards prompt on-screen visibility checks when their motion settles | `modules/toast/android/…/ToastCard.kt` (`motionSettled`), `ToastLayer.kt` | Android `VisibleImageView` ignores translation, scale and alpha animations, so a toast's icon stayed unloaded (not reported) |
