# Popover

Displays a floating content panel anchored to a trigger element with placement and alignment options.

## Import

```tsx
import { Popover } from 'heroui-native';
```

## Anatomy

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content>
      <Popover.Arrow />
      <Popover.Close />
      <Popover.Title>...</Popover.Title>
      <Popover.Description>...</Popover.Description>
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

- **Popover**: Main container that manages open/close state, positioning, and provides context to child components.
- **Popover.Trigger**: Clickable element that toggles popover visibility. Wraps any child element with press handlers.
- **Popover.Portal**: Renders popover content in a portal layer above other content. Ensures proper stacking and positioning.
- **Popover.Overlay**: Optional background overlay. Can be transparent or semi-transparent to capture outside clicks.
- **Popover.Content**: Container for popover content with positioning, styling, and collision detection. Supports both popover and bottom-sheet presentations.
- **Popover.Arrow**: Optional arrow element pointing to the trigger. Automatically positioned based on placement.
- **Popover.Close**: Close button for the popover. Can accept custom children or uses default close icon.
- **Popover.Title**: Optional title text with pre-styled typography.
- **Popover.Description**: Optional description text with muted styling.

## Usage

### Basic Usage

The Popover component uses compound parts to create floating content panels.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover">...</Popover.Content>
  </Popover.Portal>
</Popover>
```

### With Title and Description

Structure popover content with title and description for better information hierarchy.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover">
      <Popover.Close />
      <Popover.Title>...</Popover.Title>
      <Popover.Description>...</Popover.Description>
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

### With Arrow

Add an arrow pointing to the trigger element for better visual connection.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover" placement="top">
      <Popover.Arrow />
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

> **Note:** When using `<Popover.Arrow />`, you need to apply a border to `Popover.Content`, for instance using the `border border-border` class. This ensures the arrow visually connects properly with the content border.

The arrow's colors are classes. If you change the content's background or border, match them with `fillClassName` and `strokeClassName`:

```tsx
<Popover.Content
  presentation="popover"
  className="bg-surface border border-accent"
>
  <Popover.Arrow
    fillClassName="accent-surface"
    strokeClassName="accent-accent"
  />
  ...
</Popover.Content>
```

### Width Control

Control the width of the popover content using the `width` prop.

```tsx
{
  /* Fixed width in pixels */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover" width={320}>
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Match trigger width */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover" width="trigger">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Full width (100%) */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover" width="full">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Auto-size to content (default) */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover" width="content-fit">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>;
```

### BottomSheet Presentation

Use bottom sheet presentation for mobile-optimized interaction patterns.

> **Important:** The `presentation` prop on `Popover.Content` must match the `presentation` prop on `Popover.Root`. In development mode, a mismatch will throw an error.

```tsx
<Popover presentation="bottom-sheet">
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="bottom-sheet">
      <Popover.Title>...</Popover.Title>
      <Popover.Description>...</Popover.Description>
      <Button>Close</Button>
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

### Placement Options

Control where the popover appears relative to the trigger element.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Content presentation="popover" placement="left">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

### Alignment Options

Fine-tune content alignment along the placement axis.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Content presentation="popover" placement="top" align="start">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

### Content Motion

The content mounts hidden while it is measured and placed, then enters: it fades in, grows from 0.97 and slides in from the trigger over 200 ms. It carries `data-ready` (`false` until placed), so the look it enters from is a class:

```tsx
<Popover.Content
  presentation="popover"
  className="data-[ready=false]:scale-90 data-[ready=false]:opacity-0"
>
  ...
</Popover.Content>
```

`animation` times the entrance and the exit (a 150 ms fade and slide back). `entering` / `exiting` take a timing for one direction, or a preset that replaces it:

```tsx
import { ZoomIn, ZoomOut } from 'react-native-reanimated';

{
  /* A bouncier entrance and exit */
}
<Popover.Content
  presentation="popover"
  animation={{ duration: 300, bounce: 0.2 }}
>
  ...
</Popover.Content>;

{
  /* A spring in, a quick curve out */
}
<Popover.Content
  presentation="popover"
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Popover.Content>;

{
  /* Presets */
}
<Popover.Content
  presentation="popover"
  animation={{ entering: ZoomIn, exiting: ZoomOut }}
>
  ...
</Popover.Content>;

{
  /* No motion */
}
<Popover.Content presentation="popover" animation={false}>
  ...
</Popover.Content>;
```

### Programmatic control

```tsx
// Open or close popover programmatically using ref
const popoverRef = useRef<PopoverTriggerRef>(null);

// Open programmatically
popoverRef.current?.open();

// Close programmatically
popoverRef.current?.close();

// Full example
<Popover>
  <Popover.Trigger ref={popoverRef} render={<Button />}>
    Trigger
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content presentation="popover">
      <Text>Content</Text>
      <Button onPress={() => popoverRef.current?.close()}>Close</Button>
    </Popover.Content>
  </Popover.Portal>
</Popover>;
```

## Example

```tsx
import { Ionicons } from '@expo/vector-icons';
import { Button, Popover, useThemeColor } from 'heroui-native';
import { Text, View } from 'react-native';

export default function PopoverExample() {
  const themeColorMuted = useThemeColor('muted');

  return (
    <Popover>
      <Popover.Trigger render={<Button variant="tertiary" size="sm" />}>
        <Ionicons name="information-circle" size={20} color={themeColorMuted} />
        <Button.Label>Show Info</Button.Label>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Overlay />
        <Popover.Content
          presentation="popover"
          width={320}
          className="gap-1 rounded-xl px-6 py-4"
        >
          <Popover.Close className="absolute top-3 right-3 z-50" />
          <Popover.Title>Information</Popover.Title>
          <Popover.Description>
            This popover includes a title and description to provide more
            structured information to users.
          </Popover.Description>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/popover.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

| Attribute       | `true` when                                               | Parts             |
| --------------- | --------------------------------------------------------- | ----------------- |
| `data-open`     | The popover is open                                       | `Popover.Trigger` |
| `data-disabled` | The trigger or the root is disabled                       | `Popover.Trigger` |
| `data-ready`    | The content is measured and placed (popover presentation) | `Popover.Content` |

```tsx
<Popover.Trigger className="data-[open=true]:opacity-70">...</Popover.Trigger>
```

With `render`, the rendered element receives the trigger's attributes, and a render function gets them as state (`isOpen`, `isDisabled`).

## API Reference

### Popover

| prop            | type                                               | default     | description                                                               |
| --------------- | -------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| `children`      | `ReactNode`                                        | -           | Children elements to be rendered inside the popover                       |
| `isOpen`        | `boolean`                                          | -           | Whether the popover is open (controlled mode)                             |
| `isDefaultOpen` | `boolean`                                          | -           | The open state of the popover when initially rendered (uncontrolled mode) |
| `onOpenChange`  | `(isOpen: boolean) => void`                        | -           | Callback when the popover open state changes                              |
| `animation`     | `MotionDisableAllAnimation`                        | -           | `"disable-all"` turns motion off for the popover and its parts            |
| `presentation`  | `'popover' \| 'bottom-sheet'`                      | `'popover'` | Presentation mode for the popover content                                 |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -           | Replaces the element this part renders; its children stay on the part     |
| `...ViewProps`  | `ViewProps`                                        | -           | All standard React Native View props are supported                        |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the popover and every part inside it
- `undefined`: default motion

### Popover.Trigger

| prop                | type                                               | default | description                                                           |
| ------------------- | -------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `children`          | `ReactNode`                                        | -       | The trigger element content                                           |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open` and `data-disabled`   |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported               |

### Popover.Portal

| prop           | type                           | default | description                                                                                                                                                                                                        |
| -------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`     | `ReactNode`                    | -       | The portal content (required)                                                                                                                                                                                      |
| `hostName`     | `string`                       | -       | Optional name of the host element for the portal                                                                                                                                                                   |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false` | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the popover is positioned relative to the window. No effect on Android |
| `forceMount`   | `boolean`                      | -       | Whether to force mount the component in the DOM                                                                                                                                                                    |
| `className`    | `string`                       | -       | Additional CSS classes for the portal container                                                                                                                                                                    |
| `...ViewProps` | `ViewProps`                    | -       | All standard React Native View props are supported                                                                                                                                                                 |

### Popover.Overlay

| prop                    | type                                               | default | description                                                           |
| ----------------------- | -------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `className`             | `string`                                           | -       | Additional CSS classes for the overlay                                |
| `closeOnPress`          | `boolean`                                          | `true`  | Whether to close the popover when overlay is pressed                  |
| `forceMount`            | `boolean`                                          | -       | Whether to force mount the component in the DOM                       |
| `animation`             | `PopoverOverlayAnimation`                          | -       | Animation configuration                                               |
| `render`                | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part |
| `...Animated.ViewProps` | `Animated.ViewProps`                               | -       | All Reanimated Animated.View props are supported                      |

#### PopoverOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type                              | default                        | description                                                                          |
| ---------- | --------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, `{ duration: 200 }`  | A timing for the default fade-in only, or your own preset (it keeps its own timing)  |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, `{ duration: 150 }` | A timing for the default fade-out only, or your own preset (it keeps its own timing) |

The overlay's strength is its color: `className="bg-black/40"`. In the dialog and bottom-sheet presentations its opacity follows the content and the swipe, on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. `animation={false}` keeps it fully shown while open, for a backdrop that animates itself.

### Popover.Content (Popover Presentation)

| prop                      | type                                               | default         | description                                                                                             |
| ------------------------- | -------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------- |
| `children`                | `ReactNode`                                        | -               | The popover content                                                                                     |
| `presentation`            | `'popover'`                                        | `'popover'`     | Presentation mode - must match Popover.Root presentation prop. When not provided, defaults to 'popover' |
| `width`                   | `number \| 'trigger' \| 'content-fit' \| 'full'`   | `'content-fit'` | Width sizing strategy for the content                                                                   |
| `placement`               | `'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`      | Placement of the popover relative to trigger                                                            |
| `align`                   | `'start' \| 'center' \| 'end'`                     | `'center'`      | Alignment along the placement axis                                                                      |
| `avoidCollisions`         | `boolean`                                          | `true`          | Whether to flip placement when close to viewport edges                                                  |
| `offset`                  | `number`                                           | `9`             | Distance from trigger element in pixels                                                                 |
| `alignOffset`             | `number`                                           | `0`             | Offset along the alignment axis in pixels                                                               |
| `disablePositioningStyle` | `boolean`                                          | `false`         | Whether to disable automatic positioning styles                                                         |
| `forceMount`              | `boolean`                                          | -               | Whether to force mount the component in the DOM                                                         |
| `insets`                  | `Insets`                                           | -               | Screen edge insets to respect when positioning                                                          |
| `className`               | `string`                                           | -               | Classes for the content container. It carries `data-ready` (`false` while it is measured and placed)    |
| `animation`               | `PopupPopoverContentAnimation`                     | -               | How the content enters and exits                                                                        |
| `render`                  | `ReactElement \| ((props, state) => ReactElement)` | -               | Replaces the element this part renders; its children stay on the part                                   |
| `...Animated.ViewProps`   | `Animated.ViewProps`                               | -               | All Reanimated Animated.View props are supported                                                        |

### Popover.Content (BottomSheet Presentation)

| prop                        | type                                 | default    | description                                                                                                 |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------- |
| `children`                  | `ReactNode`                          | -          | The bottom sheet content                                                                                    |
| `presentation`              | `'bottom-sheet'`                     | -          | Presentation mode - must be 'bottom-sheet' and match Popover.Root presentation prop (required)              |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                        |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the content container                                                            |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`        |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                       |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name` and TrueSheet's own `presentation` |

The sheet is presented when the Popover opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Popover. Requires `@lodev09/react-native-true-sheet`.

#### PopupPopoverContentAnimation

How the content enters and exits (popover presentation).

- `undefined`: default motion
- `false`: the content appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below. `entering` / `exiting` take a timing for one direction or a preset

| property    | animates                                                                                                        | default                                 |
| ----------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `opacity`   | The entrance's fade                                                                                             | `{ duration: 200, easing: 'ease-out' }` |
| `transform` | The entrance's scale and slide                                                                                  | `{ duration: 200, easing: 'ease-out' }` |
| `entering`  | A timing for the entrance only, or a layout animation preset that replaces it (played once placed)              | -                                       |
| `exiting`   | A timing for the exit only (a fade and slide back toward the trigger over 150 ms), or a preset that replaces it | -                                       |

### Popover.Arrow

| prop                  | type                                     | default            | description                                                                                       |
| --------------------- | ---------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `className`           | `string`                                 | -                  | Additional CSS classes for the arrow                                                              |
| `height`              | `number`                                 | `12`               | Height of the arrow in pixels                                                                     |
| `width`               | `number`                                 | `20`               | Width of the arrow in pixels                                                                      |
| `fill`                | `string`                                 | -                  | Fill color of the arrow; wins over `fillClassName`                                                |
| `stroke`              | `string`                                 | -                  | Stroke (border) color of the arrow; wins over `strokeClassName`                                   |
| `fillClassName`       | `string`                                 | `'accent-overlay'` | Classes for the fill: an `accent-*` class becomes its color. Match it to the content's background |
| `strokeClassName`     | `string`                                 | `'accent-border'`  | Classes for the stroke: an `accent-*` class becomes its color. Match it to the content's border   |
| `strokeWidth`         | `number`                                 | `1`                | Stroke width of the arrow border in pixels                                                        |
| `strokeBaselineInset` | `number`                                 | `1`                | Baseline inset in pixels for stroke alignment                                                     |
| `placement`           | `'top' \| 'bottom' \| 'left' \| 'right'` | -                  | Placement of the popover (inherited from content)                                                 |
| `children`            | `ReactNode`                              | -                  | Custom arrow content (replaces default SVG arrow)                                                 |
| `style`               | `StyleProp<ViewStyle>`                   | -                  | Additional styles for the arrow container                                                         |
| `...ViewProps`        | `ViewProps`                              | -                  | All standard React Native View props are supported                                                |

### Popover.Close

Popover.Close extends [CloseButton](../close-button/close-button.md) and automatically handles popover dismissal when pressed.

### Popover.Title

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | The title text content                             |
| `className`    | `string`    | -       | Additional CSS classes for the title               |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported |

### Popover.Description

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | The description text content                       |
| `className`    | `string`    | -       | Additional CSS classes for the description         |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported |

## Hooks

### usePopover

Hook to access popover context values within custom components or compound components.

```tsx
import { usePopover } from 'heroui-native';

const CustomContent = () => {
  const { isOpen, onOpenChange, triggerPosition } = usePopover();
  // ... your implementation
};
```

**Returns:** `UsePopoverReturn`

| property             | type                                                | description                                                       |
| -------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| `isOpen`             | `boolean`                                           | Whether the popover is currently open                             |
| `onOpenChange`       | `(open: boolean) => void`                           | Callback function to change the popover open state                |
| `isDefaultOpen`      | `boolean \| undefined`                              | Whether the popover should be open by default (uncontrolled mode) |
| `isDisabled`         | `boolean \| undefined`                              | Whether the popover is disabled                                   |
| `triggerPosition`    | `LayoutPosition \| null`                            | The position of the trigger element relative to the viewport      |
| `setTriggerPosition` | `(triggerPosition: LayoutPosition \| null) => void` | Function to update the trigger element's position                 |
| `contentLayout`      | `LayoutRectangle \| null`                           | The layout measurements of the popover content                    |
| `setContentLayout`   | `(contentLayout: LayoutRectangle \| null) => void`  | Function to update the content layout measurements                |
| `nativeID`           | `string`                                            | Unique identifier for the popover instance                        |

**Note:** This hook must be used within a `Popover` component. It will throw an error if called outside of the popover context.

### usePopoverAnimation

Hook to access popover animation state values within custom components or compound components.

```tsx
import { usePopoverAnimation } from 'heroui-native';

const CustomContent = () => {
  const { progress, isDragging } = usePopoverAnimation();
  // ... your implementation
};
```

**Returns:** `UsePopoverAnimationReturn`

| property     | type                   | description                                                        |
| ------------ | ---------------------- | ------------------------------------------------------------------ |
| `progress`   | `SharedValue<number>`  | Progress value for the popover animation (0=idle, 1=open, 2=close) |
| `isDragging` | `SharedValue<boolean>` | Dragging state shared value                                        |

**Note:** This hook must be used within a `Popover` component. It will throw an error if called outside of the popover animation context.

## Special Notes

### Native Modal

Inside a screen presented as a native modal (`presentation: 'modal' | 'formSheet' | 'pageSheet'`) or a React Native `<Modal>`, wrap the screen's root with `PortalScope`. This is required on iOS and Android: without it the popover renders in the app root, behind the modal. Inside the scope it renders in the modal, in the modal's coordinate space, so it opens next to its trigger without an `offset` workaround:

```tsx
import { PortalScope } from 'heroui-native';

export default function FormSheetScreen() {
  return (
    <PortalScope>
      <Popover>{/* ... */}</Popover>
    </PortalScope>
  );
}
```

`fullWindow` on `Popover.Portal` (iOS) also renders above native modals, but positions the popover relative to the window while its trigger is measured relative to the modal, so it can open away from its trigger. Use `PortalScope` inside native modals.
