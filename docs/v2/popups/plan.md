# Popups: one foundation for Dialog, Popover, Menu, Select and SubMenu

> Status: built on branch `refactor/v2-popups` (2026-12-14), not committed. Checked on the iOS simulator only. See [Status](#status) for what is done, what was decided along the way and what is still open.

## Status

What changed for apps is in [../popups.md](../popups.md).

### Done

- The foundation: `src/primitives/popup` (store and phases, positioner, layer stack, keyboard source, parts) and `src/helpers/internal/popup` (shared styled trigger, portal, overlay, anchored content, dialog content with the swipe).
- Popover, Dialog, Menu, SubMenu and Select are built on it. `src/primitives/popover`, `dialog` and `sub-menu` are gone; `menu` and `select` keep their items and value only. The `use-popup-*` hooks, `use-relative-position` and `use-web-content-layout-sync` are removed.
- Tests: 26 for the positioner, 23 for the primitive (phases, reversal, dismissal, back button order, nesting, outside press in a stack), run in default and Strict Mode. The whole suite, `yarn lint`, `yarn typecheck` and `yarn prepare` pass.
- The example app is updated to the new API, with a "Nested Sub Menus" case (three sub-menus, one inside the other) in the Menu screen.
- Docs (2026-12-19): the API references next to the components (`dialog.md`, `popover.md`, `menu.md` with SubMenu, `select.md`), the five pages in `docs/v2/components`, and the popup rows of `docs/v2/data-attributes.md` and `docs/v2/render-prop.md` describe the current API.
- Root ref (2026-12-20): the ref of each root is its view with `open()`, `close()`, `toggle()` and `isOpen()`. The trigger's `open()` / `close()` are deprecated. No `subscribe` (there is `onOpenChange`) and no measurements on the ref. An `updatePosition()` for triggers that move while a popup is open was considered and left out.
- Found while writing the docs and fixed: a menu with `isDismissable={false}` closed on a press beside its cards while a sub-menu was open; internal props (`enterDefaults`, `exitDefaults`, `dimWhenNested`, `outsideClosesRoot`) were visible in public prop types; the animation and hook return types had no exported names (`PopoverOverlayAnimation`, `MenuTriggerAnimation`, `UseSelectReturn`…).

### Checked on the iOS simulator (iPhone 17, iOS 26.5)

- Popover: four placements with the arrow, the trigger's scale with `render={<Button />}`, outside press without an overlay.
- Dialog: centered, swipe to dismiss, a short swipe springs back, outside press, reopen.
- Menu: placement, 44 pt rows, three levels of stacked sub-menu cards; the header goes back one level, a press on a card behind goes back to that card, a press beside every card closes the menu, selecting an item closes the menu.
- Select: popover presentation with selection, dialog presentation with a focused search field and the keyboard up, bottom sheet.
- Screen-reader tree: triggers report `expanded`, cards behind the top one are absent.

- **Menu edge cases** (2026-12-20): checked once on a temporary example screen, removed afterwards. One tab per situation: screen edges (nine trigger positions), long lists, six nested levels, rows of a scroll view, the keyboard up, unusual content (long labels, disabled rows and sub-menus, rows that keep the menu open, a menu that is not dismissable, sub-menu cards without a first row or with their own), and content that changes while the menu is open (rows that load, rows added and removed, a menu and its sub-menu opened and closed from code). Each card stayed on screen, also above the keyboard. One bug came out of it and is fixed: a card could not grow after it opened, because the positioner limited it to its first height instead of to the room at its place (`maxHeight`), so new rows scrolled inside a card with free room around it. When several sub-menu cards have to shift up to fit at the bottom of the screen they end up at nearly the same place, so the cards behind are hidden; going back by the first row still works.

- **Customization** (2026-12-20): checked once on a temporary example screen, removed afterwards. One tab per component (Popover, Dialog, Menu, SubMenu, Select), 25 cases with 31 popups restyled and re-timed through the public API only: other hidden looks (a slide that follows the side, a turn, a drop, a rise from the bottom edge, an unfold), heavy springs, slow fades, no motion, overlay and card timed apart, dark and gradient surfaces, borders and corners per side, a full-screen dialog, custom looks on triggers, rows, indicators and the card behind, and the dialog and sheet presentations. Every one was opened on the iOS simulator in slow motion. Three things did not work and are fixed or documented: (1) a class that follows `data-side` (`data-[side=top]:rounded-b-none`) left every corner square after a flip, because the side changed while the hidden content was being placed and that change was transitioned; nothing transitions now until the content shows. (2) The layer that fades the rows of a card behind was always the default card color, so a dark menu turned grey behind its sub-menu card; it now takes the card's own background color and corners. (3) `flex-1` cannot stretch a dialog card (the swipe and keyboard wrappers sit between the portal and the card); `h-screen` does, and the Dialog reference says so.

- **Popover arrow** (2026-12-22): the arrow now has the content's color on a content with no border, and no stroke by default. Two causes were measured on a full-resolution screenshot (content 255, arrow fill 250-254 plus a grey outline): React Native on iOS paints an outer box shadow above child views when the view has no border layer of its own, so the shadow tinted the arrow; and the arrow had a 1 px stroke in the border color while the default content has no border. The content now takes a non-solid border style while it has no visible border (iOS only, `SHADOW_BELOW_CHILDREN` in `popup-anchored-content.tsx`), which makes React Native keep the shadow below child views; re-check it on React Native upgrades. Checked on a temporary example screen (removed afterwards) in the light and the dark theme. In the dark theme the content's faint edge highlight (an inset shadow) does not continue around the arrow.

- **Final review** (2026-12-22 and 23): three independent code reviews (the primitive, the styled layer, docs against code), an Android pass on a Release build (Pixel 10 Pro emulator) and an iOS regression pass, also in Hebrew (soft right-to-left). The reviews found defects on paths nobody had run; fixed, most with tests:
  - A popup's `root` was the outermost popup of any kind. A Menu inside a Dialog or a Popover closed that outer popup on an item press, on `Menu.Close` and on a press beside its sub-menu cards. A popup is now its own root unless it is a stacked card.
  - A popup stayed in `closing` for good when React destroyed and re-created its effects during the exit (a Suspense boundary or an Activity that hid the tree, Fast Refresh), and replayed its entrance when that happened while open.
  - An anchor that cannot be measured (no trigger rendered, an element given to `render` that does not pass `ref` on) left an invisible layer that took every press. The content now opens at the center of its layer, with a warning in development.
  - `maxHeight` / `maxWidth` could exceed the boundary when the anchor was outside it.
  - A popup that was closed but kept mounted (`forceMount`), or closing, still had an accessible "Dismiss" button and `aria-modal` content. Screen-reader focus now goes back to the trigger when the content is gone, not when the exit starts.
  - A presentation that changed from a sheet while open had no layer, so Android back skipped it.
  - A swipe-dismiss that a controlled parent refuses left the dialog off screen under a layer that took every press, and the next close had no exit.
  - Select never scrolled to its selected item (the item asked before the list had its ref). The list does it now, once the content is placed.
  - The dialog presentation did not limit its card's height: a long list ran off both ends of the screen and did not scroll. The card and the gesture root now shrink into the portal, and the portals keep at least the safe area above and below (`padding-block: max(…)`, replaced by a padding class).
  - A partial `insets` object zeroed the sides it left out.
  - A popup opened from inside another one (a sub-menu card) ignored that popup's `hostName` and `fullWindow`; it inherits them now.
  - The arrow used physical `left` / `right` keys, which React Native swaps under app-wide RTL; the wrapper's layout origin was read once and went stale in RTL when its width changed (it is read from layout offsets on every pass now).
  - Docs: wrong type names (`MenuRootAnimation`, `SelectRootAnimation`), `forceMount` on `Menu.ItemIndicator`, the Select controlled example, `data-pressed` on `Dialog.Trigger`, `render` on `SubMenu.Content` (now in its type), missing exports (`SelectOption`, `SubMenuTriggerIndicatorIconProps`, `UseSubMenuReturn`).
  - One fix of this pass was itself wrong and was replaced before it shipped: capping the Select and Menu dialog content to the safe area also shrank content meant to fill the screen (the example's variant picker).
  - Checked on devices after the fixes: iOS (Select scrolls to its selected item; a 30-row dialog Menu stays in the safe area and scrolls; the full-screen picker; the long-content and text-input dialogs; arrows, a menu and three stacked cards in Hebrew) and Android (three stacked cards, back closing one card at a time, an item press closing the whole menu, Select as popover, dialog above the keyboard and sheet, the arrow popover).

- **Anchored popups inside a native modal** (2026-12-23): a popover opened from a `PortalScope` in a `formSheet` screen opened on top of its trigger, off by the offset of the portal's call site (the screen's padding). What a portal teleports is measured where it was written until the native side reports the move, which comes after the first layout; in the modal the positioner had already measured the layer by then and nothing measured again. The positioner now measures the host (a view that fills each `PortalHost`, `getPortalHostNode`), which is never teleported. Measuring the host made the first positioner pass possible one step earlier than before, and that pass ran before the layer's ref was set (a parent's ref comes after its children's layout effects). The wrapper's origin could not be told then, the content was placed away by the call site's offset, and the next pass corrected it as a visible slide from the trigger's top left. The first pass now waits for the layer, as it did before, and the wrapper's origin is always read against the layer's own rectangle, which is in the same space as the wrapper's. Checked on iOS, with slow animations: the popover and the select grow from under their trigger in their native modal screens, popovers on an ordinary screen grow from the trigger's side, three stacked menu cards are unchanged. Not checked on Android.

### Decided while building

- **`presentation` typing (open question 1)**: set on the root only (decided 2026-12-19, after comparing five shapes). `Content` has one set of props: the popover's directly, the dialog's in `dialogProps` and the sheet's in `bottomSheetProps`, each typed exactly. `presentation` on `Content` stays as a deprecated prop that does nothing, so existing screens compile. Reasons: one place for the value, exact types, styling props stay on the part they style, and switching presentation by screen size is a one-prop change (this also answers open question 7).
- **Sub-menu header (open question 2)**: `SubMenu.Content` repeats the trigger's children as its first row. `header` replaces it, `null` removes it.
- **`isDismissable` (open question 3)**: one prop, which also stops the dialog swipe.
- **Risk 1 held**: content teleported into a host is measured correctly in a layout effect on its first mount (default host, iOS).
- **Risk 3**: with `render`, the trigger passes its class and `data-open` to the rendered element, which animates itself; a Motion trigger is used only without `render`. So a `Button` keeps its own press scale.
- **A measured rectangle follows a running transition** (found on the device: an update loop when a sub-menu card opened). The wrapper's layout origin is read once, before it is moved, and a card that overlaps its anchor keeps the anchor it measured when it opened.
- **A sub-menu card enters in two steps and grows only in height** (2026-12-20, from slow-motion recordings; the simulator's Slow Animations slows Reanimated's CSS transitions too). What was wrong, in order: (1) the menu behind stepped back a frame before the card showed: it is now told when the card starts to show (its phase becomes `open`), and the fade of its rows is a transition. (2) A version with no fade (the card appeared whole at `scale-95`) read as no animation at all. (3) With a plain fade the entrance still looked rough and the exit did not: on the way in, the rows behind are at full strength while the card is half-transparent, so `Delete` showed through `Copy Link`; on the way out they are already faded. And the card grew uniformly from 0.9, so its first row sat about 10 px off the trigger row it covers and the label showed twice. Now: the card (surface and first row) turns solid in 60 ms, its other rows fade in on it (150 ms after 40 ms, `sub-menu__rows`), and only its height scales (`scale-y-90`), so the first row stays on the trigger row. The exit is the user's values: the card shrinks for 150 ms, stays solid for the first 100 ms and fades over the next 100 ms. In Slow Animations an exit is cut short: the unmount timer runs in real time.
- **The fade of a card behind another** is a layer of the card's own color over its rows, not the card's opacity: with opacity the cards showed through each other.
- **The outside-press fill is not reachable with VoiceOver**: it sits beside modal content, which hides its siblings. VoiceOver users close with the escape gesture or a close button; the label serves Android.
- **Dialog and the keyboard**: the content moves up by the larger of half the overlap and what clears the keyboard, never above the safe area, so content that an app already aligned to the top does not move twice.

### Not done

- **Android**: the core flows were run on an emulator (see the final review). Not run there: the swipe to dismiss, popovers at every placement, TalkBack, the optional keyboard package, and anything on a physical device.
- **Baseline recordings**: no before/after e2e run was recorded before the change, and the numbers of phase 0 (commits and item renders per open) were not taken, so the "less work on open" claim is not measured.
- **Keyboard on a device**: on the iOS simulator, dialogs whose input takes focus as they open move up and stay clear of the keyboard (the text-input dialog, the searchable dialog select, the task showcase's dialogs in a custom portal host), and a dialog is centered again once the keyboard is down. The example app no longer wraps any dialog in a keyboard-avoiding view. A menu opened while an input has focus keeps the keyboard up and fits, with its sub-menu cards, above it. Not checked: a dialog too tall for the space above the keyboard, and the optional keyboard package on Android.
- **Reopen during a close, and rotation**: covered by unit tests of the phases; not watched frame by frame on a device.
- **VoiceOver and TalkBack passes**, the largest font size, a `PortalScope` inside a native modal, `fullWindow` (also the inheritance added in the final review), app-wide RTL (`I18nManager.forceRTL`; soft RTL was checked) and the web.
- **Review findings left open**: the dialog's keyboard math works in window coordinates, not the layer's (it can be off in an Android window that resizes for the keyboard, or in a page sheet), and its rest position can be read during its own keyboard transition; both are plausible and were not reproduced. `SubMenu.Content` uses the default insets, not its menu's. The positioner hook and the keyboard module have no unit tests. In a Release build the example strings added on this branch show as message ids until the Lingui catalogs are extracted.
- **`fullWindow` wording in the references**: the Portal rows and the "Native Modal" notes still say a popup with `fullWindow` is positioned relative to the window and can open away from its trigger. The new positioner measures the trigger relative to the popup's layer, which may have removed that limit; it is not checked, so the text is unchanged.
- **`useSubMenu` is the same function as `useMenu`**: both return the state of the nearest popup, so `useSubMenu()` outside a `SubMenu` returns the menu's state instead of failing.
- **Scroll shadow** in the built-in scroll area, **screen-reader focus** on open and close on a real device, and **frame-by-frame keyboard following** (interactive dismissal).
- **Motion values** (open question 6) are first choices: content from `scale-90` with a 300 ms spring, trigger `scale-95`, card behind `scale-95`. They were not tuned by eye beyond screenshots.

## Summary

Dialog, Popover, Menu and Select are four copies of one idea: a trigger opens content in a layer above the app. Today each copy has its own state, measuring, positioning, enter and exit, and dismissal. This plan replaces the copies with one popup foundation and rebuilds the four components (and SubMenu) on it.

What an app gets from it:

1. **Sub-menus stack as cards, to any depth.** A sub-menu opens as a new card over the menu; the menu behind scales down and dims. Today one level is possible.
2. **Popups stay on screen and above the keyboard.** Anchored content flips to the other side, shifts along the edge and limits its height to the space that is left. Dialogs center in the space above the keyboard. Today none of this exists.
3. **Trigger and content move together.** A Menu or Popover trigger scales down and holds while the popup is open, a Select trigger highlights, and the content grows from the trigger's position. A close can be reversed by reopening.
4. **One set of presentations.** Popover, Menu and Select all take `popover`, `dialog` and `bottom-sheet`, set once.
5. **Dismissal works without an `Overlay` part**: outside tap, Android back, the accessibility escape gesture.
6. **Less work on open**: fewer commits before the content shows and no re-render of every item while the popup is measured (to be measured against today, see [Verification](#verification)).

## Decisions taken (2026-12-14)

| Topic                                 | Decision                                                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public API                            | May be reshaped freely. Breaking changes are documented in `docs/v2`.                                                                                 |
| Future components                     | The foundation must be able to carry a long-press context menu and a combobox later. Tooltip is not a goal.                                           |
| Layout presets in `animation`         | Dropped for popups (`entering={ZoomIn}`, a `Keyframe`). Enter and exit are transitions between state classes, timed by `animation`.                   |
| Platforms                             | iOS and Android. react-native-web keeps working, with no web-specific polish.                                                                         |
| Trigger motion                        | Scales down as the content appears, holds while open, springs back on close.                                                                          |
| Trigger motion, default               | Scale on Menu and Popover. Select highlights and does not scale (changed after the UX review: it is a form field, often full width). Dialog has none. |
| Sub-menu model                        | Stacked cards (as on iOS 14 to 18), not replace-in-place (iOS 26).                                                                                    |
| Dismissal                             | Owned by the foundation. `Overlay` becomes visual and optional.                                                                                       |
| Keyboard source                       | `react-native-keyboard-controller` when the app has it installed (optional package), React Native's `Keyboard` events otherwise.                      |
| Popup opened while the keyboard is up | The keyboard stays; the popup fits in the space above it.                                                                                             |
| Presentations                         | The same three for Popover, Menu and Select. Bottom sheet stays the native TrueSheet.                                                                 |
| Process                               | This plan first, then the build.                                                                                                                      |

## Today

### One component written four times

- `src/primitives/popover/popover.tsx` (411 lines), the first 436 lines of `src/primitives/menu/menu.tsx` and the popover half of `src/primitives/select/select.tsx` are the same file. A diff shows only the role, the display names and Menu's sub-menu slot.
- The styled layer repeats Root, Portal, Overlay, ContentBackground, the anchored content (with its two render paths), the bottom-sheet content and Close in Popover, Menu and Select.
- The dialog content with its swipe is written in `components/dialog/dialog.tsx` and again in `components/select/select.tsx`.
- Closing is three calls (`onOpenChange(false)`, `setTriggerPosition(null)`, `setContentLayout(null)`) repeated about six times per primitive. The styled `Close` parts make only the first call.

### Enter and exit

- Three engines: a CSS transition on `data-ready` for the anchored entrance, a Reanimated layout animation on unmount for the anchored exit, and layout animations plus a `progress` shared value for the dialog.
- The exit runs on unmount, so reopening during a close cannot reverse it (from reading the code, not tested on a device).
- A custom `entering` preset switches to a second render path that mounts the children twice: a hidden copy to measure and the visible one.
- Opening takes several commits. The trigger is measured with an async callback; the content mounts off-screen (`top: window height`, `opacity: 0`), reports its layout, is moved, reports again, and only then `isReady` is inferred from `contentLayout.y < screenHeight` (`components/popover/popover.tsx`).
- The content scales from its own center, with a slide of at most 12 px toward the trigger. It does not grow from the trigger.

### Positioning (`helpers/internal/hooks/use-relative-position.ts`)

- No flip. A `bottom` placement without room is clamped upward and covers its trigger.
- `top` and `bottom` placements get no `maxHeight`, so tall content can leave the top of the screen (the shape of issue #451).
- The trigger is measured again only on open and when the window size changes. Anything else that moves it leaves the content behind (issue #489 was one case).
- The position is computed against the window. The keyboard is not part of it.

### Keyboard

Nothing in the popup code reads the keyboard (issue #320 reported a Menu covered by it). The only use is `Keyboard.dismiss()` when a dialog is swiped away. The example screens wrap dialog content in `KeyboardAvoidingView` by hand.

### Sub-menu

- An in-place expansion inside the menu card: the root grows over its trigger row to a height computed from the measured trigger and content, and the menu behind scales to 0.98.
- The Menu root holds one `openSubMenuId`. A sub-menu inside a sub-menu would take that slot and close its parent, so only one level works.
- The expansion is not checked against the screen edges.

### Smaller findings

- The root context holds the measurements and is a new object on every render, so every `Menu.Item` and `Select.Item` re-renders on each measure step of an open.
- `Select.Trigger` measures itself on every layout, opened or not.
- Each popup registers its own Android back handler when its content mounts, and the handler always consumes the press. A force-mounted, closed popup would swallow back presses (from reading the code).
- `usePopoverAnimation` and `useMenuAnimation` return `progress` and `isDragging` shared values that nothing sets: only the dialog content drives them.
- `usePopover`, `useMenu` and `useSelect` return the whole root context, internals included (`setTriggerPosition`, `contentLayout`…).
- Names differ: Dialog has `disabled` on its trigger and `isCloseOnPress` on its overlay; the others have `isDisabled` and `closeOnPress`.
- `presentation` is written twice, on the root and on the content, with an error in development when they differ.

## The foundation

One internal primitive, `src/primitives/popup`, with the shared styled pieces next to the other internal helpers. It is not exported from the package: apps keep using Dialog, Popover, Menu and Select.

```
src/primitives/popup/
  popup.store.ts      state of one popup, on the signal store
  popup.layers.ts     stack of open layers per portal host
  popup.position.ts   positioner: a pure function
  popup.keyboard.ts   keyboard frame from the optional package or React Native
  popup.tsx           parts: Root, Trigger, Portal, Overlay, Content, Close
src/helpers/internal/popup/
  shared styled Root, Portal, Overlay, anchored content, dialog content, sheet content
```

### 1. Popup store

One store per root, built on `helpers/internal/store` (the store the Accordion uses).

| Signal          | Meaning                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| `isOpen`        | Controlled or uncontrolled (`useControllableSignal`)                                                            |
| `phase`         | `closed`, `opening`, `open`, `closing`                                                                          |
| `anchorRect`    | The trigger (or a custom anchor) in the layer's coordinates                                                     |
| `contentSize`   | Measured size of the content                                                                                    |
| `position`      | Output of the positioner: `x`, `y`, `side`, `align`, available width and height, transform origin, arrow offset |
| `hasNestedOpen` | A layer opened from this one is on top                                                                          |

The context value never changes, and each part subscribes to what it reads. An item reads only `close`, so measuring no longer re-renders items. Closing is one `close()` everywhere.

### 2. Phases: enter and exit as class changes

```
closed ──open──▶ opening ──placed──▶ open ──close──▶ closing ──exit time passed──▶ closed
                    ▲                                    │
                    └──────────────── reopen ────────────┘
```

- `opening`: the content mounts with `data-open="false"` (its hidden look) and is measured and placed in a layout effect of the same commit. The next commit sets `data-open="true"` and the CSS transition runs. On the New Architecture, which v2 already requires, measuring in a layout effect is synchronous. This replaces the off-screen first render and the `isReady` inference.
- `closing`: `data-open` goes back to `"false"`, the transition runs in reverse, and the content unmounts when the exit time has passed. Reopening before that sets `data-open="true"` again and the transition turns around from where it is.
- Reanimated 4.8 reports the end of CSS animations but not of CSS transitions (checked in its source), so the unmount uses a timer set to the resolved exit time (settle time plus delay), which the motion helpers already compute. If JavaScript is busy the unmount is late, but the content is already invisible.
- With motion off (`animation={false}`, `'disable-all'`, Reduce Motion) there is no timer: the content mounts placed and unmounts at once.
- Data attributes: trigger, overlay and content carry `data-open`. The content also carries `data-side` and `data-align` (the resolved ones, after a flip) and `data-nested-open`. `data-ready` and `data-sub-menu-open` are replaced by `data-open` and `data-nested-open`.
- `animation` keeps its v2 shape: a timing for both directions, `entering` and `exiting` as timings for one direction, per-property keys (`opacity`, `transform`), `false`. The only removal is passing a preset to `entering` or `exiting`.

### 3. Positioner

A pure function, tested without React Native. The steps follow Floating UI's order (`offset`, `flip`, `shift`, `size`, `arrow`):

| Step   | What it does                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------------------------------- |
| offset | `offset` away from the anchor, `alignOffset` along it                                                                  |
| flip   | No room on the requested side: use the opposite side if the content fits there, else the side with more room           |
| shift  | Slide along the edge to stay inside the boundary (what `avoidCollisions` does today)                                   |
| size   | Return the available width and height, applied as `maxWidth` and `maxHeight`, so long content scrolls inside the popup |
| origin | Transform origin on the content's edge at the anchor, so the content grows from its trigger                            |
| arrow  | Offset of `Popover.Arrow` along the edge, pointing at the anchor's center                                              |

The boundary is the layer's rectangle minus safe area, minus `insets`, minus the part the keyboard covers. The anchor is measured relative to the layer, not the window, so a `PortalScope` inside a native modal needs no special case.

The anchor is measured when the popup opens and again when the window size, the keyboard frame or the content size changes.

### 4. Keyboard

- Source: `KeyboardEvents` from `react-native-keyboard-controller` when the package is installed, loaded like the other packages in `src/optional`; React Native's `Keyboard` events otherwise. Both give the keyboard's end frame and the duration of its animation. `KeyboardEvents` is a module-level emitter, not part of `KeyboardProvider`'s context; whether it fires on both platforms when the app has not mounted the provider is a phase 0 check.
- The positioner subtracts the overlap between the keyboard frame and the layer, not the keyboard height, so an Android window that already resizes for the keyboard is not counted twice.
- Anchored content: the position is computed for the keyboard's end frame and the move is a transition with the keyboard's duration. The content flips above the keyboard or shrinks and scrolls.
- Dialog presentation: the layer is padded by the overlap, so the content centers in the space that is left, with the available height as its `maxHeight`.
- Later step, only where the app has `KeyboardProvider`: follow the keyboard frame by frame (interactive dismissal) with the package's shared values.

### 5. Layer stack and dismissal

- Every open popup is a layer on a stack kept per portal host.
- Only the top layer reacts to Android back and to the accessibility escape gesture. One `BackHandler` subscription exists while the stack is not empty, in place of one per popup.
- Each layer has a transparent pressable fill under its content. A tap on it closes the layer, so no `Overlay` part is needed for dismissal. `isDismissable={false}` on the root turns off outside tap, back and escape together.
- `Overlay` is visual: a dim color or a blur. It is optional in every presentation.
- A layer under another one gets `data-nested-open="true"`. The same mechanism serves a sub-menu card over a menu, a Select opened inside a Dialog and a Dialog over a Dialog.

### 6. Trigger

- The trigger carries `data-open` (it does today). Menu, Popover and Select triggers become Motion parts with an open look in CSS that holds while the popup is open. For Menu and Popover it is a scale down. For Select it is a highlight (border or background) with no scale: a Select trigger is a form field, often the full width of the screen, and at 0.96 its edges would move about 7 px on a 350 px field, out of line with the fields around it and with content sized by `width="trigger"`. Dialog's trigger has no default open look. An app changes or removes the look with a class (`data-[open=true]:scale-100`) or `animation={false}`.
- `getBoundingClientRect()` includes transforms in React Native 0.88 (checked in its source), so a scaled trigger measures smaller. The anchor is taken from the rectangle's center and the untransformed size, which a scale around the center does not change.
- Seams for later, not built now: `openOn="longPress"` and an `anchor` other than the trigger (a ref or a rectangle) for the context menu; a non-modal mode without the pressable fill for the combobox.

### 7. Presentations

| Presentation   | Layer content                       | Dismissal                  | Positioner            |
| -------------- | ----------------------------------- | -------------------------- | --------------------- |
| `popover`      | Anchored card                       | Foundation                 | Yes                   |
| `dialog`       | Centered card, swipe to dismiss     | Foundation, plus the swipe | Keyboard padding only |
| `bottom-sheet` | Native TrueSheet, rendered in place | The sheet (native)         | No                    |

Popover, Menu and Select take all three. Dialog is the `dialog` presentation with its own parts (Title, Description). The swipe stays a gesture worklet: it is finger-driven motion. When a swipe ends with the content off screen, the phase goes straight to `closed` with no second exit.

## Sub-menu as stacked cards

```
┌──────────────────┐
│ New Space        │   parent card: data-nested-open="true",
│┌────────────────────┐   scaled down and dimmed
││ ⌄ Focus            │   header: the trigger row; tap to go back
││ Zen Mode           │
││ Reader Mode      › │   opens a third card the same way
││ Lock Tab           │
│└────────────────────┘
│ Task List        │
└──────────────────┘
```

- `SubMenu.Content` is a layer like any other. Its anchor is the trigger row, with a placement that puts the card's header over that row. The card then goes through the same positioner, so a sub-menu near the bottom of the screen shifts up and long ones scroll.
- The card renders through the menu's portal, next to the parent card and not inside it, so the parent can scale and dim without affecting it. Its React tree stays inside the menu, so `Menu.Group` selection and the app's context still reach its items.
- Going back: a tap on the header or on the visible part of the parent card closes the top card. A tap outside every card closes the whole menu. Android back closes one card at a time.
- Depth is not limited: each `SubMenu` inside a `SubMenu.Content` pushes another card. A card two levels down scales further than one level down; the part computes that from its depth, up to a limit so a deep stack stays readable.
- Selecting an item closes the whole stack unless `shouldCloseOnSelect` says otherwise, as today.
- Gone with the in-place expansion: measured heights in React state, the root's height, margin and padding transitions, `SubMenu.Background`, and the dimming of items outside the open sub-menu.

## UX and accessibility requirements

Added after a review of the plan against iOS and Android conventions (2026-12-14). These are requirements of the foundation, not options.

### Touch

- **A closing layer lets touches through.** In the `closing` phase the whole layer, the pressable fill included, takes no touches. Otherwise the tap that follows a close is swallowed for the length of the exit (the kind of problem issue #187 reported).
- **Items respond as soon as the content is placed**, not when the entrance ends.
- **Rows are at least 44 pt tall.** A one-line `Menu.Item` or `SubMenu.Trigger` is 40 pt today (8 + 24 + 8); iOS asks for 44 pt and Android for 48 dp. `Select.Item` is 48 pt already.
- **`isDismissable={false}` also turns off the swipe** of the dialog presentation, so one prop makes a popup that only its own buttons close.

### Limited space

- **Menu and Select content scroll on their own.** A `maxHeight` does not make a React Native view scroll, and neither component has a scroll area today. The content's list area becomes scrollable when the positioner limits its height, with `keyboardShouldPersistTaps="handled"` (a tap on an item while the keyboard is up selects it instead of only closing the keyboard) and a scroll shadow to show there is more. Content that brings its own list (`FlatList`) keeps working as now.
- **Select opens with the selected item in view.**
- **A minimum height before shrinking.** When neither side leaves room for about three rows, the content may cover its trigger instead of becoming a sliver.

### Screen readers

- Popover, Menu and Select triggers report `aria-expanded`. Today only `SubMenu.Trigger` does.
- On open, screen-reader focus moves into the content. On close it returns to the trigger. Nothing does either today.
- The content is modal for VoiceOver and TalkBack: what is behind it cannot be reached. Today the content sets `aria-modal`, which React Native applies on iOS only.
- The pressable fill is a button with a label that the app can translate.
- In a sub-menu stack, the cards behind the top one are hidden from screen readers, and the header row is read once, as the control that goes back.

## API after the change

```tsx
<Menu presentation="popover">
  <Menu.Trigger render={<Button variant="secondary" />}>Editor</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay /> {/* optional: visual only */}
    <Menu.Content placement="bottom" width={240}>
      <Menu.Item>
        <Menu.ItemTitle>New Space</Menu.ItemTitle>
      </Menu.Item>
      <SubMenu>
        <SubMenu.Trigger textValue="Focus">
          <SubMenu.TriggerIndicator />
          <Menu.ItemTitle>Focus</Menu.ItemTitle>
        </SubMenu.Trigger>
        <SubMenu.Content>
          <Menu.Item>
            <Menu.ItemTitle>Zen Mode</Menu.ItemTitle>
          </Menu.Item>
          <SubMenu>{/* any depth */}</SubMenu>
        </SubMenu.Content>
      </SubMenu>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

The anatomy stays (Trigger, Portal, Overlay, Content, Close), so most screens change little. What changes is listed in the audit.

## Audit: every setting today and what happens to it

Defaults are the ones in the code, not the ones in the comments.

### Root

| Today                                                                                                     | v2                                                                                                   | Note                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`, `isDefaultOpen`, `onOpenChange`                                                                 | Kept                                                                                                 |                                                                                                                                                                                                                                                            |
| `isDisabled` (Popover, Menu, Select)                                                                      | Kept, added to Dialog                                                                                |                                                                                                                                                                                                                                                            |
| `presentation` on Root, default `'popover'`                                                               | Kept, the only place                                                                                 | Popover and Menu gain `'dialog'`                                                                                                                                                                                                                           |
| `presentation` on Content (must match Root)                                                               | Removed                                                                                              | See [open question 1](#open-questions)                                                                                                                                                                                                                     |
| `animation="disable-all"`                                                                                 | Kept                                                                                                 |                                                                                                                                                                                                                                                            |
| None                                                                                                      | New: `isDismissable`, default `true`                                                                 | Outside tap, Android back, accessibility escape and the dialog swipe. A user asked for exactly this on Discord: today it takes `isCloseOnPress={false}` on the overlay plus `isSwipeable={false}` on the content, and Android back still closes the dialog |
| `usePopover` / `useMenu` / `useSelect` / `useDialog` return the root context                              | Simplified: `isOpen`, `open()`, `close()`, `toggle()` and the component's own state (Select's value) | Measurements and setters stop being public                                                                                                                                                                                                                 |
| `usePopoverAnimation`, `useMenuAnimation`                                                                 | Removed                                                                                              | Their values are never set today                                                                                                                                                                                                                           |
| `useDialogAnimation`, `useSelectAnimation` (`progress`, `isDragging`, `isGestureReleaseAnimationRunning`) | Kept as the swipe's state in the dialog presentation, one hook shape for every component             | Decided in the Dialog phase                                                                                                                                                                                                                                |

### Trigger

| Today                             | v2                                                                   | Note                                                                    |
| --------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `isDisabled` (Dialog: `disabled`) | `isDisabled` everywhere                                              |                                                                         |
| `data-open`, `data-disabled`      | Kept                                                                 |                                                                         |
| Ref `open()` / `close()`          | Kept                                                                 |                                                                         |
| No motion                         | New: open look in CSS that holds while open, and an `animation` prop | Menu and Popover: scale down. Select: highlight, no scale. Dialog: none |
| Select measures on every layout   | Measures on open only                                                |                                                                         |

### Portal

| Today                                       | v2                          | Note                                                                             |
| ------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------- |
| `hostName`, `fullWindow`, `className`       | Kept                        |                                                                                  |
| `forceMount` on Portal, Overlay and Content | One `forceMount`, on Portal | Keeps the content mounted while closed; the back handler no longer depends on it |

### Overlay

| Today                                                                                  | v2                                        | Note                   |
| -------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------- |
| Needed for outside-tap dismissal                                                       | Optional, visual only                     |                        |
| `closeOnPress` (Dialog: `isCloseOnPress`), default `true`                              | Removed, replaced by Root `isDismissable` |                        |
| `animation`: timing, `entering` / `exiting` as timing or preset; 200 ms in, 150 ms out | Timing only                               | Fades with `data-open` |
| Dialog: `variant` (`'blur'` in the glass theme), `blurViewProps`                       | Kept                                      |                        |
| Opacity follows the swipe in the dialog presentation                                   | Kept                                      |                        |

### Content, popover presentation

| Today                                                                                | v2                                                                                 | Note                                                        |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `placement`, default `'bottom'`                                                      | Kept                                                                               | Becomes the preferred side; the resolved one is `data-side` |
| `align` (primitive `'start'`, styled `'center'`)                                     | Kept, styled default `'center'`                                                    |                                                             |
| `offset` (Popover and Menu 9, Select 8), `alignOffset` (0)                           | Kept                                                                               |                                                             |
| `avoidCollisions`, default `true`: clamps to the screen                              | Kept, now flip, shift and size                                                     | `false` places the content exactly as asked                 |
| `insets`, default 12 plus the safe area                                              | Kept                                                                               | The keyboard is added by the foundation                     |
| `width`: `'content-fit'` (default), `'trigger'`, `'full'`, number                    | Kept                                                                               |                                                             |
| `disablePositioningStyle`                                                            | Kept                                                                               | See [open question 4](#open-questions)                      |
| `background`                                                                         | Kept                                                                               |                                                             |
| `animation`: timing, per-property timing, `entering` / `exiting` as timing or preset | Presets removed                                                                    |                                                             |
| Entrance from `scale-97`, `opacity: 0`, 200 ms `ease-out`; exit 150 ms               | `data-open` classes; the start scale is tuned ([open question 6](#open-questions)) | `data-[ready=false]:` classes become `data-[open=false]:`   |
| Slide toward the trigger, at most 12 px                                              | Removed                                                                            | Growing from the trigger replaces it                        |
| Hidden second copy for a custom `entering`                                           | Removed                                                                            |                                                             |
| `Popover.Arrow`: `placement` prop or the content's                                   | Follows the resolved side                                                          | Its size, fill and stroke props stay                        |

### Content, dialog presentation (Dialog, Select; new in Popover and Menu)

| Today                                                                               | v2                                                                    | Note                         |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------- |
| `isSwipeable`, default `true`                                                       | Kept                                                                  |                              |
| `animation`: from 0.96, 200 ms `ease-out` in, 150 ms `ease-in` out, presets allowed | Same values as `data-open` classes; presets removed                   |                              |
| Release spring 420 ms, no bounce, with the finger's speed                           | Kept                                                                  |                              |
| `background`                                                                        | Kept                                                                  |                              |
| Select: `classNames` and `styles` slots                                             | Kept                                                                  | Reviewed in the Select phase |
| No keyboard handling                                                                | New: centers above the keyboard, `maxHeight` from the available space |                              |

### Content, bottom-sheet presentation

| Today                                                 | v2   | Note                                                                 |
| ----------------------------------------------------- | ---- | -------------------------------------------------------------------- |
| Every `BottomSheet` prop, `contentContainerClassName` | Kept | Where they are written depends on [open question 1](#open-questions) |
| Renders in place, no overlay                          | Kept |                                                                      |

### Close

| Today                               | v2   | Note                    |
| ----------------------------------- | ---- | ----------------------- |
| `CloseButton` that closes the popup | Kept | Calls the one `close()` |

### SubMenu

| Today                                                                                   | v2                                           | Note                                         |
| --------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| `isOpen`, `isDefaultOpen`, `onOpenChange`, `isDisabled`                                 | Kept                                         |                                              |
| Root `animation`: height, margins, padding (spring 355 ms, bounce 0.06)                 | Removed                                      | Nothing expands in place                     |
| Root `className` open margins and padding                                               | Removed                                      | The card's look is `SubMenu.Content`'s class |
| Root `background`, `SubMenu.Background`                                                 | Moved to `SubMenu.Content` `background`      | Same as `Menu.Content`                       |
| Trigger `textValue`, `isDisabled`, `animation`, press state                             | Kept                                         |                                              |
| Trigger dims while another sub-menu is open                                             | Removed                                      | The parent card dims as a whole              |
| `SubMenu.TriggerIndicator`: chevron turns 90° (spring 395 ms, bounce -0.1), `iconProps` | Kept                                         |                                              |
| Content `animation`: opacity 150 ms                                                     | The card's enter and exit timing             |                                              |
| Menu content behind: `scale-98`, no shadow (spring 420 ms)                              | `data-nested-open` look, stronger by default | Value tuned on a device                      |
| One level only                                                                          | Any depth                                    |                                              |
| Throws inside a `bottom-sheet` Menu                                                     | Unchanged for now                            | See [open question 5](#open-questions)       |

## Build order

Each phase ends with the component verified on iOS and Android and its page in `docs/v2/components` updated.

| Phase                     | Work                                                                                                                                                                      | Why here                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 0. Spike                  | Check the assumptions in [Risks](#risks-to-check-first) on a temporary example screen. Record today's numbers (commits and item renders per open, frames to first paint). | A wrong assumption changes the design, so it is checked before anything is built on it. |
| 1. Foundation and Popover | Store, phases, positioner with unit tests, layer stack, keyboard as a boundary input. Popover on top: the fewest parts of its own.                                        | Proves the foundation on the simplest component.                                        |
| 2. Menu and SubMenu       | Menu on the foundation, trigger scale, stacked sub-menu cards.                                                                                                            | The largest visible change.                                                             |
| 3. Select                 | Three presentations from the foundation; the trigger's open highlight; the search field with the keyboard open.                                                           | The hardest keyboard case that exists today.                                            |
| 4. Dialog                 | Dialog on the foundation, the dialog presentation for Popover and Menu, a popup inside a dialog.                                                                          | Removes the second copy of the swipe code.                                              |
| 5. Cleanup                | Delete the old primitives' shared code and the `use-popup-*` hooks, write the "what changed" page, add it to `docs/v2/index.md`.                                          |                                                                                         |

Packages built on heroui-native that use these components or their hooks have to migrate with this change.

## Verification

- Unit tests: the positioner as a table of cases (each side, flip, shift, size, RTL, keyboard overlap, anchor larger than the boundary), the phase machine (reopen during close, motion off), the layer stack (back closes the top layer only).
- Devices: before and after on the iOS simulator and the Android emulator for every example of the four components, frame by frame for open, close and reopen-during-close.
- Numbers against today, taken in phase 0: React commits from press to visible content, renders of `Menu.Item` during an open with 30 items, frames from press to first paint.
- Screen readers: one pass with VoiceOver and one with TalkBack per component: focus moves in on open and back on close, nothing behind the popup is reachable, the escape gesture closes it.
- Touch: a tap on the app right after a close lands on the first try; every row is at least 44 pt tall; the largest system font size does not clip a menu.
- Cases that must work: popup inside a `PortalScope` (native modal), `fullWindow`, RTL, rotation while open, Reduce Motion, a Select opened from a focused form, a search field inside a Select, a long list near the bottom of the screen, three levels of sub-menu, a Select inside a Dialog.
- Web: each component still opens and is placed correctly in react-native-web.

## Risks to check first

1. **Measuring teleported content in a layout effect.** react-native-teleport 1.3 sizes a portal from its host and continues Fabric measurements from the host's position (read in its source). Not yet checked: whether the first mount already has the host's size (issue #553 was a first-frame size problem in a neighbouring layer), in the default host, in a `PortalScope` and with `fullWindow`, on both platforms.
2. **Unmount by timer.** No transition-end event exists, so the timer and the transition can disagree by a frame. Check a close under a busy JS thread.
3. **Trigger scale with `render={<Button />}`.** Button has its own press scale on the same transform. The open look and the pressed look must not fight, and the classes of the part win over the rendered element's.
4. **Anchor of a scaled trigger.** The center-and-size rule assumes no scaled ancestor. Check inside a scaled parent, and fall back to measuring before the scale applies.
5. **Keyboard on Android.** Resizing windows and edge-to-edge windows report different frames. The overlap rule should cover both, to be confirmed on the emulator with and without the optional package, and with the package installed but no `KeyboardProvider` mounted.
6. **Sub-menu cards outside the parent card.** Order, shadows and the glass theme's blur when cards stack. How the header repeats the trigger row (see [open question 2](#open-questions)).
7. **Web.** `useWebContentLayoutSync` exists because the old flow depended on `onLayout` reporting a move. The new flow does not, so it should become unnecessary; confirm before removing.

## Open questions

1. **Where the props of a presentation are typed.** With `presentation` only on the root, `Content` cannot narrow its props by it. Proposed: `Content` takes the anchored props directly and the sheet's props stay as they are; props that do not apply to the active presentation are ignored, with a warning in development. Alternative: keep `presentation` on `Content` only and let the root read it, which keeps strict types but needs the portal to work before the content has mounted.
2. **The sub-menu card's header.** Proposed: `SubMenu.Content` repeats the trigger's children as its first row, so the card lines up with the row it came from without extra markup. Alternative: an explicit `SubMenu.Header` part.
3. **One `isDismissable` or separate switches** for outside tap and Android back. Proposed: one prop; `onOpenChange` already lets an app veto a close in controlled mode.
4. **`disablePositioningStyle`.** Kept in the audit because nothing forces its removal. If no app needs to place anchored content by hand, removing it would simplify the content part.
5. **Sub-menus in the `dialog` and `bottom-sheet` presentations.** Stacked cards fit a popover. In a sheet the natural model is replacing the list. Proposed: popover only in this work, as today.
6. **Default values of the new motion**: the trigger's hold scale, the parent card's scale and dim, and the entrance's start scale. At today's 0.97 the origin at the trigger cannot be seen, so growing from the trigger needs a smaller start (around 0.9) with a spring. Proposed: tune on a device in phases 1 and 2, starting from 0.9.

Raised by the UX review (2026-12-14):

7. **Presentation by screen size.** On a phone, a popover with rich content is usually better as a sheet; on a tablet the popover is right. Proposed: let `presentation` change with the window width without remounting the popup, and document the pattern. Not a new API in this work unless wanted.
8. **Confirmation dialogs.** A dialog that asks for a decision should not close on an outside tap or a swipe; platform alerts never do. Proposed: no new prop; the Dialog docs show `isDismissable={false}` for confirmations.
9. **Press, slide, release.** On iOS a menu item can be chosen in one gesture: press the trigger, slide onto an item, lift. Proposed: not in this work, but the foundation keeps the items' rectangles available so it can be added to Menu later.
