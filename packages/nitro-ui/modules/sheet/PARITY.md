# TrueSheet parity for NitroUI

Goal: a drop-in port of `@lodev09/react-native-true-sheet` **4.1.0** for NitroUI with the same
public API — component name, prop names, event payloads (`{ nativeEvent: … }`), ref methods,
static methods, `TrueSheetPeek`, `TrueSheetOverlay`, `TrueSheetProvider`/`useTrueSheet`, the
Reanimated variant and the navigator — so heroui-native's `BottomSheet` (and Select, Menu and
Popover's bottom-sheet presentation) port without API changes.

Names: `TrueSheet` → `NativeBottomSheet` (`TrueSheetProps`/`TrueSheetMethods` → `NativeBottomSheetProps`/`NativeBottomSheetMethods`),
`TrueSheetProvider`/`useTrueSheet` → `BottomSheetProvider`/`useBottomSheet`, `TrueSheetOverlay` → `<Portal hostName="root">` from heroui-nitro-teleport,
`TrueSheetPeek` → `BottomSheetPeek`. heroui-nitro re-exports `BottomSheetProvider` and `useBottomSheet`; the rows below use
TrueSheet's names for the features they track.

Layout: the content is an independent React root (a portal, like a List cell) rendered into the
sheet's own view. The sheet sets the root's width, and its height for fixed detents; for `auto`
the height stays automatic, so the layout engine (`NLSolve`) measures header + content + footer and
writes the frame back to the native content view (`setFrame`), which resizes the detent natively.
Detent maths follows TrueSheet's calculators: fractions of the screen height (+ the bottom inset on
Android), `auto` = measured content (+ the bottom inset on Android; UIKit adds it on iOS), grabber
drawn over the content. Needs `RendererContext`/`RootLayoutContext` exported (renderer patch, see
margelo/nitro-ui#894).

Native design (ported from TrueSheet's own): iOS presents a view controller with
`UISheetPresentationController`; Android puts a `CoordinatorLayout` with a `BottomSheetBehavior`
over the activity's content (no dialog window). The JS component's children stay in the app's
React tree and render into the sheet's own `ViewController`.

Legend: ✅ done · 🟡 partial · ⬜ todo · 🚫 not applicable to NitroUI (with the replacement)

## Phase 1 — spike (done)

| Feature | iOS | Android | Notes |
| --- | --- | --- | --- |
| Content in its own view controller, same React tree | ✅ | ✅ | `BottomSheetView` host + `BottomSheetContentView` |
| `present(index, animated)` / `resize(index)` / `dismiss(animated)` | ✅ | ✅ | Return `Promise<void>` (TrueSheet API; the Nitro skill asks for promises when native work completes later). Settling fixed in Phase 2 |
| Fractional `detents` (≤ 3 on Android) | ✅ | ✅ | |
| `grabber`, `cornerRadius`, `backgroundColor`, `dismissible` | ✅ | ✅ | |
| `onDidPresent`, `onDidDismiss`, `onDetentChange` | ✅ | ✅ | payload is a bare index; TrueSheet's `{ nativeEvent }` shape in Phase 2 |
| Drag down / tap outside / Back to dismiss | ✅ | ✅ | |

## Phase 2 — API surface and core behaviour

Verified on the iOS 27 simulator and a Samsung (Android 14) with the example's BottomSheet pages.

| Feature | iOS | Android | Notes |
| --- | --- | --- | --- |
| `TrueSheet` class component, `TrueSheetProps`, `TrueSheetMethods` (types ported from 4.1.0) | ✅ | ✅ | `useRef<TrueSheet>` and `TrueSheetMethods` both work |
| Event objects `{ nativeEvent: DetentInfoEventPayload }` (`index`, `position`, `detent`) | ✅ | ✅ | |
| Promises settle on completion, exactly once; pending ones settle on dismiss/unmount | ✅ | ✅ | `resize` resolves when the sheet settles |
| `detents`: `'auto'` (portal root measured by the layout engine), numbers, ≤ 3 | ✅ | ✅ | `'peek'` uses TrueSheet's 150-point fallback until Phase 3 |
| `initialDetentIndex`, `initialDetentAnimated`, `lazy` | 🟡 | 🟡 | implemented, not exercised by an example yet |
| `name` + static `present/resize/dismiss/dismissStack/dismissAll`, `TrueSheetProvider`, `useTrueSheet()` | ✅ | ✅ | statics are async like TrueSheet's |
| `dismiss()` closes the sheets above; `dismissStack()`; sheet-on-sheet | ✅ | ✅ | iOS 26+ tucks the lower sheet behind, as with TrueSheet |
| `dimmed`, `dimmedDetentIndex` (page usable below it) | ✅ | ✅ | |
| `dimColor`, `dimOpacity` | ⬜ | ✅ | iOS needs a custom dim view (system dim has a fixed color) |
| `dismissible={false}` + `onDismissAttempt` | ✅ | ✅ | Android: Back and outside taps |
| `draggable` | ✅ | ✅ | |
| `onMount`, `onWillPresent`, `onDidPresent`, `onWillDismiss`, `onDidDismiss`, `onDetentChange` | ✅ | ✅ | |
| `onDragBegin`, `onDragChange`, `onDragEnd`, `onPositionChange` (`realtime`) | ✅ | ✅ | per-frame callbacks are only set when a prop listens |
| `onBackPress` | n/a | ✅ | Android Back; return `true` to handle it |
| `maxContentHeight` | ✅ | ✅ | limits `auto` |
| `grabberOptions` | ⬜ | ⬜ | iOS's system grabber can't be styled: needs TrueSheet's own grabber view |
| `insetAdjustment`, `dismissThreshold` | ⬜ | ⬜ | |

## Phase 3 — content: header, footer, scrolling, keyboard

| Feature | Status | Notes |
| --- | --- | --- |
| `header`, `headerStyle`, `headerOptions.position` | ⬜ | style props become NitroUI `style`/`className` |
| `footer`, `footerStyle`, `footerOptions` (`position`, `avoidKeyboard`, `keyboardOffset`) | ⬜ | |
| `scrollableRef` + `scrollableOptions` (insets, keyboard offsets, `scrollingExpandsSheet`, scroll edge effects) | ⬜ | ref to a NitroUI `ScrollView`/`List` |
| Keyboard avoidance for content and footer | ⬜ | |
| `TrueSheetPeek` (`'peek'` detent up to its bottom edge) | ⬜ | |

## Phase 4 — stacking, focus and overlays

| Feature | Status | Notes |
| --- | --- | --- |
| `onWillFocus`, `onDidFocus`, `onWillBlur`, `onDidBlur` | ⬜ | when a sheet is covered/uncovered by another |
| `TrueSheetOverlay` (render above presented sheets) | ✅ | heroui-nitro-teleport's `root` portal host |
| Sheet over a native modal route (nitro-ui-navigation) | ⬜ | |

## Phase 5 — platform styling

| Feature | Status | Notes |
| --- | --- | --- |
| `backgroundBlur`, `dimBlur`, `detentBackgrounds`, `background`, `backgroundStyle` | ⬜ | blur on iOS |
| `presentation` (`page`/`form`), `maxContentWidth`, `placement`, `placementOffset` | ⬜ | iPad |
| `detached`, `detachedOffset`, `elevation` | ⬜ | |
| `foldOptions` | ⬜ | foldables |
| `accessibilityOptions` | ⬜ | |

## Phase 6 — integrations

| Feature | Status | Notes |
| --- | --- | --- |
| Reanimated variant (`ReanimatedTrueSheet`, provider, position hook) | 🚫 | NitroUI has no Reanimated; same names backed by per-frame native position callbacks |
| `createTrueSheetNavigator`, `useTrueSheetNavigation`, `TrueSheetActions` | ⬜ | on nitro-ui-navigation's React Navigation core |
