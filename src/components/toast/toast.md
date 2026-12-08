# Toast

Displays temporary notification messages that appear at the top or bottom of the screen.

## Import

```tsx
import { Toast, useToast } from 'heroui-native';
```

## Anatomy

```tsx
<Toast>
  <Toast.Indicator>...</Toast.Indicator>
  <Toast.Title>...</Toast.Title>
  <Toast.Description>...</Toast.Description>
  <Toast.Action>...</Toast.Action>
  <Toast.Close />
  <Toast.Progress />
</Toast>
```

- **Toast**: Main container that displays notification messages. Handles positioning, animations, and swipe gestures.
- **Toast.Indicator**: Slot in front of the title for an icon. Shows a spinner in its place while the toast is loading.
- **Toast.Title**: Title text of the toast notification. Inherits variant styling from parent Toast context.
- **Toast.Description**: Descriptive text content displayed below the title.
- **Toast.Action**: Action button within the toast. Button variant is automatically determined based on toast variant but can be overridden.
- **Toast.Close**: Close button for dismissing the toast. Renders as an icon-only button that calls hide when pressed.
- **Toast.Progress**: Countdown bar along the bottom edge that runs down with the toast's auto-dismiss timer.

## Usage

### Usage Pattern 1: Simple String

Show a toast with a simple string message.

```tsx
const { toast } = useToast();

toast.show('This is a toast message');
```

### Usage Pattern 2: Config Object

Show a toast with label, description, variant, and action button using a config object.

```tsx
const { toast } = useToast();

toast.show({
  variant: 'success',
  label: 'You have upgraded your plan',
  description: 'You can continue using HeroUI Chat',
  icon: <Icon name="check" />,
  actionLabel: 'Close',
  onActionPress: ({ hide }) => hide(),
});
```

### Usage Pattern 3: Custom Component

Show a toast with a fully custom component for complete control over styling and layout.

```tsx
const { toast } = useToast();

toast.show({
  component: (props) => (
    <Toast variant="accent" placement="top" {...props}>
      <Toast.Title>Custom Toast</Toast.Title>
      <Toast.Description>This is a custom toast component</Toast.Description>
      <Toast.Close />
    </Toast>
  ),
});
```

**Note**: Toast items are memoized for performance. If you need to pass external state (like loading state) to a custom toast component, it will not update automatically. Use shared state techniques instead, such as React Context, state management libraries, or refs to ensure state updates propagate to the toast component.

### Custom Background

Pass any element to the `background` prop to render it behind the toast content. Wrap it in `Toast.Background` to keep the absolute-fill positioning and the clipping to the toast shape. Stacked toasts fade out their content and keep their surface, so gradients, images, blur layers and translucent colors all work in a stack.

```tsx
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

toast.show({
  component: (props) => (
    <Toast
      background={
        <Toast.Background>
          <LinearGradient
            colors={['#7c3aed', '#db2777']}
            style={StyleSheet.absoluteFill}
          />
        </Toast.Background>
      }
      {...props}
    >
      <Toast.Title className="text-white">Gradient toast</Toast.Title>
    </Toast>
  ),
});
```

For a translucent or blurred toast, also make the root itself translucent (for example `className="bg-transparent"`), since the root paints the opaque `overlay` color by default.

**Note**: with a custom `animation.entering` value, a Liquid Glass background (`GlassView` from `expo-glass-effect`) may not render on the first toast shown after the toast overlay mounts. The default entering animation does not have this limitation.

### Updating a Toast

Change a toast that is already shown with `toast.update(id, options)`. The toast keeps its ID and its place in the stack, its auto-dismiss timer restarts, and the change is animated: the toast resizes (the stack follows), and the title, description and action fade from the old content to the new.

```tsx
const { toast } = useToast();

const id = toast.show({ label: 'Saving changes...', duration: 'persistent' });

// Only the given fields change; the rest stay as they were
toast.update(id, {
  variant: 'success',
  label: 'Changes saved',
  duration: 3000,
});

// A string changes the label
toast.update(id, 'Changes saved');
```

- A field that is present replaces the current one, also when it is `undefined`: `toast.update(id, { description: undefined })` removes the description.
- `component` replaces the toast with a custom component; content fields (`label`, `variant`, ...) turn a custom component toast into the default toast.
- `update` returns `false` when no toast with this ID is shown, for example because it was already dismissed.
- `toast.show()` with the ID of a shown toast does not update it; the toast [wiggles](#wiggle) and that ID is returned.
- In a custom toast, `Toast.Title` and `Toast.Description` crossfade on their own when an update changes their text, as long as their children are plain text. A text the component changes itself (a counter or a percentage in its state) is swapped without an animation.

### Hide Reason

`onHide` receives the reason the toast was hidden, so you can tell a toast the user dismissed from one that timed out:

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

| reason           | when                                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| `'timeout'`      | The toast's `duration` passed                                            |
| `'swipe'`        | The user swiped the toast away                                           |
| `'close'`        | The user pressed `Toast.Close`                                           |
| `'programmatic'` | `toast.hide()` or the `hide` helper was called, for example by an action |
| `'limit'`        | A new toast pushed it past `maxToasts`                                   |

### Wiggle

Draw attention to a toast that is already shown with `toast.wiggle(id)`. The toast pulses twice and its auto-dismiss timer restarts.

```tsx
const { toast } = useToast();

const id = toast.show({ label: 'You are offline', duration: 'persistent' });

// Later, when the user tries something that needs a connection
toast.wiggle(id);
```

`toast.show()` with the ID of a toast that is already shown does the same instead of adding a second toast, so a repeated action points the user at the toast they already have:

```tsx
// The first press shows the toast, every further press wiggles it
toast.show({ id: 'offline', label: 'You are offline' });
```

- `wiggle` returns `false` when no toast with this ID is shown.
- A persistent or loading toast wiggles without getting a timer.
- Customize the pulse with `animation.wiggle` on the toast; no wiggle plays when animations are disabled.

### Loading State

Set `isLoading` to show a spinner in place of the icon. A loading toast is not dismissed automatically: its `duration` starts counting when `toast.update()` sets `isLoading` back to `false`.

```tsx
const { toast } = useToast();

const id = toast.show({ label: 'Saving changes...', isLoading: true });

try {
  await saveChanges();
  toast.update(id, {
    isLoading: false,
    variant: 'success',
    label: 'Changes saved',
  });
} catch {
  toast.update(id, {
    isLoading: false,
    variant: 'danger',
    label: "Couldn't save",
  });
}
```

In a custom component, set `isLoading` on `Toast` and add `Toast.Indicator`. It shows the spinner while the toast is loading and its children (your icon) otherwise.

```tsx
const SyncToast = ({
  isLoading,
  ...props
}: ToastComponentProps & { isLoading: boolean }) => (
  <Toast
    isLoading={isLoading}
    className="flex-row items-center gap-3"
    {...props}
  >
    <Toast.Indicator>
      <CheckIcon />
    </Toast.Indicator>
    <Toast.Title>{isLoading ? 'Syncing...' : 'Synced'}</Toast.Title>
  </Toast>
);

const id = toast.show({
  duration: 'persistent',
  component: (props) => <SyncToast {...props} isLoading />,
});

toast.update(id, {
  duration: 4000,
  component: (props) => <SyncToast {...props} isLoading={false} />,
});
```

**Note**: `isLoading` on a custom `Toast` only controls `Toast.Indicator`. The auto-dismiss timer of a custom component toast follows its `duration`, so show it with `duration: 'persistent'` while it is loading. `toast.promise()` does this for you.

### Promise

`toast.promise()` shows a toast that follows a promise: the loading state while it is pending, then the success or error state. Each state is a string (the label), a config object or a custom component.

```tsx
const { toast } = useToast();

toast.promise(saveChanges(), {
  loading: 'Saving changes...',
  success: 'Changes saved',
  error: "Couldn't save",
});
```

Build the success or error state from the result or the error by passing a function:

```tsx
toast.promise(uploadFiles(), {
  loading: { label: 'Uploading...', description: 'Keep the app open' },
  success: (result) => `${result.count} files uploaded`,
  error: (error) => ({
    label: 'Upload failed',
    description: error instanceof Error ? error.message : undefined,
    duration: 'persistent',
  }),
});
```

Use custom components for any of the states:

```tsx
toast.promise(syncLibrary(), {
  loading: { component: (props) => <SyncToast {...props} isLoading /> },
  success: {
    component: (props) => <SyncToast {...props} isLoading={false} />,
    duration: 2000,
  },
});
```

- The loading toast shows a spinner and is not dismissed automatically. The duration starts counting when the promise settles.
- A string or config gets the `success` variant when the promise is fulfilled and `danger` when it is rejected, unless it sets a `variant`.
- Each state replaces the previous one as a whole; a `description` or `icon` of the loading state does not carry over.
- Without a `success` or `error` state, the toast is hidden for that outcome.
- A toast that was hidden while the promise was pending (for example swiped away) stays hidden.
- `toast.promise()` returns the toast ID. Pass a function instead of a promise to have it called for you.
- With the `id` of a toast that is already shown, that toast is switched to the loading state. When several promises share an `id`, only the latest one settles the toast.

### Disabling All Animations

Disable all animations including children by using `"disable-all"`. This cascades down to all child components (like Button in Toast.Action).

```tsx
const { toast } = useToast();

toast.show({
  variant: 'success',
  label: 'Operation completed',
  description: 'All animations are disabled',
  animation: 'disable-all',
});
```

Or with a custom component:

```tsx
const { toast } = useToast();

toast.show({
  component: (props) => (
    <Toast variant="accent" animation="disable-all" {...props}>
      <Toast.Title>No animations</Toast.Title>
      <Toast.Description>
        This toast has all animations disabled
      </Toast.Description>
      <Toast.Action>Action</Toast.Action>
    </Toast>
  ),
});
```

## Example

```tsx
import { Button, Toast, useToast, useThemeColor } from 'heroui-native';
import { View } from 'react-native';

export default function ToastExample() {
  const { toast } = useToast();
  const themeColorForeground = useThemeColor('foreground');

  return (
    <View className="gap-4 p-4">
      <Button
        onPress={() =>
          toast.show({
            variant: 'success',
            label: 'You have upgraded your plan',
            description: 'You can continue using HeroUI Chat',
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Show Success Toast
      </Button>

      <Button
        onPress={() =>
          toast.show({
            component: (props) => (
              <Toast variant="accent" {...props}>
                <Toast.Title>Custom Toast</Toast.Title>
                <Toast.Description>
                  This uses a custom component
                </Toast.Description>
                <Toast.Action onPress={() => props.hide()}>Undo</Toast.Action>
                <Toast.Close className="absolute top-0 right-0" />
              </Toast>
            ),
          })
        }
      >
        Show Custom Toast
      </Button>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/toast.tsx>).

## Global Configuration

Configure toast behavior globally using `HeroUINativeProvider` config prop. Global configs serve as defaults for all toasts unless overridden locally.

> **Note**: For complete provider configuration options, see the [Provider documentation](../../providers/hero-ui-native/provider.md).

### Insets

Insets control the distance of toast sides from screen edges. Insets are added to safe area insets. To set all toasts to have a side distance of 20px from screen edges, configure insets:

```tsx
<HeroUINativeProvider
  config={{
    toast: {
      insets: {
        top: 20,
        bottom: 20,
        left: 20,
        right: 20,
      },
    },
  }}
>
  {children}
</HeroUINativeProvider>
```

### Content Wrapper with KeyboardAvoidingView

Wrap toast content with KeyboardAvoidingView to ensure toasts adjust when the keyboard appears:

```tsx
import {
  KeyboardAvoidingView,
  KeyboardProvider,
} from 'react-native-keyboard-controller';
import { HeroUINativeProvider } from 'heroui-native';
import { useCallback } from 'react';

function AppContent() {
  const contentWrapper = useCallback(
    (children: React.ReactNode) => (
      <KeyboardAvoidingView
        pointerEvents="box-none"
        behavior="padding"
        keyboardVerticalOffset={12}
        className="flex-1"
      >
        {children}
      </KeyboardAvoidingView>
    ),
    []
  );

  return (
    <KeyboardProvider>
      <HeroUINativeProvider
        config={{
          toast: {
            contentWrapper,
          },
        }}
      >
        {children}
      </HeroUINativeProvider>
    </KeyboardProvider>
  );
}
```

### Default Props

Set global defaults for variant, placement, animation, and swipe behavior:

```tsx
<HeroUINativeProvider
  config={{
    toast: {
      defaultProps: {
        variant: 'accent',
        placement: 'bottom',
        isSwipeable: false,
      },
    },
  }}
>
  {children}
</HeroUINativeProvider>
```

### Limiting the Number of Toasts

By default every toast is kept until it is dismissed: `maxVisibleToasts` only controls how many are drawn, and the rest wait behind the stack and come back when the toasts in front of them are dismissed. Set `maxToasts` to drop the oldest toasts instead. With `maxToasts: 1`, every new toast replaces the previous one:

```tsx
<HeroUINativeProvider
  config={{
    toast: {
      maxToasts: 1,
    },
  }}
>
  {children}
</HeroUINativeProvider>
```

A toast dropped by the limit is dismissed as if `toast.hide(id)` had been called: it plays its exit animation, its auto-dismiss timer is cleared and its `onHide` callback runs with the reason `'limit'`.

### Countdown

Show how much time a toast has left with a countdown bar. Set `hasProgress` on a default toast, or add `Toast.Progress` to a custom one:

```tsx
toast.show({
  label: 'Message archived',
  actionLabel: 'Undo',
  hasProgress: true,
  duration: 6000,
});
```

```tsx
<Toast variant="success" {...props}>
  <Toast.Title>Plan upgraded</Toast.Title>
  <Toast.Progress classNames={{ indicator: 'bg-success/50' }} />
</Toast>
```

The bar follows the real timer of the toast instead of running on its own. It stops whenever the timer does (see [Auto-Dismiss Timers](#auto-dismiss-timers)), starts over after `toast.update()` or a [wiggle](#wiggle), and is not shown for a persistent or loading toast.

### Swipe Direction

A toast is swiped towards the screen edge it sits at to dismiss it (up for `top` placement, down for `bottom`). Set `swipeDirection` to dismiss it sideways instead, or either way:

```tsx
// Swipe left or right to dismiss
toast.show({ label: 'Message archived', swipeDirection: 'horizontal' });

// Swipe up, left or right
toast.show({ label: 'Message archived', swipeDirection: 'both' });
```

Set it for every toast with `defaultProps` on the provider, or per toast on `Toast` and in `toast.show()`. With `'horizontal'`, a pull away from the screen edge still expands the stack. `isSwipeable={false}` turns swiping off altogether.

### Expanding the Stack

A stack of two or more toasts can be expanded into a list, where every toast is shown at its own height with its content:

- **Expand**: tap the stack, or pull it away from the screen edge (down for `top` placement, up for `bottom`).
- **Collapse**: tap a toast, tap outside the toasts, or push a toast back towards the screen edge. The stack also collapses on its own when one toast is left.

While the stack is expanded no toast is dismissed automatically; the timers continue with the time they had left when it collapses. A tap outside the toasts only collapses the stack and does not reach the app. A toast in the list is dismissed with a swipe to the left or right, whatever its `swipeDirection` is; a vertical drag collapses the stack instead.

Expand or collapse the stack from code with `toast.expand()` and `toast.collapse()`:

```tsx
const { toast } = useToast();

toast.expand();

// For example before navigating to another screen
toast.collapse();
```

The list shows the same toasts as the collapsed stack (`maxVisibleToasts`). Turn the feature off with `isExpandable` (`toast.expand()` then does nothing):

```tsx
<HeroUINativeProvider
  config={{
    toast: {
      isExpandable: false,
    },
  }}
>
  {children}
</HeroUINativeProvider>
```

## API Reference

### Toast

| prop                    | type                                                          | default      | description                                                                 |
| ----------------------- | ------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------- |
| `variant`               | `'default' \| 'accent' \| 'success' \| 'warning' \| 'danger'` | `'default'`  | Visual variant of the toast                                                 |
| `placement`             | `'top' \| 'bottom'`                                           | `'top'`      | Placement of the toast on screen                                            |
| `isSwipeable`           | `boolean`                                                     | `true`       | Whether the toast can be swiped to dismiss and dragged with rubber effect   |
| `swipeDirection`        | `'vertical' \| 'horizontal' \| 'both'`                        | `'vertical'` | Direction the toast is swiped in to dismiss it while the stack is collapsed |
| `animation`             | `ToastRootAnimation`                                          | -            | Animation configuration                                                     |
| `isAnimatedStyleActive` | `boolean`                                                     | `true`       | Whether animated styles (react-native-reanimated) are active                |
| `background`            | `React.ReactNode`                                             | -            | Layer rendered behind the content; `null` removes the default layer         |
| `isLoading`             | `boolean`                                                     | `false`      | Whether the toast is loading; `Toast.Indicator` shows a spinner             |
| `className`             | `string`                                                      | -            | Additional CSS class for the toast container                                |
| `...ViewProps`          | `ViewProps`                                                   | -            | All standard React Native View props are supported                          |

#### ToastRootAnimation

Animation configuration for Toast component. Can be:

- `false` or `"disabled"`: Disable only root animations
- `"disable-all"`: Disable all animations including children
- `true` or `undefined`: Use default animations
- `object`: Custom animation configuration

| prop                      | type                                     | default                                                                                                                   | description                                                                      |
| ------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `state`                   | `'disabled' \| 'disable-all' \| boolean` | -                                                                                                                         | Disable animations while customizing properties                                  |
| `opacity.value`           | `[number, number]`                       | `[1, 0]`                                                                                                                  | Opacity interpolation values for fade effect as toasts move beyond visible stack |
| `opacity.timingConfig`    | `WithTimingConfig`                       | `{ duration: 300 }`                                                                                                       | Animation timing configuration for opacity transitions                           |
| `translateY.value`        | `[number, number]`                       | `[0, 10]`                                                                                                                 | Translate Y interpolation values for peek effect of stacked toasts               |
| `translateY.timingConfig` | `WithTimingConfig`                       | `{ duration: 300 }`                                                                                                       | Animation timing configuration for translateY transitions                        |
| `scale.value`             | `[number, number]`                       | `[1, 0.97]`                                                                                                               | Scale interpolation values for depth effect of stacked toasts                    |
| `scale.timingConfig`      | `WithTimingConfig`                       | `{ duration: 300 }`                                                                                                       | Animation timing configuration for scale transitions                             |
| `wiggle.value`            | `number`                                 | `1.035`                                                                                                                   | Scale at the peak of each pulse of the wiggle animation                          |
| `wiggle.timingConfig`     | `WithTimingConfig`                       | `{ duration: 150 }`                                                                                                       | Timing of each half of a pulse; the toast pulses twice                           |
| `entering.top`            | `EntryOrExitLayoutType`                  | `FadeInUp`<br/>`.springify()`<br/>`.withInitialValues({ opacity: 1, transform: [{ translateY: -100 }] })`<br/>`.mass(3)`  | Custom entering animation for top placement                                      |
| `entering.bottom`         | `EntryOrExitLayoutType`                  | `FadeInDown`<br/>`.springify()`<br/>`.withInitialValues({ opacity: 1, transform: [{ translateY: 100 }] })`<br/>`.mass(3)` | Custom entering animation for bottom placement                                   |
| `exiting.top`             | `EntryOrExitLayoutType`                  | Keyframe animation with<br/>`translateY: -100, scale: 0.97, opacity: 0.5`                                                 | Custom exiting animation for top placement                                       |
| `exiting.bottom`          | `EntryOrExitLayoutType`                  | Keyframe animation with<br/>`translateY: 100, scale: 0.97, opacity: 0.5`                                                  | Custom exiting animation for bottom placement                                    |

### Toast.Background

Absolute-fill container behind the toast content, clipped to the toast shape. With no children, the active library theme decides its content.

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom background content (gradient, image, blur)  |
| `className`    | `string`          | -       | Additional CSS class for the background container  |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported |

### Toast.Indicator

Slot for the icon of the toast. While the toast is loading it shows a spinner, colored to match the toast variant. With no children and no loading state it renders nothing.

| prop           | type              | default | description                                                        |
| -------------- | ----------------- | ------- | ------------------------------------------------------------------ |
| `children`     | `React.ReactNode` | -       | Icon shown while the toast is not loading                          |
| `spinnerProps` | `SpinnerProps`    | -       | Props for the [Spinner](../spinner/spinner.md) shown while loading |
| `className`    | `string`          | -       | Additional CSS class for the indicator container                   |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported                 |

### Toast.Title

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Content to be rendered as title                    |
| `className`    | `string`          | -       | Additional CSS classes                             |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported |

### Toast.Description

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Content to be rendered as description              |
| `className`    | `string`          | -       | Additional CSS classes                             |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported |

### Toast.Action

Toast.Action extends all props from [Button](../button/button.md) component. Button variant is automatically determined based on toast variant but can be overridden.

| prop        | type                   | default | description                                                                  |
| ----------- | ---------------------- | ------- | ---------------------------------------------------------------------------- |
| `children`  | `React.ReactNode`      | -       | Content to be rendered as action button label                                |
| `variant`   | `ButtonVariant`        | -       | Button variant. If not provided, automatically determined from toast variant |
| `size`      | `'sm' \| 'md' \| 'lg'` | `'sm'`  | Size of the action button                                                    |
| `className` | `string`               | -       | Additional CSS classes                                                       |

For inherited props including `onPress`, `isDisabled`, and all Button props, see [Button API Reference](../button/button.md#api-reference).

### Toast.Close

Toast.Close extends all props from [Button](../button/button.md) component.

| prop        | type                                | default | description                                    |
| ----------- | ----------------------------------- | ------- | ---------------------------------------------- |
| `children`  | `React.ReactNode`                   | -       | Custom close icon. Defaults to CloseIcon       |
| `iconProps` | `{ size?: number; color?: string }` | -       | Props for the default close icon               |
| `size`      | `'sm' \| 'md' \| 'lg'`              | `'sm'`  | Size of the close button                       |
| `className` | `string`                            | -       | Additional CSS classes                         |
| `onPress`   | `(event: any) => void`              | -       | Custom press handler. Defaults to hiding toast |

For inherited props including `isDisabled` and all Button props, see [Button API Reference](../button/button.md#api-reference).

### ToastProviderProps

Props for configuring toast behavior globally via `HeroUINativeProvider` config prop.

| prop               | type                                                | default | description                                                                                                                                                                 |
| ------------------ | --------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultProps`     | `ToastGlobalConfig`                                 | -       | Global toast configuration used as defaults for all toasts                                                                                                                  |
| `fullWindow`       | `boolean \| FullWindowOptions`                      | `true`  | iOS: render toasts in the full-window overlay so they show above native modals. Pass `{ accessibilityContainerViewIsModal }` for VoiceOver (unstable). No effect on Android |
| `insets`           | `ToastInsets`                                       | -       | Insets for spacing from screen edges (added to safe area insets)                                                                                                            |
| `maxVisibleToasts` | `number`                                            | `3`     | Maximum number of visible toasts before opacity starts fading                                                                                                               |
| `maxToasts`        | `number`                                            | -       | Maximum number of toasts kept at once. A new toast past the limit dismisses the oldest ones, so `1` makes each toast replace the previous one                               |
| `isExpandable`     | `boolean`                                           | `true`  | Whether a tap or a pull away from the screen edge expands the stack into a list                                                                                             |
| `contentWrapper`   | `(children: React.ReactNode) => React.ReactElement` | -       | Custom wrapper function to wrap toast content                                                                                                                               |
| `children`         | `React.ReactNode`                                   | -       | Children to render                                                                                                                                                          |

#### ToastGlobalConfig

Global toast configuration used as defaults for all toasts unless overridden locally.

| prop             | type                                                          | description                                                               |
| ---------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `variant`        | `'default' \| 'accent' \| 'success' \| 'warning' \| 'danger'` | Visual variant of the toast                                               |
| `placement`      | `'top' \| 'bottom'`                                           | Placement of the toast on screen                                          |
| `isSwipeable`    | `boolean`                                                     | Whether the toast can be swiped to dismiss and dragged with rubber effect |
| `swipeDirection` | `'vertical' \| 'horizontal' \| 'both'`                        | Direction the toast is swiped in to dismiss it                            |
| `animation`      | `ToastRootAnimation`                                          | Animation configuration for toast                                         |

#### ToastInsets

Insets for spacing from screen edges. Values are added to safe area insets.

| prop     | type     | default | description                                                                                               |
| -------- | -------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `top`    | `number` | -       | Inset from the top edge in pixels (added to safe area inset). Platform-specific: iOS = 0, Android = 12    |
| `bottom` | `number` | -       | Inset from the bottom edge in pixels (added to safe area inset). Platform-specific: iOS = 6, Android = 12 |
| `left`   | `number` | -       | Inset from the left edge in pixels (added to safe area inset). Default: 12                                |
| `right`  | `number` | -       | Inset from the right edge in pixels (added to safe area inset). Default: 12                               |

### Toast.Progress

Countdown bar bound to the auto-dismiss timer of the toast. Its color follows the toast variant. It renders nothing outside a toast shown by the provider, and when animations are disabled.

| prop           | type                                     | default | description                                        |
| -------------- | ---------------------------------------- | ------- | -------------------------------------------------- |
| `className`    | `string`                                 | -       | Additional CSS class for the track                 |
| `classNames`   | `{ track?: string; indicator?: string }` | -       | Additional CSS classes for the slots               |
| `...ViewProps` | `ViewProps`                              | -       | All standard React Native View props are supported |

## Hooks

### useToast

Hook to access toast functionality. Must be used within a `ToastProvider` (provided by `HeroUINativeProvider`).

| return value     | type           | description                                                             |
| ---------------- | -------------- | ----------------------------------------------------------------------- |
| `toast`          | `ToastManager` | Toast manager: show, hide, update, wiggle, promise, expand and collapse |
| `isToastVisible` | `boolean`      | Whether any toast is currently visible                                  |

#### ToastManager

| method     | type                                                                                        | description                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `show`     | `(options: string \| ToastShowOptions) => string`                                           | Show a toast. Returns the ID of the shown toast. Supports three usage patterns: simple string, config object, or custom component          |
| `hide`     | `(ids?: string \| string[] \| 'all') => void`                                               | Hide one or more toasts. No argument hides the last toast, 'all' hides all toasts, single ID or array of IDs hides specific toast(s)       |
| `update`   | `(id: string, options: string \| ToastUpdateOptions) => boolean`                            | Update a shown toast in place. A string changes the label; an object changes the given fields. Returns `false` when the toast is not shown |
| `wiggle`   | `(id: string) => boolean`                                                                   | Draw attention to a shown toast with a short pulse and restart its timer. Returns `false` when the toast is not shown                      |
| `promise`  | `<T>(promise: Promise<T> \| (() => Promise<T>), options: ToastPromiseOptions<T>) => string` | Show a toast that follows a promise through its loading, success and error states. Returns the ID of the toast                             |
| `expand`   | `() => void`                                                                                | Expand the stack into a list. Needs at least two toasts and an expandable stack                                                            |
| `collapse` | `() => void`                                                                                | Collapse an expanded stack                                                                                                                 |

#### ToastUpdateOptions

The options of `toast.show()` without `id` and `onShow`. Everything is optional; only the given fields change.

#### ToastPromiseOptions

| prop             | type                                                           | default | description                                                                                  |
| ---------------- | -------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `loading`        | `ToastPromiseState`                                            | -       | Toast shown while the promise is pending. Never dismissed automatically                      |
| `success`        | `ToastPromiseState \| ((data: T) => ToastPromiseState)`        | -       | Toast shown when the promise is fulfilled. When omitted, the toast is hidden                 |
| `error`          | `ToastPromiseState \| ((error: unknown) => ToastPromiseState)` | -       | Toast shown when the promise is rejected. When omitted, the toast is hidden                  |
| `duration`       | `number \| 'persistent'`                                       | `4000`  | How long the success or error toast stays. A `duration` in the state itself takes precedence |
| `id`             | `string`                                                       | -       | Optional ID for the toast. A shown toast with this ID is switched to the loading state       |
| `placement`      | `'top' \| 'bottom'`                                            | -       | Placement of the toast, for states shown as default toasts                                   |
| `isSwipeable`    | `boolean`                                                      | -       | Whether the toast can be swiped to dismiss, for states shown as default toasts               |
| `swipeDirection` | `'vertical' \| 'horizontal' \| 'both'`                         | -       | Direction the toast is swiped in to dismiss it                                               |
| `animation`      | `ToastRootAnimation`                                           | -       | Animation configuration, for states shown as default toasts                                  |
| `onShow`         | `() => void`                                                   | -       | Callback function called when the toast is shown                                             |
| `onHide`         | `(reason: ToastHideReason) => void`                            | -       | Called when the toast is hidden, with the [reason](#hide-reason)                             |

`ToastPromiseState` is a string (the label) or the options of `toast.show()` without `id`, `onShow` and `onHide`: a config object or `{ component, duration }`.

#### ToastShowOptions

Options for showing a toast. Can be either a config object with default styling or a custom component.

**When using config object (without component):**

| prop             | type                                                                                                                              | default | description                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `variant`        | `'default' \| 'accent' \| 'success' \| 'warning' \| 'danger'`                                                                     | -       | Visual variant of the toast                                                         |
| `placement`      | `'top' \| 'bottom'`                                                                                                               | -       | Placement of the toast on screen                                                    |
| `isSwipeable`    | `boolean`                                                                                                                         | -       | Whether the toast can be swiped to dismiss                                          |
| `swipeDirection` | `'vertical' \| 'horizontal' \| 'both'`                                                                                            | -       | Direction the toast is swiped in to dismiss it                                      |
| `animation`      | `ToastRootAnimation \| false \| "disabled" \| "disable-all"`                                                                      | -       | Animation configuration for toast                                                   |
| `duration`       | `number \| 'persistent'`                                                                                                          | `4000`  | Duration in milliseconds before auto-hide. Set to 'persistent' to prevent auto-hide |
| `id`             | `string`                                                                                                                          | -       | Optional ID for the toast. If not provided, one will be generated                   |
| `label`          | `string`                                                                                                                          | -       | Label text for the toast                                                            |
| `description`    | `string`                                                                                                                          | -       | Description text for the toast                                                      |
| `actionLabel`    | `string`                                                                                                                          | -       | Action button label text                                                            |
| `onActionPress`  | `(helpers: { show: (options: string \| ToastShowOptions) => string; hide: (ids?: string \| string[] \| 'all') => void }) => void` | -       | Called when the action button is pressed. `hide()` without an ID hides this toast   |
| `icon`           | `React.ReactNode`                                                                                                                 | -       | Icon element to display in the toast                                                |
| `isLoading`      | `boolean`                                                                                                                         | `false` | Show a spinner in place of the icon and hold auto-hide until it is `false` again    |
| `hasProgress`    | `boolean`                                                                                                                         | `false` | Show a countdown bar that runs down with the toast's `duration`                     |
| `onShow`         | `() => void`                                                                                                                      | -       | Callback function called when the toast is shown                                    |
| `onHide`         | `(reason: ToastHideReason) => void`                                                                                               | -       | Called when the toast is hidden, with the [reason](#hide-reason)                    |

**When using custom component:**

| prop        | type                                                 | default | description                                                                         |
| ----------- | ---------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `id`        | `string`                                             | -       | Optional ID for the toast. If not provided, one will be generated                   |
| `component` | `(props: ToastComponentProps) => React.ReactElement` | -       | A function that receives toast props and returns a React element                    |
| `duration`  | `number \| 'persistent'`                             | `4000`  | Duration in milliseconds before auto-hide. Set to 'persistent' to prevent auto-hide |
| `onShow`    | `() => void`                                         | -       | Callback function called when the toast is shown                                    |
| `onHide`    | `(reason: ToastHideReason) => void`                  | -       | Called when the toast is hidden, with the [reason](#hide-reason)                    |

## Accessibility

- **Announcements**: a toast is announced to screen readers when it is shown, and again when its text changes (for example when a promise toast settles). Android uses a live region; on iOS, where live regions do not exist, the title and description are posted as a VoiceOver announcement.
- **Priority**: a `danger` toast is an alert (`role="alert"`, `aria-live="assertive"`) and interrupts what the screen reader is saying. Every other toast is a status message (`role="status"`, `aria-live="polite"`) and waits its turn. Pass `role` and `aria-live` to `Toast` to override this.
- **Custom text**: the announcement on iOS reads `Toast.Title` and `Toast.Description` when their children are plain text. For a custom toast with other content, pass `aria-label` to `Toast` with the text to announce.
- **Stacked toasts**: a toast behind the front toast does not show its content, so it is hidden from screen readers too. It is announced when it comes to the front. In an [expanded stack](#expanding-the-stack) every toast is reachable.

```tsx
// A custom toast with its own announcement text and priority
<Toast aria-label="Upload failed, 3 files" aria-live="assertive" {...props}>
  <UploadErrorSummary />
</Toast>
```

## Special Notes

### Auto-Dismiss Timers

The auto-dismiss timer of a toast stops in these cases, and later continues with the time that was left:

- while the app is not active (in the background, or inactive on iOS, for example under the app switcher), so a toast does not expire unseen,
- while the user holds or drags the toast,
- while the stack is [expanded](#expanding-the-stack),
- while the toast is [loading](#loading-state) (the full duration starts when loading ends).

### Showing Many Toasts

Toasts that are pushed behind the visible stack (beyond `maxVisibleToasts`) are fully transparent, so only the visible stack and the one toast fading out behind it are mounted. The others stay queued with their auto-dismiss timers running and mount again, without an entering animation, once toasts in front of them are dismissed. Calling `toast.show()` many times in a row therefore keeps the rendering cost bounded by `maxVisibleToasts`.

To drop older toasts instead of queueing them, set `maxToasts`. With `maxToasts={1}` every new toast replaces the previous one: the old toast plays its exit animation and its `onHide` runs, and it does not come back when the new toast is dismissed.

Stack positions and heights live in Reanimated shared values and are animated on the UI thread: showing or dismissing a toast mounts or unmounts only that toast, and the toasts already on screen do not re-render. Toasts built from a string or config object never re-render when their position changes; a custom `component` toast re-renders when its `index` changes, since it receives the live `index` in its props. Only the front toast lays out at its natural height; the toasts behind it spring to that height and their content fades out, so only their surface shows in the stack. Because nothing is painted over the surface, the stack works with any background: a gradient, an image, a blur or a translucent color. While the front toast is dragged, the toast behind it takes its own height and shows its content, so it is readable as the front one is swiped away.

The `toast` object returned by `useToast()` is referentially stable, so showing or hiding a toast does not re-render the components that call the hook. A component re-renders when the first toast appears or the last one leaves only if it reads `isToastVisible`.

While a toast is being dragged, its auto-dismiss timer is paused and resumes with the time it had left when the toast is released. The toast overlay stays mounted for a moment after the last toast is hidden, so its exit animation can finish.

### Element Inspector (iOS)

Toasts render in react-native-screens' full-window overlay on iOS (`fullWindow`, on by default), so they show above native modals. While toasts are visible, the React Native element inspector can't select elements behind them. To inspect, set `fullWindow: false` on `ToastProvider` (via `config.toast` when using HeroUINativeProvider). Tradeoff: toasts then render below native modals.
