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

- **Popover**: Main container that manages open/close state, the presentation and dismissal, and provides context to child components.
- **Popover.Trigger**: Pressable element that toggles the popover. It shows that the popover is open: by default it scales down while open.
- **Popover.Portal**: Renders popover content in a portal layer above other content. Its layer closes the popover on an outside press.
- **Popover.Overlay**: Optional backdrop behind the content. It is visual only: transparent by default, and presses go through it.
- **Popover.Content**: Container for popover content with positioning, styling, and collision detection. It is shown as the presentation set on `Popover`: a popover, a dialog or a bottom sheet.
- **Popover.ContentBackground**: Layer behind the content. Rendered by default; replaced through the `background` prop of `Popover.Content`.
- **Popover.Arrow**: Optional arrow element pointing to the trigger. It follows the side the content ended on.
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
    <Popover.Content>...</Popover.Content>
  </Popover.Portal>
</Popover>
```

The popover closes on an outside press, the Android back button and the accessibility escape gesture, with or without `Popover.Overlay`. `isDismissable={false}` on `Popover` turns all of them off.

### With Title and Description

Structure popover content with title and description for better information hierarchy.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content>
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
    <Popover.Content placement="top">
      <Popover.Arrow />
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

The arrow points at the center of the trigger. It sits on the side the content ended on: when the content flips to the other side of the trigger, the arrow follows. The `placement` prop of `Popover.Arrow` overrides that.

By default the arrow has the content's default color and no stroke, like the content, which has no border. The arrow's colors are classes. If you change the content's background, match it with `fillClassName`; if you give the content a border, give the arrow its color with `strokeClassName` (and its width with `strokeWidth`):

```tsx
<Popover.Content className="bg-surface border border-accent">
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
    <Popover.Content width={320}>...</Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Match trigger width */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content width="trigger">...</Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Full width (100%) */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content width="full">...</Popover.Content>
  </Popover.Portal>
</Popover>;

{
  /* Auto-size to content (default) */
}
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content width="content-fit">...</Popover.Content>
  </Popover.Portal>
</Popover>;
```

### Presentations

The `presentation` prop of `Popover` decides how the content is shown:

- `popover` (default): a card anchored to the trigger
- `dialog`: a card centered on the screen
- `bottom-sheet`: a native sheet

> **Important:** `presentation` is set on `Popover` only. `Popover.Content` has one set of props: it takes the props of the popover presentation directly (`placement`, `align`, `width`, …), the dialog's props in `dialogProps` and the sheet's props in `bottomSheetProps`. Each group is used only in its presentation.

### BottomSheet Presentation

Use bottom sheet presentation for mobile-optimized interaction patterns. The sheet dims the screen natively, so `Popover.Overlay` renders nothing here.

```tsx
<Popover presentation="bottom-sheet">
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Content>
      <Popover.Title>...</Popover.Title>
      <Popover.Description>...</Popover.Description>
      <Button>Close</Button>
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

The sheet's own props (`detents`, `dimmed`, `backgroundClassName`, …) go in `bottomSheetProps`:

```tsx
<Popover.Content bottomSheetProps={{ detents: [0.5, 1] }}>...</Popover.Content>
```

The sheet has its own look: of the content's props only `children` and `bottomSheetProps` are used here. `className`, `style`, `background` and `animation` of `Popover.Content` do not reach the sheet.

### Dialog Presentation

Use dialog presentation to show the content as a card centered on the screen. The content can be swiped down to dismiss, and it moves up to stay clear of the keyboard.

```tsx
<Popover presentation="dialog">
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay className="bg-black/40" />
    <Popover.Content>
      <Popover.Close />
      <Popover.Title>...</Popover.Title>
      <Popover.Description>...</Popover.Description>
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

The props that only the dialog takes go in `dialogProps`:

```tsx
<Popover.Content dialogProps={{ isSwipeable: false, avoidKeyboard: false }}>
  ...
</Popover.Content>
```

`className`, `style`, `background` and `animation` of `Popover.Content` style the card as in the popover presentation. The placement props (`placement`, `align`, `offset`, `width`, …) are not used: the portal lays the card out.

### Switching Presentations

The presentation can change while the same `Popover.Content` carries the props of each one. Here the content is a popover on a wide screen and a bottom sheet on a narrow one:

```tsx
const { width } = useWindowDimensions();
const presentation = width >= 768 ? 'popover' : 'bottom-sheet';

<Popover presentation={presentation}>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content
      placement="bottom"
      align="start"
      width={320}
      bottomSheetProps={{ detents: [0.5, 1] }}
    >
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>;
```

### Placement Options

Control where the popover appears relative to the trigger element. `placement` is the preferred side. When there is no room for the content there, it flips to the other side of the trigger, shifts along the edge to stay on screen, and limits its height to the room that is left. With too little room on both sides it covers its trigger. The space above the keyboard counts as the room. `avoidCollisions={false}` turns all of this off.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Content placement="left">...</Popover.Content>
  </Popover.Portal>
</Popover>
```

### Alignment Options

Fine-tune content alignment along the placement axis.

```tsx
<Popover>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Content placement="top" align="start">
      ...
    </Popover.Content>
  </Popover.Portal>
</Popover>
```

### Content Motion

The content carries `data-open`. It mounts with its hidden look (`data-open` is `false`) while it is measured and placed, then transitions to its open look. Closing transitions back to the hidden look. By default the hidden look is transparent and `scale-90`, and the content grows from its trigger: the component sets the transform origin.

The hidden look is a class, so you change it with `data-[open=false]:` classes:

```tsx
<Popover.Content className="data-[open=false]:scale-75">...</Popover.Content>
```

`animation` times the transition. By default the entrance fades over 150 ms and scales with a spring (`{ duration: 300, bounce: 0.1 }`), and the exit takes 150 ms. A timing at the top level applies to both directions; `entering` / `exiting` take a timing for one direction; `opacity` and `transform` time one property:

```tsx
{
  /* A bouncier entrance and exit */
}
<Popover.Content animation={{ duration: 300, bounce: 0.2 }}>
  ...
</Popover.Content>;

{
  /* A spring in, a quick curve out */
}
<Popover.Content
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Popover.Content>;

{
  /* A slower fade, the default scale */
}
<Popover.Content animation={{ opacity: { duration: 250 } }}>
  ...
</Popover.Content>;

{
  /* No motion */
}
<Popover.Content animation={false}>...</Popover.Content>;
```

The dialog presentation works the same way: `data-[open=false]:` classes for the hidden look, and `animation` for the timing.

### Programmatic Control

The ref of `Popover` is its view with four methods: `open()`, `close()`, `toggle()` and `isOpen()`. Use it to control the popover from outside its tree without holding its open state. In controlled mode (`isOpen`) the methods ask through `onOpenChange`.

```tsx
const popoverRef = useRef<PopoverRootRef>(null);

<Button onPress={() => popoverRef.current?.open()}>Open</Button>

<Popover ref={popoverRef}>
  <Popover.Trigger>...</Popover.Trigger>
  <Popover.Portal>
    <Popover.Overlay />
    <Popover.Content>
      <Button onPress={() => popoverRef.current?.close()}>Close</Button>
    </Popover.Content>
  </Popover.Portal>
</Popover>;
```

Inside the popover, [`usePopover`](#usepopover) gives the same methods.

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
        <Popover.Content width={320} className="gap-1 rounded-xl px-6 py-4">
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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/popover.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, so you style a state with a `data-[name=value]:` class. A flag is always `"true"` or `"false"`; `data-side` and `data-align` hold a name. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

| Attribute          | Value                                                                                                           | Parts                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `data-open`        | `true` while the popover is open                                                                                | `Popover.Trigger`                                    |
| `data-disabled`    | `true` when the trigger or the root is disabled                                                                 | `Popover.Trigger`                                    |
| `data-pressed`     | `true` while the trigger is pressed                                                                             | `Popover.Trigger` (without `render`)                 |
| `data-open`        | `true` once the content is placed and shown. `false` while it is measured and placed, and again while it closes | `Popover.Content` (popover and dialog presentations) |
| `data-side`        | `top`, `bottom`, `left` or `right`: the side of the trigger the content ended on, after a flip                  | `Popover.Content` (popover presentation)             |
| `data-align`       | `start`, `center` or `end`: the alignment of the content                                                        | `Popover.Content` (popover presentation)             |
| `data-nested-open` | `true` while a popup opened from the content is on top of it                                                    | `Popover.Content` (popover presentation)             |

```tsx
<Popover.Trigger className="data-[open=true]:opacity-70">...</Popover.Trigger>
```

By default the trigger scales down to `scale-95` while the popover is open. `data-[open=true]:scale-100` keeps it still:

```tsx
<Popover.Trigger className="data-[open=true]:scale-100">...</Popover.Trigger>
```

On the content, `data-[open=false]:` classes are its hidden look (see [Content Motion](#content-motion)), and `data-[side=…]:` classes follow the side it ended on:

```tsx
<Popover.Content className="data-[side=top]:rounded-b-lg data-[side=bottom]:rounded-t-lg">
  ...
</Popover.Content>
```

With `render`, the rendered element receives the part's attributes, and a render function gets them as state (`isOpen`, `isDisabled` on the trigger; `isOpen`, `side`, `align`, `isNestedOpen` on the content).

## API Reference

### Popover

| prop            | type                                               | default     | description                                                                                                                                                                                 |
| --------------- | -------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`      | `ReactNode`                                        | -           | Children elements to be rendered inside the popover                                                                                                                                         |
| `isOpen`        | `boolean`                                          | -           | Whether the popover is open (controlled mode)                                                                                                                                               |
| `isDefaultOpen` | `boolean`                                          | -           | The open state of the popover when initially rendered (uncontrolled mode)                                                                                                                   |
| `onOpenChange`  | `(isOpen: boolean) => void`                        | -           | Callback when the popover open state changes                                                                                                                                                |
| `isDisabled`    | `boolean`                                          | `false`     | Whether the popover's triggers are disabled                                                                                                                                                 |
| `isDismissable` | `boolean`                                          | `true`      | Whether an outside press, the Android back button and the accessibility escape gesture close the popover. In the dialog presentation it also decides whether the content can be swiped away |
| `presentation`  | `'popover' \| 'dialog' \| 'bottom-sheet'`          | `'popover'` | How the content is shown: a card anchored to the trigger, a card centered on the screen, or a native sheet                                                                                  |
| `animation`     | `MotionDisableAllAnimation`                        | -           | `"disable-all"` turns motion off for the popover and its parts                                                                                                                              |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -           | Replaces the element this part renders; its children stay on the part                                                                                                                       |
| `ref`           | `Ref<PopoverRootRef>`                              | -           | The root's view, with `open()`, `close()`, `toggle()` and `isOpen()` to control the popover from outside                                                                                    |
| `...ViewProps`  | `ViewProps`                                        | -           | All standard React Native View props are supported                                                                                                                                          |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the popover and every part inside it
- `undefined`: default motion

### Popover.Trigger

| prop                | type                                               | default | description                                                                                                        |
| ------------------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `children`          | `ReactNode`                                        | -       | The trigger element content                                                                                        |
| `isDisabled`        | `boolean`                                          | -       | Whether the trigger is disabled. A disabled `Popover` disables every trigger                                       |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open` and `data-disabled`, and `data-pressed` when it renders itself     |
| `animation`         | `PopoverTriggerAnimation`                          | -       | How the trigger moves between states (its open look). Not used with `render`: the rendered element animates itself |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                              |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported, except `disabled` (use `isDisabled`)                      |

The trigger reports `aria-expanded`. Its ref still has `open()` and `close()`; they are deprecated in favor of the root's ref.

#### PopoverTriggerAnimation

- `undefined`: default motion
- `false`: the look changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

Tuned timings:

| property    | animates                            | default                          |
| ----------- | ----------------------------------- | -------------------------------- |
| `transform` | The scale while the popover is open | `{ duration: 300, bounce: 0.1 }` |

### Popover.Portal

| prop           | type                           | default     | description                                                                                                                                                                                                        |
| -------------- | ------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`     | `ReactNode`                    | -           | The portal content (required)                                                                                                                                                                                      |
| `hostName`     | `string`                       | -           | Optional name of the host element for the portal                                                                                                                                                                   |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false`     | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the popover is positioned relative to the window. No effect on Android |
| `forceMount`   | `true`                         | -           | Keeps the content mounted while the popover is closed                                                                                                                                                              |
| `dismissLabel` | `string`                       | `'Dismiss'` | What screen readers call the area around the content that closes the popover                                                                                                                                       |
| `className`    | `string`                       | -           | Additional CSS classes for the portal's layer                                                                                                                                                                      |
| `style`        | `StyleProp<ViewStyle>`         | -           | Additional styles for the portal's layer                                                                                                                                                                           |

The portal's layer fills its host and closes the popover on a press outside the content. No `Popover.Overlay` is needed for that. In the dialog presentation the layer centers the content and adds a padding around it (`p-5`); change it with `className`.

In the bottom-sheet presentation the sheet presents natively, so the children render in place and the portal's props are not used.

### Popover.Overlay

| prop           | type                      | default | description                                           |
| -------------- | ------------------------- | ------- | ----------------------------------------------------- |
| `className`    | `string`                  | -       | Additional CSS classes for the overlay                |
| `style`        | `StyleProp<ViewStyle>`    | -       | Additional styles for the overlay                     |
| `animation`    | `PopoverOverlayAnimation` | -       | How the overlay fades as the popover opens and closes |
| `...ViewProps` | `ViewProps`               | -       | All standard React Native View props are supported    |

The overlay is visual only: it is a view, and presses go through it to the portal's layer, which closes the popover. It is transparent by default. Its strength is its color: `className="bg-black/40"`.

The fade runs on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. In the dialog presentation the overlay also fades as the content is swiped away. In the bottom-sheet presentation it renders nothing: the sheet dims the screen natively.

#### PopoverOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type     | default                                    | description                    |
| ---------- | -------- | ------------------------------------------ | ------------------------------ |
| `entering` | `Motion` | `{ duration: 200, easing: 'ease-in-out' }` | A timing for the fade-in only  |
| `exiting`  | `Motion` | `{ duration: 150, easing: 'ease-in-out' }` | A timing for the fade-out only |

### Popover.Content

The content is shown as the presentation set on `Popover`. Its direct props are those of the popover presentation; `dialogProps` and `bottomSheetProps` hold what only the other two take. A description names the presentations a prop is used in when that is not all three.

| prop                      | type                                               | default                              | description                                                                                                                                                                   |
| ------------------------- | -------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`                | `ReactNode`                                        | -                                    | The content                                                                                                                                                                   |
| `width`                   | `number \| 'trigger' \| 'content-fit' \| 'full'`   | `'content-fit'`                      | Width sizing strategy for the content. Popover presentation only                                                                                                              |
| `placement`               | `'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`                           | Preferred side of the trigger. With `avoidCollisions` the content can end on the other side. Popover presentation only                                                        |
| `align`                   | `'start' \| 'center' \| 'end'`                     | `'center'`                           | Alignment along the placement axis. Popover presentation only                                                                                                                 |
| `avoidCollisions`         | `boolean`                                          | `true`                               | Whether the content flips to the other side when there is no room, shifts along the edge, and limits its size to the room on screen. Popover presentation only                |
| `offset`                  | `number`                                           | `9`                                  | Distance from trigger element in pixels. Popover presentation only                                                                                                            |
| `alignOffset`             | `number`                                           | `0`                                  | Offset along the alignment axis in pixels. Popover presentation only                                                                                                          |
| `insets`                  | `Insets`                                           | `12` plus the safe area on each side | Screen edge insets to respect when positioning. A side you leave out keeps its default. Popover presentation only                                                             |
| `minMainSize`             | `number`                                           | `132`                                | The least room worth shrinking into. With less on both sides, the content covers its trigger. Popover presentation only                                                       |
| `disablePositioningStyle` | `boolean`                                          | `false`                              | Leaves the placement to your own `style`. Popover presentation only                                                                                                           |
| `background`              | `ReactNode`                                        | `<Popover.ContentBackground />`      | Layer rendered behind the content. `null` removes it. Popover and dialog presentations                                                                                        |
| `className`               | `string`                                           | -                                    | Classes for the content container. It carries `data-open`, and in the popover presentation `data-side`, `data-align` and `data-nested-open`. Popover and dialog presentations |
| `animation`               | `PopoverContentAnimation`                          | -                                    | How the content enters and exits. Popover and dialog presentations                                                                                                            |
| `render`                  | `ReactElement \| ((props, state) => ReactElement)` | -                                    | Replaces the element this part renders; its children stay on the part. Popover and dialog presentations                                                                       |
| `dialogProps`             | `PopoverContentDialogProps`                        | -                                    | Props of the dialog presentation, see [dialogProps](#dialogprops). Dialog presentation only                                                                                   |
| `bottomSheetProps`        | `PopoverContentBottomSheetProps`                   | -                                    | Props of the bottom-sheet presentation: the sheet's own props, see [bottomSheetProps](#bottomsheetprops). Bottom-sheet presentation only                                      |
| `...ViewProps`            | `ViewProps`                                        | -                                    | All standard React Native View props are supported. Popover and dialog presentations                                                                                          |

In the popover presentation the content is anchored to the trigger and kept on screen. The space above the keyboard counts as the room on screen, and the content moves when the keyboard opens or closes.

Each group is typed exactly. A dialog or sheet prop written directly on `Popover.Content`, or a prop of another presentation inside `dialogProps` or `bottomSheetProps`, is a type error.

#### dialogProps

Props used only when `Popover` has `presentation="dialog"` (`PopoverContentDialogProps`).

| prop            | type      | default | description                                                                                                                       |
| --------------- | --------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `isSwipeable`   | `boolean` | `true`  | Whether the content can be swiped away. A popover that is not dismissable (`isDismissable={false}` on `Popover`) cannot be swiped |
| `avoidKeyboard` | `boolean` | `true`  | Whether the content moves up to stay clear of the keyboard, and limits its height to the space above it                           |

In the dialog presentation the content is a card laid out by its portal, centered by default. It takes `className`, `style`, `background`, `animation`, `render` and the view props of `Popover.Content`; the placement props are not used. Swiping the card down follows the finger, then continues with the release speed; past the threshold it dismisses the popover, otherwise the content springs back. The content cannot be swiped with `animation={false}`, or with `animation="disable-all"` on `Popover`.

#### bottomSheetProps

Props used only when `Popover` has `presentation="bottom-sheet"` (`PopoverContentBottomSheetProps`): the sheet's own props.

| prop                        | type                                 | default    | description                                                                                                             |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                                    |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the sheet's content container                                                                |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`                    |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                                   |
| `ref`                       | `Ref<BottomSheetRef>`                | -          | Ref to the sheet                                                                                                        |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name`, `children` and TrueSheet's own `presentation` |

In the bottom-sheet presentation only `children` and `bottomSheetProps` of `Popover.Content` are used. The sheet has its own look: `className`, `style`, `background` and `animation` of the content do not reach it.

The sheet is presented when the Popover opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Popover. Requires `@lodev09/react-native-true-sheet`.

#### PopoverContentAnimation

How the content enters and exits (popover and dialog presentations). The content transitions between its hidden look (`data-[open=false]:` classes) and its open look; `animation` times that transition.

- `undefined`: default motion
- `false`: the content appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

| property    | type              | description                                                          |
| ----------- | ----------------- | -------------------------------------------------------------------- |
| `opacity`   | `Motion \| false` | A timing for the fade, in both directions. `false` makes it instant  |
| `transform` | `Motion \| false` | A timing for the scale, in both directions. `false` makes it instant |
| `entering`  | `Motion`          | A timing for the entrance only                                       |
| `exiting`   | `Motion`          | A timing for the exit only                                           |

A per-property timing wins over `entering` / `exiting`, which win over the top-level timing.

Default timings:

| direction | property    | popover presentation                    | dialog presentation                     |
| --------- | ----------- | --------------------------------------- | --------------------------------------- |
| entrance  | `opacity`   | `{ duration: 150, easing: 'ease-out' }` | `{ duration: 200, easing: 'ease-out' }` |
| entrance  | `transform` | `{ duration: 300, bounce: 0.1 }`        | `{ duration: 200, easing: 'ease-out' }` |
| exit      | `opacity`   | `{ duration: 150, easing: 'ease-out' }` | `{ duration: 150, easing: 'ease-in' }`  |
| exit      | `transform` | `{ duration: 150, easing: 'ease-out' }` | `{ duration: 150, easing: 'ease-in' }`  |

In both presentations the default hidden look is transparent and `scale-90`. In the popover presentation the content grows from its trigger.

### Popover.ContentBackground

The layer behind the content. `Popover.Content` renders it by default; the library theme decides what it shows (a blur layer in the `glass` theme, nothing in the others). Pass your own through the `background` prop of `Popover.Content`, with children to host custom content:

```tsx
<Popover.Content
  background={
    <Popover.ContentBackground>
      <MyGradient />
    </Popover.ContentBackground>
  }
>
  ...
</Popover.Content>
```

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | Custom content, in place of the theme's default    |
| `className`    | `string`    | -       | Additional CSS classes for the content background  |
| `...ViewProps` | `ViewProps` | -       | All standard React Native View props are supported |

### Popover.Arrow

| prop                  | type                                     | default                       | description                                                                                                                                               |
| --------------------- | ---------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`           | `string`                                 | -                             | Additional CSS classes for the arrow                                                                                                                      |
| `height`              | `number`                                 | `12`                          | Height of the arrow in pixels                                                                                                                             |
| `width`               | `number`                                 | `20`                          | Width of the arrow in pixels                                                                                                                              |
| `fill`                | `string`                                 | -                             | Fill color of the arrow; wins over `fillClassName`                                                                                                        |
| `stroke`              | `string`                                 | -                             | Stroke (border) color of the arrow; wins over `strokeClassName`. With no color from either, the arrow has no stroke                                       |
| `fillClassName`       | `string`                                 | `'accent-overlay'`            | Classes for the fill: an `accent-*` class becomes its color. Match it to the content's background                                                         |
| `strokeClassName`     | `string`                                 | -                             | Classes for the stroke: an `accent-*` class becomes its color. None by default; when the content has a border, give the arrow its color (`accent-border`) |
| `strokeWidth`         | `number`                                 | `1`                           | Stroke width of the arrow border in pixels, drawn when the arrow has a stroke color                                                                       |
| `strokeBaselineInset` | `number`                                 | `1`                           | Baseline inset in pixels for stroke alignment                                                                                                             |
| `placement`           | `'top' \| 'bottom' \| 'left' \| 'right'` | The side the content ended on | Side of the trigger the arrow points from. By default it follows the content, after a flip; set it to override that                                       |
| `children`            | `ReactNode`                              | -                             | Custom arrow content (replaces default SVG arrow)                                                                                                         |
| `style`               | `StyleProp<ViewStyle>`                   | -                             | Additional styles for the arrow container                                                                                                                 |

The arrow renders in the popover presentation, once the content is placed. It points at the center of the trigger and stays `12` away from the content's corners.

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

Hook to access the state of the popover within custom components or compound components. It re-renders the caller when the popover opens, closes or changes side.

```tsx
import { usePopover } from 'heroui-native';

const CustomContent = () => {
  const { isOpen, close, side } = usePopover();
  // ... your implementation
};
```

**Returns:** `UsePopoverReturn`

| property       | type                                                  | description                                                                                                                            |
| -------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`       | `boolean`                                             | Whether the popover is open                                                                                                            |
| `onOpenChange` | `(isOpen: boolean) => void`                           | Opens or closes the popover; in controlled mode it asks the parent                                                                     |
| `open`         | `() => void`                                          | Opens the popover                                                                                                                      |
| `close`        | `() => void`                                          | Closes the popover                                                                                                                     |
| `toggle`       | `() => void`                                          | Opens the popover when it is closed, closes it when it is open                                                                         |
| `presentation` | `'popover' \| 'dialog' \| 'bottom-sheet'`             | How the content is presented, from `Popover`                                                                                           |
| `isDisabled`   | `boolean`                                             | Whether `Popover` disables its triggers                                                                                                |
| `side`         | `'top' \| 'bottom' \| 'left' \| 'right' \| undefined` | The side of the trigger the content is on, after a flip. `undefined` until the content is placed, and outside the popover presentation |
| `align`        | `'start' \| 'center' \| 'end' \| undefined`           | The alignment of the placed content. `undefined` until the content is placed, and outside the popover presentation                     |

**Note:** This hook must be used within a `Popover` component. It will throw an error if called outside of it.

### usePopoverAnimation

Hook to access the swipe of the content in the dialog presentation, as shared values. Use them to make a custom backdrop or another view follow the swipe. In the other presentations the values stay at rest.

```tsx
import { usePopoverAnimation } from 'heroui-native';

const CustomBackdrop = () => {
  const { progress, isDragging } = usePopoverAnimation();
  // ... your implementation
};
```

**Returns:** the swipe, as shared values

| property                           | type                   | description                                                                                                       |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `progress`                         | `SharedValue<number>`  | `1` while the content rests open. A swipe down moves it toward `2` (off screen, dismissed); a swipe up toward `0` |
| `isDragging`                       | `SharedValue<boolean>` | Whether the content is being dragged                                                                              |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether the content is moving after the finger left it                                                            |

**Note:** This hook must be used within a `Popover` component. It will throw an error if called outside of it.

## Special Notes

### Inputs Inside a Popover Opened From a Scroll View

The popover's content stays a React child of the screen it is written in. If that screen is a `ScrollView` or a list, React Native's rule for scroll views applies inside the popover too: while the keyboard is up, the first press on anything that is not a text input only dismisses the keyboard. A press on the close button or on an item then needs a second press.

Set `keyboardShouldPersistTaps="handled"` on that scroll view:

```tsx
<ScrollView keyboardShouldPersistTaps="handled">
  {/* the screen, with the Popover somewhere inside */}
</ScrollView>
```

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
