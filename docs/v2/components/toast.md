# Toast: updates, promises and an expandable stack

In v2 a toast can change after it is shown. `toast.update()` and `toast.promise()` turn a loading toast into its result in place, the stack expands into a list, and `onHide` tells why a toast went away. The toast state also moved to the internal signal store, like the Accordion.

`toast.show()`, `toast.hide()`, the three ways to describe a toast (string, config object, custom component) and the compound parts work as before. A few behaviors changed; they are listed under [How it affects your app](#how-it-affects-your-app).

API reference: [Toast](../../../packages/react-native/src/components/toast/toast.md).

PR: https://github.com/heroui-inc/heroui-native/pull/572

## What changed

New in the API:

- `toast.update(id, options)` changes a shown toast in place. It keeps its ID and its place in the stack, its timer restarts, the toast resizes with an animation and its text fades from the old content to the new.
- `toast.promise(promise, { loading, success, error })` shows one toast that follows a promise. Each state is a string, a config object or a custom component.
- `isLoading` on `toast.show()` and on `Toast`, and the new `Toast.Indicator` part: a spinner takes the place of the icon, and a loading toast is not dismissed automatically.
- `toast.wiggle(id)` pulses a shown toast and restarts its timer. `toast.show()` with the ID of a shown toast does the same.
- The stack expands into a list: tap it or pull it away from the screen edge. `toast.expand()` and `toast.collapse()` do it from code, and `isExpandable` on the provider turns it off. Toasts beyond `maxVisibleToasts` stay piled behind the last row.
- `onHide` receives the reason: `'timeout'`, `'swipe'`, `'close'`, `'programmatic'` or `'limit'`.
- `swipeDirection`: `'vertical'` (default), `'horizontal'` or `'both'`.
- `Toast.Progress` and `hasProgress` show a countdown bar bound to the real timer of the toast.
- New exported types: `ToastHideReason`, `ToastUpdateOptions`, `ToastPromiseOptions`, `ToastPromiseState` and `ToastPromiseStateOptions`.

Changed behavior:

- Each screen edge has its own stack. Top and bottom toasts can be shown at the same time and no longer push each other back.
- The auto-dismiss timers stop while the app is not active, while the stack is expanded and while a toast is loading. They continue with the time that was left.
- `hide()` without an ID, called from a custom component's props or from `onActionPress`, hides that toast. In v1 it hid the front toast.
- A stacked toast fades out its content and keeps its surface, so a custom `background` (a gradient, an image, a blur or a translucent color in `Toast.Background`) shows in the stack. In v1 a layer in the surface color was painted over the content and the background.
- A tap never dismisses a toast, and a drag released while it moves back is cancelled.
- Swiping and holding work when animations are disabled, including by the system's Reduce Motion setting.
- A toast is announced to screen readers. A `danger` toast is an alert, every other toast a status message, and toasts behind the front one are hidden from screen readers.
- The props a custom component receives are optional on `Toast`. A `Toast` that does not get them reads the same values from the provider.
- `fullWindow` replaces `disableFullWindowOverlay` and `unstable_accessibilityContainerViewIsModal`. See [Portal](../portal.md).

Animation API ([v2 animation API](../animations.md)):

- `animation` is `false`, `'disable-all'` or a timing for the stack's moves (default 300 ms) with three keys: `wiggle` (each half of a pulse, default 125 ms, or `false`), `entering` and `exiting`. `entering` / `exiting` take a timing for the default slide (a curve or a spring) or presets per placement (`{ top, bottom }`).
- The stack's look is fixed: toasts behind the front one are offset by 10 and scaled to 0.97, and fade out past the visible ones. v1's `opacity`, `translateY` and `scale` values and timings, `wiggle.value` and `state` are gone.
- `false` makes the moves instant; the toast can still be swiped away. `'disable-all'` also turns off motion for the parts inside (like the button in `Toast.Action`).
- A dragged toast that isn't dismissed springs back from the finger's speed.
- The default exit is a worklet timed by a `Motion` (150 ms), so `exiting` can be a spring.
- The stack moves on wrapper views around the root, so `opacity` and `transform` classes on the root combine with them. A worklet in `style` that animates the root's `height` takes it over. `Toast.Progress`'s countdown scales a view around the indicator, so classes on the indicator apply.
- `isAnimatedStyleActive` is removed.
- `Toast` carries `data-loading` and `data-stacked`. `Toast.Indicator` carries `data-loading`; the `toast__indicator--loading` class is gone and its look is a `[data-loading='true']` rule.
- Colors come from classes: `Toast.Close` takes `iconProps.colorClassName` (default `accent-muted`; `iconProps.color` still wins), and its icon carries `data-pressed` and `data-disabled`. The loading spinner's color per variant is an `accent-*` class on the spinner icon instead of a theme color read in JavaScript. The colors are the same.

## Why

In v1 a toast was fixed once it was shown. That caused these problems:

- **A toast could not change.** Going from "Saving..." to "Saved" meant hiding one toast and showing another: one exits, the other enters, and the stack jumps. For a custom toast the docs told you to drive it through React context, a state library or refs.
- **Async work was manual.** Every loading flow needed its own `show`, `try` / `catch`, `hide` and `show` again, and its own handling of a toast the user had already swiped away.
- **Only the front toast was readable.** With three toasts on screen there was no way to read the two behind it, short of dismissing the ones in front.
- **`onHide` did not say why.** An "Undo" toast could not tell a timeout (commit the action) from a press on the action (do not).
- **Toasts expired unseen.** The timers kept running in the background, so a toast shown just before the user left the app was gone when they came back.
- **Top and bottom toasts shared one stack.** A toast at one edge counted as being in front of the toasts at the other edge.
- **Reduce Motion locked users out.** With animations disabled a toast could not be swiped away or held.
- **Screen readers missed toasts.** A new toast was not announced, and the content of stacked toasts stayed readable to a screen reader although it was covered.

Before and after, for a save that takes a moment:

```
v1: show("Saving...") → await save() → hide(id) → show("Saved")
    two toasts: one exits, one enters, the stack jumps
    a custom toast needs shared state to change at all

v2: toast.promise(save(), { loading: "Saving...", success: "Saved", error: "Couldn't save" })
    one toast, same ID and same place: spinner → result
    the text fades over, the height animates, the stack follows
```

## What improved

- **One toast per task.** A toast goes from loading to its result in place, also when it is stacked behind others.
- **Custom toasts need no shared state.** `toast.update(id, { component })` re-renders the toast with a new render function.
- **The whole stack is reachable.** Expand it to read every toast, and swipe one row away without touching the others.
- **`onHide` is usable for real work.** The reason tells apart a timeout, a swipe, the close button, your own `hide()` and the `maxToasts` limit.
- **No toast expires unseen**, and none expires while the user reads the expanded list or holds a toast.
- **Any background works in a stack.** Nothing is painted over a stacked toast any more, so gradients, images, blur and translucent colors show as they are.
- **Callbacks are safe.** An `onShow` or `onHide` that throws, or that shows, updates or hides toasts itself, no longer affects other toasts or their timers.
- **StrictMode and `Activity` keep the timers.** In v1 the timers were cleared for good when the provider's effects ran again.
- **Accessible by default.** Announcements on both platforms, the right priority for errors, and a toast can always be dismissed by a swipe.

These stay the same:

- `toast.show()` and `toast.hide()`, and what `show` returns.
- The config object (`label`, `description`, `variant`, `icon`, `actionLabel`, `onActionPress`, `duration`, `placement`, `isSwipeable`); `animation` keeps its key with the v2 shape.
- `Toast`, `Toast.Title`, `Toast.Description`, `Toast.Action` and `Toast.Close`.
- `maxVisibleToasts`, `maxToasts`, `insets`, `contentWrapper` and `defaultProps` on the provider.
- The stack's look, and the default entering and exiting animations.
- `useToast()` returns a stable `toast` object. Showing or hiding a toast does not re-render the components that call the hook.

## How it affects your app

| Area                                   | Impact                                                                                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hide()` without an ID                 | In a custom component (`props.hide()`) and in `onActionPress` it now hides that toast, not the front one. `toast.hide()` from `useToast()` still hides the toast shown last.       |
| `toast.show()` with a shown ID         | Still returns that ID and adds nothing. The toast now also wiggles and its timer restarts, so calling it again and again keeps the toast on screen.                                |
| Taps                                   | A tap on a stack of two or more toasts expands it. While it is expanded, a tap outside the toasts collapses it and does not reach the app. Buttons inside a toast work as before.  |
| Timers                                 | They stop while the app is not active. An `onHide` that used to run in the background now runs after the user comes back.                                                          |
| Placements                             | Top and bottom toasts are separate stacks. `maxToasts` still counts all toasts of the provider.                                                                                    |
| Animations disabled                    | A toast can still be swiped away and held. Use `isSwipeable={false}` to turn swiping off.                                                                                          |
| Custom toast layout                    | The children of `Toast` are wrapped in a content view that takes over the root's padding and flex classes. Layouts look the same; check toasts that depend on the exact view tree. |
| Accessibility                          | `Toast` sets `role` and `aria-live` (`status` / `polite`, or `alert` / `assertive` for `danger`). Pass your own to override them.                                                  |
| `disableFullWindowOverlay`             | Replaced by `fullWindow`, with the default inverted. See [Portal](../portal.md#migration).                                                                                         |
| `insets`                               | No change in behavior. The docs now say what the code always did: a value replaces the safe area inset of its edge, it is not added to it.                                         |
| `onHide` type                          | `(reason: ToastHideReason) => void`. A handler without parameters still fits.                                                                                                      |
| `animation`                            | v1's per-property `value` / `timingConfig` objects, `wiggle.value` and `state` are gone. Use one timing for the stack, `wiggle` for the pulse, and `entering` / `exiting`.         |
| `isAnimatedStyleActive`                | Removed. Classes and `style` on the root are never overridden; `animation={false}` makes the moves instant.                                                                        |
| Internal types exported by the package | `ToastItemRendererProps` and the stack types changed shape. They are not meant for app code.                                                                                       |

## Migration

1. Check every `hide()` without an ID in custom toasts and in `onActionPress`. It now hides the toast it belongs to. To hide another toast, pass its ID:

   ```tsx
   // The same code hides a different toast: the front one in v1, this one in v2
   <Toast.Action onPress={() => props.hide()}>Undo</Toast.Action>

   // To hide another toast, pass its ID
   <Toast.Action onPress={() => props.hide(otherToastId)}>Dismiss</Toast.Action>
   ```

2. Replace `hide` + `show` sequences with `toast.promise()`, or with `isLoading` and `toast.update()` when you need more control:

   ```tsx
   // v1
   const id = toast.show({ label: 'Saving...', duration: 'persistent' });
   try {
     await save();
     toast.hide(id);
     toast.show({ variant: 'success', label: 'Saved' });
   } catch {
     toast.hide(id);
     toast.show({ variant: 'danger', label: "Couldn't save" });
   }

   // v2
   toast.promise(save(), {
     loading: 'Saving...',
     success: 'Saved',
     error: "Couldn't save",
   });
   ```

3. Drop the shared state behind custom toasts. Update the toast with a new render function instead:

   ```tsx
   // v1: the toast reads a store, a context or a ref to change
   toast.show({ component: (props) => <UploadToast {...props} /> });
   uploadStore.setProgress(0.5);

   // v2
   const id = toast.show({
     duration: 'persistent',
     component: (props) => <UploadToast {...props} progress={0} />,
   });

   toast.update(id, {
     component: (props) => <UploadToast {...props} progress={0.5} />,
   });
   ```

   `component` is a render function that the toast system calls, so it must not call hooks. Return your own component from it and use hooks there.

4. Look for `toast.show()` calls that repeat with the same `id`, for example in an effect or on every failed request. Each call now restarts the timer of the toast and wiggles it. Call it once, or only when you want to point the user at the toast again.

5. Use the hide reason where the outcome matters:

   ```tsx
   toast.show({
     label: 'Message archived',
     actionLabel: 'Undo',
     onActionPress: ({ hide }) => {
       restoreMessage();
       hide();
     },
     onHide: (reason) => {
       if (reason === 'timeout' || reason === 'swipe') {
         deleteMessagePermanently();
       }
     },
   });
   ```

6. If `onHide` starts work that must not wait for the user to come back to the app, do that work with your own timer. The toast timer stops in the background.

7. To keep the v1 stack, which does not react to taps, turn expanding off:

   ```tsx
   <HeroUINativeProvider config={{ toast: { isExpandable: false } }}>
     {children}
   </HeroUINativeProvider>
   ```

8. Rename the overlay options in `config.toast`: `disableFullWindowOverlay: true` becomes `fullWindow: false`, and `unstable_accessibilityContainerViewIsModal: true` becomes `fullWindow: { accessibilityContainerViewIsModal: true }`. See [Portal](../portal.md#migration).

9. Check `insets` values. If you wrote them expecting the safe area to be added, add it yourself:

   ```tsx
   const safeArea = useSafeAreaInsets();

   <HeroUINativeProvider
     config={{ toast: { insets: { top: safeArea.top + 20 } } }}
   >
     {children}
   </HeroUINativeProvider>;
   ```

   See [Insets](../../../packages/react-native/src/components/toast/toast.md#insets).

10. Move `animation` to the v2 shape:

    ```tsx
    // v1
    toast.show({
      label,
      animation: {
        opacity: { value: [1, 0] },
        translateY: { timingConfig: { duration: 400 } },
        wiggle: { value: 1.08 },
      },
    });

    // v2: one timing for the stack, a timing or `false` for the wiggle
    toast.show({
      label,
      animation: {
        duration: 400,
        wiggle: { duration: 150 },
        exiting: { duration: 250, bounce: 0.2 },
      },
    });
    ```
