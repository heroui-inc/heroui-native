# Dialog

Displays a modal overlay with animated transitions and gesture-based dismissal.

## Import

```tsx
import { Dialog } from 'heroui-native';
```

## Anatomy

```tsx
<Dialog>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay>...</Dialog.Overlay>
    <Dialog.Content>
      <Dialog.Close>...</Dialog.Close>
      <Dialog.Title>...</Dialog.Title>
      <Dialog.Description>...</Dialog.Description>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

- **Dialog**: Root component that manages open state and dismissal, and provides context to child components.
- **Dialog.Trigger**: Pressable element that opens the dialog when pressed.
- **Dialog.Portal**: Renders dialog content in a portal with centered layout. It closes the dialog on a press outside the content.
- **Dialog.Overlay**: Optional backdrop behind the dialog content: a dim color or a blur. It is visual only, presses go through it.
- **Dialog.Content**: Main dialog container. It can be swiped away and stays clear of the keyboard.
- **Dialog.ContentBackground**: Background layer behind the content. Rendered automatically; replaceable via the `background` prop on `Dialog.Content`.
- **Dialog.Close**: Close button for the dialog. Can accept custom children or uses default close icon.
- **Dialog.Title**: Dialog title text with semantic heading role.
- **Dialog.Description**: Dialog description text that provides additional context.

## Usage

### Basic Dialog

Simple dialog with title, description, and close button.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
  <Dialog.Trigger render={<Button />}>Open Dialog</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Close />
      <Dialog.Title>...</Dialog.Title>
      <Dialog.Description>...</Dialog.Description>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

### Scrollable Content

Handle long content with scroll views.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Close />
      <Dialog.Title>...</Dialog.Title>
      <View className="h-[300px]">
        <ScrollView>...</ScrollView>
      </View>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

### Blur Backdrop

Overlay with an animated blur backdrop. iOS only, requires the optional `expo-blur` package; other platforms (or a missing package) fall back to the default solid backdrop. When the library theme is `glass`, the blur variant is used by default.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay variant="blur" blurViewProps={{ intensity: 60 }} />
    <Dialog.Content>...</Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

### Form Dialog

Dialog with text inputs. The content moves up to stay clear of the keyboard and limits its height to the space above it, so it needs no keyboard-avoiding view around it.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Close />
      <Dialog.Title>...</Dialog.Title>
      <TextField>...</TextField>
      <Button onPress={handleSubmit}>Submit</Button>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

To handle the keyboard yourself, set `avoidKeyboard={false}` on `Dialog.Content`.

### Confirmation Dialog

A dialog that only its own buttons close. `isDismissable={false}` turns off the outside press, the Android back button, the accessibility escape gesture and the swipe.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen} isDismissable={false}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Title>...</Dialog.Title>
      <Dialog.Description>...</Dialog.Description>
      <Button variant="ghost" onPress={() => setIsOpen(false)}>
        Cancel
      </Button>
      <Button onPress={handleConfirm}>Confirm</Button>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>
```

### Programmatic Control

The ref of `Dialog` is its view with four methods: `open()`, `close()`, `toggle()` and `isOpen()`. Use it to control the dialog from outside its tree without holding its open state. In controlled mode (`isOpen`) the methods ask through `onOpenChange`.

```tsx
const dialogRef = useRef<DialogRootRef>(null);

<Button onPress={() => dialogRef.current?.open()}>Open</Button>

<Dialog ref={dialogRef}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      ...
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>;
```

Inside the dialog, [`useDialog`](#usedialog) gives the same methods.

## Example

```tsx
import { Button, Dialog } from 'heroui-native';
import { View } from 'react-native';
import { useState } from 'react';

export default function DialogExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger render={<Button variant="primary" />}>
        Open Dialog
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Dialog.Close variant="ghost" />
          <View className="mb-5 gap-1.5">
            <Dialog.Title>Confirm Action</Dialog.Title>
            <Dialog.Description>
              Are you sure you want to proceed with this action? This cannot be
              undone.
            </Dialog.Description>
          </View>
          <View className="flex-row justify-end gap-3">
            <Button variant="ghost" size="sm" onPress={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button size="sm">Confirm</Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/dialog.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Dialog.Trigger`:

| Attribute       | `true` when                                                    |
| --------------- | -------------------------------------------------------------- |
| `data-open`     | The dialog is open                                             |
| `data-disabled` | The trigger's `isDisabled` prop is set, or the root's          |
| `data-pressed`  | The trigger is pressed. Not set when the trigger uses `render` |

```tsx
<Dialog.Trigger className="data-[disabled=true]:opacity-50">...</Dialog.Trigger>
```

With `render`, the rendered element receives the trigger's attributes, and a render function gets them as state (`isOpen`, `isDisabled`).

On `Dialog.Content`:

| Attribute   | `true` when                                                                 |
| ----------- | --------------------------------------------------------------------------- |
| `data-open` | The dialog is open. It is `false` as the content mounts and while it closes |

`data-[open=false]:` classes are the content's hidden look, `data-[open=true]:` classes its open look. The content transitions between the two as it enters and leaves. By default the hidden look is opacity 0 and `scale-96`.

```tsx
<Dialog.Content className="data-[open=false]:scale-90">...</Dialog.Content>
```

`Dialog.Overlay` has no data attributes to style. Its fade is timed with its `animation` prop.

## API Reference

### Dialog

| prop            | type                                               | default | description                                                                                                        |
| --------------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `children`      | `React.ReactNode`                                  | -       | Dialog content and trigger elements                                                                                |
| `isOpen`        | `boolean`                                          | -       | Controlled open state of the dialog                                                                                |
| `isDefaultOpen` | `boolean`                                          | `false` | Initial open state when uncontrolled                                                                               |
| `onOpenChange`  | `(isOpen: boolean) => void`                        | -       | Callback when open state changes                                                                                   |
| `isDismissable` | `boolean`                                          | `true`  | Whether an outside press, the Android back button, the accessibility escape gesture and the swipe close the dialog |
| `isDisabled`    | `boolean`                                          | `false` | Whether the dialog's triggers are disabled                                                                         |
| `animation`     | `MotionDisableAllAnimation`                        | -       | Animation configuration                                                                                            |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                              |
| `ref`           | `Ref<DialogRootRef>`                               | -       | The root's view, with `open()`, `close()`, `toggle()` and `isOpen()` to control the dialog from outside            |
| `...ViewProps`  | `ViewProps`                                        | -       | All standard React Native View props are supported                                                                 |

With `isDismissable={false}` the dialog closes only through `Dialog.Close`, `onOpenChange` or the methods of `useDialog`.

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the dialog and every part inside it. The content can't be swiped
- `undefined`: default motion

### Dialog.Trigger

| prop                | type                                               | default | description                                                                         |
| ------------------- | -------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`                                  | -       | Trigger element content                                                             |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part               |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open`, `data-disabled` and `data-pressed` |
| `isDisabled`        | `boolean`                                          | `false` | Whether the trigger is disabled. `isDisabled` on `Dialog` disables it too           |
| `animation`         | `DialogTriggerAnimation`                           | -       | Motion of the trigger's own state changes. Not used with `render`                   |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported, except `disabled`          |

The trigger reports `aria-expanded`. Its ref still has `open()` and `close()`; they are deprecated in favor of the root's ref.

#### DialogTriggerAnimation

The trigger has no open look by default: `animation` times the state classes you add (`data-[open=true]:`). With `render`, the rendered element animates itself.

- `undefined`: default motion
- `false`: the look changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`.

Tuned timings:

| property    | default                                 |
| ----------- | --------------------------------------- |
| `transform` | spring `{ duration: 300, bounce: 0.1 }` |

### Dialog.Portal

| prop           | type                           | default     | description                                                                                                                         |
| -------------- | ------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`              | -           | Portal content (overlay and dialog)                                                                                                 |
| `className`    | `string`                       | -           | Additional CSS classes for portal container                                                                                         |
| `style`        | `StyleProp<ViewStyle>`         | -           | Additional styles for portal container                                                                                              |
| `hostName`     | `string`                       | -           | Optional portal host name for specific container                                                                                    |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false`     | iOS: render in the full-window overlay so the backdrop covers the whole window, native modal headers included. No effect on Android |
| `forceMount`   | `true`                         | -           | Keeps the content mounted while the dialog is closed                                                                                |
| `dismissLabel` | `string`                       | `'Dismiss'` | What screen readers call the area around the content that closes the dialog                                                         |

The portal closes the dialog on a press outside the content, with or without a `Dialog.Overlay`. `isDismissable={false}` on `Dialog` turns that off.

### Dialog.Overlay

| prop            | type                     | default                                                  | description                                                                                                                                          |
| --------------- | ------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`        | -                                                        | Custom overlay content                                                                                                                               |
| `className`     | `string`                 | -                                                        | Additional CSS classes for overlay                                                                                                                   |
| `style`         | `StyleProp<ViewStyle>`   | -                                                        | Additional styles for overlay container                                                                                                              |
| `animation`     | `DialogOverlayAnimation` | -                                                        | Animation configuration                                                                                                                              |
| `variant`       | `'default' \| 'blur'`    | `'default'` (`'blur'` when the library theme is `glass`) | Overlay variant. `'blur'` renders an animated blur backdrop (iOS only, requires `expo-blur`; falls back to `'default'` otherwise)                    |
| `blurViewProps` | `BlurViewProps`          | -                                                        | Props forwarded to the BlurView rendered by the `'blur'` variant. `intensity` sets the maximum animated blur intensity (default: 75 dark / 50 light) |
| `...ViewProps`  | `ViewProps`              | -                                                        | All standard React Native View props are supported                                                                                                   |

The overlay is visual only: a view. Presses go through it to the portal, which closes the dialog. It has no press props; to keep the dialog open on an outside press, set `isDismissable={false}` on `Dialog`.

#### DialogOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type     | default                                    | description                    |
| ---------- | -------- | ------------------------------------------ | ------------------------------ |
| `entering` | `Motion` | `{ duration: 200, easing: 'ease-in-out' }` | A timing for the fade-in only  |
| `exiting`  | `Motion` | `{ duration: 150, easing: 'ease-in-out' }` | A timing for the fade-out only |

The overlay's strength is its color: `className="bg-black/40"`. Its fade runs on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. While the content is swiped away, the overlay fades with it, also with `animation={false}`. With `variant="blur"` the blur fades with the overlay and thins as the content is swiped away.

### Dialog.Content

| prop            | type                                               | default                        | description                                                                                                |
| --------------- | -------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`                                  | -                              | Dialog content                                                                                             |
| `className`     | `string`                                           | -                              | Additional CSS classes for content container. It carries `data-open`                                       |
| `style`         | `MotionStyle`                                      | -                              | Additional styles for content container. Raw override: wins over className                                 |
| `animation`     | `DialogContentAnimation`                           | -                              | Animation configuration                                                                                    |
| `isSwipeable`   | `boolean`                                          | `true`                         | Whether the dialog content can be swiped to dismiss. A dialog with `isDismissable={false}` can't be swiped |
| `avoidKeyboard` | `boolean`                                          | `true`                         | Whether the content moves up to stay clear of the keyboard, and limits its height to the space above it    |
| `background`    | `React.ReactNode`                                  | `<Dialog.ContentBackground />` | Background layer rendered behind the content. `null` removes it                                            |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -                              | Replaces the element this part renders; its children stay on the part                                      |
| `...ViewProps`  | `ViewProps`                                        | -                              | All standard React Native View props are supported                                                         |

The portal lays the card out: classes on `Dialog.Portal` move it (`justify-end` for the bottom edge, `p-0` to reach the screen edges). By default the portal keeps 20 px around the card, and above and below at least the safe area. The card takes its height from its content and shrinks into the portal when the content is taller, so put a scroll view inside for long content. To fill the screen give the card a height, `h-screen`, and the portal `p-0`; `flex-1` does not stretch it.

#### DialogContentAnimation

The content mounts with its hidden look (`data-[open=false]:`, by default opacity 0 and `scale-96`), transitions to its open look (`data-[open=true]:`), and back as it closes. Classes decide the two looks; `animation` times the transition between them. Reopening the dialog while it closes reverses the exit.

- `undefined`: default motion
- `false`: the content appears and disappears at once, and can't be swiped
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both directions, per-property timings (`opacity`, `transform`), plus the keys below

| property   | type     | default                                 | description                    |
| ---------- | -------- | --------------------------------------- | ------------------------------ |
| `entering` | `Motion` | `{ duration: 200, easing: 'ease-out' }` | A timing for the entrance only |
| `exiting`  | `Motion` | `{ duration: 150, easing: 'ease-in' }`  | A timing for the exit only     |

`entering` and `exiting` are timings, not presets: the look comes from classes.

```tsx
<Dialog.Content
  className="data-[open=false]:scale-90"
  animation={{
    entering: { duration: 300, bounce: 0.2 },
    exiting: { duration: 120 },
  }}
>
  ...
</Dialog.Content>
```

Swiped down, the content follows the finger. Released more than a tenth of the way to the bottom of the screen, it continues off screen with the release speed and the dialog closes. Released earlier, it springs back.

The swipe is off when `isSwipeable` or `animation` is `false`, when the dialog is not dismissable, and when motion is disabled (`animation="disable-all"`, Reduce Motion).

### Dialog.ContentBackground

Absolute-fill container behind the dialog content. `Dialog.Content` renders it by default. With no `children`, the library theme decides what it shows: the `glass` theme renders a blur layer, other themes render nothing. Pass `children` to host your own content (a gradient, an image) with the container's positioning and clipping.

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom background content                          |
| `className`    | `string`          | -       | Additional CSS classes for the content background  |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported |

```tsx
<Dialog.Content
  background={
    <Dialog.ContentBackground>
      <MyGradient />
    </Dialog.ContentBackground>
  }
>
  ...
</Dialog.Content>
```

### Dialog.Close

Dialog.Close extends [CloseButton](../close-button/close-button.md) and automatically handles dialog dismissal when pressed.

### Dialog.Title

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Title content                                      |
| `className`    | `string`          | -       | Additional CSS classes for title                   |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported |

### Dialog.Description

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Description content                                |
| `className`    | `string`          | -       | Additional CSS classes for description             |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported |

## Hooks

### useDialog

Hook to access the state of the dialog a component is in. The component re-renders when the dialog opens or closes.

```tsx
const { isOpen, open, close, toggle } = useDialog();
```

| property       | type                                                  | description                                                               |
| -------------- | ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `isOpen`       | `boolean`                                             | Whether the dialog is open                                                |
| `onOpenChange` | `(isOpen: boolean) => void`                           | Opens or closes the dialog; in controlled mode it asks the parent         |
| `open`         | `() => void`                                          | Opens the dialog                                                          |
| `close`        | `() => void`                                          | Closes the dialog                                                         |
| `toggle`       | `() => void`                                          | Opens the dialog when it is closed, closes it when it is open             |
| `presentation` | `'popover' \| 'dialog' \| 'bottom-sheet'`             | How the content is presented. Always `'dialog'` for a dialog              |
| `isDisabled`   | `boolean`                                             | Whether the root disables its triggers                                    |
| `side`         | `'top' \| 'bottom' \| 'left' \| 'right' \| undefined` | Side of the trigger that anchored content is on. `undefined` for a dialog |
| `align`        | `'start' \| 'center' \| 'end' \| undefined`           | Alignment of anchored content on its trigger. `undefined` for a dialog    |

### useDialogAnimation

Hook to access the swipe of the dialog's content as shared values, for a backdrop or another element that follows it.

```tsx
const { progress, isDragging, isGestureReleaseAnimationRunning } =
  useDialogAnimation();
```

| property                           | type                   | description                                                                                                       |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `progress`                         | `SharedValue<number>`  | `1` while the content rests open. A swipe down moves it toward `2` (off screen, dismissed); a swipe up toward `0` |
| `isDragging`                       | `SharedValue<boolean>` | Whether the content is being dragged                                                                              |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether the content is moving after the finger left it                                                            |

`progress` follows the swipe only. It stays at `1` while the dialog opens and closes: the entrance and exit are the `data-open` transition of the content. A swipe that dismisses ends at `2`, and `progress` is back at `1` for the next open.

```tsx
const { progress } = useDialogAnimation();

// Fully shown at rest, fading as the content is swiped away
const style = useAnimatedStyle(() => ({
  opacity: interpolate(progress.get(), [1, 2], [1, 0], Extrapolation.CLAMP),
}));
```

## Special Notes

### Element Inspector (iOS)

With `fullWindow`, the overlay sits above the app while the dialog is open, so the React Native element inspector can't select elements behind it. Close the dialog to inspect the screen.

### Inputs Inside a Dialog Opened From a Scroll View

The dialog's content stays a React child of the screen it is written in. If that screen is a `ScrollView` or a list, React Native's rule for scroll views applies inside the dialog too: while the keyboard is up, the first press on anything that is not a text input only dismisses the keyboard. A press on the close button or on an item then needs a second press.

Set `keyboardShouldPersistTaps="handled"` on that scroll view:

```tsx
<ScrollView keyboardShouldPersistTaps="handled">
  {/* the screen, with the Dialog somewhere inside */}
</ScrollView>
```

### Native Modal

Inside a screen presented as a native modal (`presentation: 'modal' | 'formSheet' | 'pageSheet'`) or a React Native `<Modal>`, wrap the screen's root with `PortalScope`. The dialog then renders inside the modal, above its content. Without it the dialog renders in the app root, behind the modal.

A dialog in a `PortalScope` covers the modal's content, but not native chrome such as the modal's navigation header. To cover the whole window on iOS, header included, add `fullWindow` to `Dialog.Portal`. It has no effect on Android, where the `PortalScope` keeps the dialog above the modal.

```tsx
import { PortalScope } from 'heroui-native';

export default function FormSheetScreen() {
  return (
    <PortalScope>
      <Dialog>
        <Dialog.Trigger>{/* ... */}</Dialog.Trigger>
        <Dialog.Portal fullWindow>
          <Dialog.Overlay />
          <Dialog.Content>{/* ... */}</Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </PortalScope>
  );
}
```
