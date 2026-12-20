# Popups: one foundation for Dialog, Popover, Menu, Select and SubMenu

> Work in progress. Checked on the iOS simulator; Android, screen readers and the web are still to be checked (see the [plan](./popups/plan.md#status)).

API references: [Dialog](../../src/components/dialog/dialog.md), [Popover](../../src/components/popover/popover.md), [Menu and SubMenu](../../src/components/menu/menu.md), [Select](../../src/components/select/select.md). Per component: [Dialog](./components/dialog.md), [Popover](./components/popover.md), [Menu](./components/menu.md), [SubMenu](./components/sub-menu.md), [Select](./components/select.md).

Dialog, Popover, Menu, Select and SubMenu are built on one internal popup primitive in v2. It owns the open state, the enter and exit, the placement, the keyboard and the dismissal for all of them.

Plan and design notes: [popups/plan.md](./popups/plan.md).

## What changed

- **Sub-menus open as stacked cards**, to any depth. A sub-menu card opens over the menu with its first row over the trigger row. The menu behind steps back: smaller, with its rows faded. A press on the card's first row goes back one level, a press on a card behind goes back to that card, and a press beside every card closes the menu (unless the menu is not dismissable).
- **Dismissal belongs to the popup, not to the overlay.** Every popup closes on an outside press, the Android back button and the accessibility escape gesture, with or without an `Overlay`. `isDismissable={false}` on the root turns all of them off, and the swipe of the dialog presentation with them. A bottom sheet is dismissed natively and does not follow it.
- **`Overlay` is visual only.** It dims or blurs; presses go through it. It no longer takes `onPress`, `closeOnPress` / `isCloseOnPress` or `render`.
- **Anchored content stays on screen.** It flips to the other side of the trigger when there is no room, shifts along the edge, and limits its height to the room that is left. With too little room on both sides it covers its trigger.
- **Popups avoid the keyboard.** Anchored content is placed in the space above the keyboard. Content in the dialog presentation moves up to stay clear of it and limits its height (`avoidKeyboard={false}` turns that off: on `Dialog.Content`, or in `dialogProps` for the others). `react-native-keyboard-controller` is used when the app has it installed, so on Android the popup starts moving with the keyboard; it is not required.
- **Enter and exit are class changes.** Content carries `data-open`. Its hidden look is `data-[open=false]:`, its open look `data-[open=true]:`, and it transitions between them. The overlay fades with it, on a view around the overlay. A close can be reversed by reopening. `animation` times it: `{ duration, easing }` or `{ duration, bounce }`, per property, and `entering` / `exiting` for one direction.
- **Content grows from its trigger**: its transform origin is the trigger's position, and it starts at `scale-90`.
- **The trigger shows that its popup is open.** Menu and Popover triggers scale down and hold (`data-[open=true]:scale-100` keeps them still). The Select trigger is highlighted and does not scale. Triggers report `aria-expanded`.
- **Menu and Select content scroll on their own** when their height is limited, and Select opens with the selected item in view. The list clips only at its top and bottom, so a row with a negative horizontal margin still reaches the card's edges. `isScrollable={false}` is for content that brings its own list.
- **One set of presentations, set in one place.** Popover, Menu and Select all take `popover`, `dialog` and `bottom-sheet`. `presentation` is set on the root only. `Content` has one set of props: those of the popover presentation directly (`placement`, `align`, `width`…), and those that only the other two take in `dialogProps` (`isSwipeable`, `avoidKeyboard`; Select's `classNames` and `styles`) and `bottomSheetProps` (the sheet's own props). Each group is typed exactly. Changing the root's `presentation`, for example by screen width, is enough to switch: the same `Content` carries the props of each.
- **New data attributes** on content: `data-open`, `data-side` (the side it ended on, after a flip), `data-align`, `data-nested-open` (a popup opened from it is on top).
- **Rows are at least 44 pt tall** in Menu and SubMenu.
- **Control through the root's ref.** The ref of `Dialog`, `Popover`, `Menu`, `Select` and `SubMenu` is its view with `open()`, `close()`, `toggle()` and `isOpen()`, to control a popup from outside its tree without holding its open state. The `open()` and `close()` on a trigger's ref still work and are deprecated.
- **Hooks.** `usePopover`, `useMenu`, `useSelect`, `useDialog` and `useSubMenu` return `isOpen`, `onOpenChange`, `open()`, `close()`, `toggle()`, `presentation`, `isDisabled`, `side` and `align` (`useSelect` adds `value`, `onValueChange`, `selectionMode`). `usePopoverAnimation`, `useMenuAnimation`, `useSelectAnimation` and `useDialogAnimation` return the swipe of the dialog presentation: `progress` rests at `1` (it was `0` before the first open), moves toward `2` as the content is swiped away and toward `0` as it is dragged up. It does not follow the entrance and the exit.

## Why

The four components were copies of one idea. The same root, trigger, portal, overlay and content were written three or four times, so a fix or a feature had to be made in each copy, and some never were:

- Nothing read the keyboard, so a menu could open under it.
- Content was clamped to the screen but never flipped, and tall content could leave the screen.
- The exit ran when the content unmounted, so it could not be reversed, and a custom entrance mounted the content twice.
- A sub-menu expanded inside the menu card, one level deep.
- Outside-press dismissal existed only if the app rendered an `Overlay`.

## What improved

- A popup opens in fewer steps: the content is measured and placed before it is painted, in place of an off-screen first render.
- Measuring no longer re-renders every item of a menu or select: parts subscribe to what they read.
- One Android back handler serves all open popups, and only the last opened one reacts.
- A press right after a close reaches the app: a closing popup takes no touches.

## Migration

| v1 / earlier v2                                                                                         | Now                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `<X.Overlay closeOnPress={false} />`, `<Dialog.Overlay isCloseOnPress={false} />`                       | `isDismissable={false}` on the root                                                                                               |
| `<Dialog.Content isSwipeable={false}>` to make a dialog undismissable                                   | `isDismissable={false}` on `Dialog` (also stops outside press and Android back)                                                   |
| `<X.Overlay onPress={…} />`                                                                             | Removed: use `onOpenChange` on the root                                                                                           |
| `<X.Overlay render={…} />`                                                                              | Removed: the overlay is a view, not a pressable                                                                                   |
| `presentation` on both the root and `Content`                                                           | On the root only. On `Content` it is deprecated and does nothing                                                                  |
| Dialog props on `Content` (`<Select.Content presentation="dialog" isSwipeable={false} classNames={…}>`) | `<Select.Content dialogProps={{ isSwipeable: false, classNames: … }}>`. `classNames.content` can be the content's own `className` |
| Sheet props on `Content` (`<Menu.Content presentation="bottom-sheet" detents={…}>`)                     | `<Menu.Content bottomSheetProps={{ detents: … }}>`                                                                                |
| `<Dialog.Trigger disabled>`                                                                             | `<Dialog.Trigger isDisabled>`                                                                                                     |
| `forceMount` on `Overlay` and `Content`                                                                 | `forceMount` on `Portal`                                                                                                          |
| `animation={{ entering: ZoomIn }}`, a `Keyframe` (content, overlay)                                     | A timing (`entering: { duration: 300, bounce: 0.2 }`) and `data-[open=false]:` classes for the look                               |
| `data-[ready=false]:scale-90`                                                                           | `data-[open=false]:scale-90`                                                                                                      |
| `data-[sub-menu-open=true]:` on `Menu.Content`                                                          | `data-[nested-open=true]:`                                                                                                        |
| `SubMenu` `animation` (height, margins, padding), open margins and padding classes                      | Removed: the card's look is `SubMenu.Content`'s `className`                                                                       |
| `SubMenu` `background`                                                                                  | `SubMenu.Content` `background`                                                                                                    |
| A `ScrollView` inside `Menu.Content` or `Select.Content`                                                | Not needed. With your own `FlatList`, set `isScrollable={false}`                                                                  |
| `KeyboardAvoidingView` around `Dialog.Content`                                                          | Not needed. `avoidKeyboard={false}` if you keep your own                                                                          |
| `usePopover()` / `useMenu()` for `triggerPosition`, `contentLayout` and their setters                   | Removed. `side` and `align` are there; nothing else was meant to be public                                                        |
| `useDialogAnimation().progress` read as `0` closed, `1` open                                            | It rests at `1`. For the open state use `useDialog().isOpen` or `data-open` classes                                               |
| `triggerRef.current?.open()` / `.close()` on `X.Trigger`                                                | `ref.current?.open()` / `.close()` on the root (`PopoverRootRef`, `MenuRootRef`, `SelectRootRef`, `DialogRootRef`)                |
