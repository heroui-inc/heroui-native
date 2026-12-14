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

- **Dialog**: Root component that manages open state and provides context to child components.
- **Dialog.Trigger**: Pressable element that opens the dialog when pressed.
- **Dialog.Portal**: Renders dialog content in a portal with centered layout and animation control.
- **Dialog.Overlay**: Background overlay that appears behind the dialog content, typically closes dialog when pressed.
- **Dialog.Content**: Main dialog container with gesture support for drag-to-dismiss.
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

Dialog with text inputs and keyboard handling.

```tsx
<Dialog isOpen={isOpen} onOpenChange={setIsOpen}>
  <Dialog.Trigger>...</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <KeyboardAvoidingView behavior="padding">
      <Dialog.Content>
        <Dialog.Close />
        <Dialog.Title>...</Dialog.Title>
        <TextField>...</TextField>
        <Button onPress={handleSubmit}>Submit</Button>
      </Dialog.Content>
    </KeyboardAvoidingView>
  </Dialog.Portal>
</Dialog>
```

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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/dialog.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

On `Dialog.Trigger`:

| Attribute       | `true` when                          |
| --------------- | ------------------------------------ |
| `data-open`     | The dialog is open                   |
| `data-disabled` | The trigger's `disabled` prop is set |

```tsx
<Dialog.Trigger className="data-[disabled=true]:opacity-50">...</Dialog.Trigger>
```

With `render`, the rendered element receives the attributes, and a render function gets them as state (`isOpen`, `isDisabled`).

## API Reference

### Dialog

| prop            | type                        | default | description                                        |
| --------------- | --------------------------- | ------- | -------------------------------------------------- |
| `children`      | `React.ReactNode`           | -       | Dialog content and trigger elements                |
| `isOpen`        | `boolean`                   | -       | Controlled open state of the dialog                |
| `isDefaultOpen` | `boolean`                   | `false` | Initial open state when uncontrolled               |
| `animation`     | `MotionDisableAllAnimation` | -       | Animation configuration                            |
| `onOpenChange`  | `(value: boolean) => void`  | -       | Callback when open state changes                   |
| `...ViewProps`  | `ViewProps`                 | -       | All standard React Native View props are supported |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the dialog and every part inside it
- `undefined`: default motion

### Dialog.Trigger

| prop                       | type                                               | default | description                                                           |
| -------------------------- | -------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `children`                 | `React.ReactNode`                                  | -       | Trigger element content                                               |
| `render`                   | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part |
| `className`                | `string`                                           | -       | Classes for the trigger. It carries `data-open` and `data-disabled`   |
| `...TouchableOpacityProps` | `TouchableOpacityProps`                            | -       | All standard React Native TouchableOpacity props are supported        |

### Dialog.Portal

| prop         | type                           | default | description                                                                                                                         |
| ------------ | ------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `children`   | `React.ReactNode`              | -       | Portal content (overlay and dialog)                                                                                                 |
| `className`  | `string`                       | -       | Additional CSS classes for portal container                                                                                         |
| `style`      | `StyleProp<ViewStyle>`         | -       | Additional styles for portal container                                                                                              |
| `hostName`   | `string`                       | -       | Optional portal host name for specific container                                                                                    |
| `fullWindow` | `boolean \| FullWindowOptions` | `false` | iOS: render in the full-window overlay so the backdrop covers the whole window, native modal headers included. No effect on Android |
| `forceMount` | `boolean`                      | -       | Force mount when closed for animation purposes                                                                                      |

### Dialog.Overlay

| prop                | type                     | default                                                  | description                                                                                                                                          |
| ------------------- | ------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`        | -                                                        | Custom overlay content                                                                                                                               |
| `className`         | `string`                 | -                                                        | Additional CSS classes for overlay                                                                                                                   |
| `style`             | `ViewStyle`              | -                                                        | Additional styles for overlay container                                                                                                              |
| `animation`         | `DialogOverlayAnimation` | -                                                        | Animation configuration                                                                                                                              |
| `variant`           | `'default' \| 'blur'`    | `'default'` (`'blur'` when the library theme is `glass`) | Overlay variant. `'blur'` renders an animated blur backdrop (iOS only, requires `expo-blur`; falls back to `'default'` otherwise)                    |
| `blurViewProps`     | `BlurViewProps`          | -                                                        | Props forwarded to the BlurView rendered by the `'blur'` variant. `intensity` sets the maximum animated blur intensity (default: 75 dark / 50 light) |
| `isCloseOnPress`    | `boolean`                | `true`                                                   | Whether pressing overlay closes dialog                                                                                                               |
| `forceMount`        | `boolean`                | -                                                        | Force mount when closed for animation purposes                                                                                                       |
| `...PressableProps` | `PressableProps`         | -                                                        | All standard React Native Pressable props are supported                                                                                              |

#### DialogOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type                              | default                        | description                                                                          |
| ---------- | --------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, `{ duration: 200 }`  | A timing for the default fade-in only, or your own preset (it keeps its own timing)  |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, `{ duration: 150 }` | A timing for the default fade-out only, or your own preset (it keeps its own timing) |

The overlay's strength is its color: `className="bg-black/40"`. In the dialog and bottom-sheet presentations its opacity follows the content and the swipe, on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. `animation={false}` keeps it fully shown while open, for a backdrop that animates itself.

### Dialog.Content

| prop                    | type                     | default | description                                         |
| ----------------------- | ------------------------ | ------- | --------------------------------------------------- |
| `children`              | `React.ReactNode`        | -       | Dialog content                                      |
| `className`             | `string`                 | -       | Additional CSS classes for content container        |
| `style`                 | `StyleProp<ViewStyle>`   | -       | Additional styles for content container             |
| `animation`             | `DialogContentAnimation` | -       | Animation configuration                             |
| `isSwipeable`           | `boolean`                | `true`  | Whether the dialog content can be swiped to dismiss |
| `forceMount`            | `boolean`                | -       | Force mount when closed for animation purposes      |
| `...Animated.ViewProps` | `Animated.ViewProps`     | -       | All Reanimated Animated.View props are supported    |

#### DialogContentAnimation

The content grows from 0.96 and fades in as it mounts, and shrinks back and fades out as it unmounts. Swiping it down to dismiss follows the finger, then continues with the release speed.

- `undefined`: default motion
- `false`: the content appears and disappears at once, and can't be swiped
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both, plus the keys below

| property   | type                              | default                                                             | description                                                                          |
| ---------- | --------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | scale 0.96 → 1 and fade in, `{ duration: 200, easing: 'ease-out' }` | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | scale 1 → 0.96 and fade out, `{ duration: 150, easing: 'ease-in' }` | A timing for the default exit only, or your own preset (it keeps its own timing)     |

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

Hook to access dialog primitive context.

```tsx
const { isOpen, onOpenChange } = useDialog();
```

| property       | type                       | description                   |
| -------------- | -------------------------- | ----------------------------- |
| `isOpen`       | `boolean`                  | Current open state            |
| `onOpenChange` | `(value: boolean) => void` | Function to change open state |

### useDialogAnimation

Hook to access dialog animation context for advanced customization.

```tsx
const { progress, isDragging, isGestureReleaseAnimationRunning } =
  useDialogAnimation();
```

| property                           | type                   | description                                  |
| ---------------------------------- | ---------------------- | -------------------------------------------- |
| `progress`                         | `SharedValue<number>`  | Animation progress (0=idle, 1=open, 2=close) |
| `isDragging`                       | `SharedValue<boolean>` | Whether dialog is being dragged              |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether gesture release animation is running |

## Special Notes

### Element Inspector (iOS)

With `fullWindow`, the overlay sits above the app while the dialog is open, so the React Native element inspector can't select elements behind it. Close the dialog to inspect the screen.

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
