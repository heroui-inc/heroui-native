# Menu

A floating context menu with positioning, selection groups, and multiple presentation modes.

## Import

```tsx
import { Menu, SubMenu } from 'heroui-native';
```

## Anatomy

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content>
      <Menu.Close />
      <Menu.Label>...</Menu.Label>
      <Menu.Group>
        <Menu.Item>
          <Menu.ItemIndicator />
          <Menu.ItemTitle>...</Menu.ItemTitle>
          <Menu.ItemDescription>...</Menu.ItemDescription>
        </Menu.Item>
      </Menu.Group>
      <SubMenu>
        <SubMenu.Trigger textValue="...">
          <SubMenu.TriggerIndicator />
          ...
        </SubMenu.Trigger>
        <SubMenu.Content>
          <Menu.Item>...</Menu.Item>
          <Menu.Item>...</Menu.Item>
        </SubMenu.Content>
      </SubMenu>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

- **Menu**: Main container that manages open/close state, the presentation and the dismissal, and provides context to child components.
- **Menu.Trigger**: Clickable element that toggles the menu visibility.
- **Menu.Portal**: Renders menu content in a portal layer above other content. Its layer closes the menu on an outside press.
- **Menu.Overlay**: Optional backdrop behind the content. Visual only: the menu closes on an outside press with or without it.
- **Menu.Content**: Container for menu content, shown as the presentation of the menu: a popover anchored to the trigger with collision handling, a dialog centered on the screen, or a bottom sheet. It takes the popover's props directly, the dialog's in `dialogProps` and the sheet's in `bottomSheetProps`.
- **Menu.Close**: Close button that dismisses the menu when pressed.
- **Menu.Label**: Non-interactive section heading text within the menu.
- **Menu.Group**: Groups menu items with optional selection state (none, single, multiple).
- **Menu.Item**: Pressable menu item with animated press feedback. Standalone or within a Group for selection.
- **Menu.ItemTitle**: Primary label text for a menu item.
- **Menu.ItemDescription**: Secondary description text for a menu item.
- **Menu.ItemIndicator**: Visual selection indicator (checkmark or dot) for a menu item.
- **SubMenu**: Root of a sub-menu. It manages the sub-menu's open state. Works in the popover presentation only.
- **SubMenu.Background**: Absolute-fill layer behind the sub-menu card. Rendered automatically; replaceable via the `background` prop on `SubMenu.Content`.
- **SubMenu.Trigger**: Menu row that opens the sub-menu's card. Styled like a regular menu item.
- **SubMenu.TriggerIndicator**: Chevron icon (default: chevron-right) that turns when the card opens. Place inside `SubMenu.Trigger`.
- **SubMenu.Content**: The card that opens over the menu. Its first row repeats the trigger and goes back when pressed. Place `Menu.Item` elements, or another `SubMenu`, inside.

## Usage

### Basic Usage

The Menu component uses compound parts to create a floating context menu.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={220}>
      <Menu.Item>
        <Menu.ItemTitle>View Profile</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item>
        <Menu.ItemTitle>Settings</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### With Item Descriptions

Add secondary description text to menu items alongside titles.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={260}>
      <Menu.Item className="items-start">
        <View className="flex-1">
          <Menu.ItemTitle>New file</Menu.ItemTitle>
          <Menu.ItemDescription>Create a new file</Menu.ItemDescription>
        </View>
      </Menu.Item>
      <Menu.Item className="items-start">
        <View className="flex-1">
          <Menu.ItemTitle>Copy link</Menu.ItemTitle>
          <Menu.ItemDescription>Copy the file link</Menu.ItemDescription>
        </View>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### Single Selection

Use `Menu.Group` with `selectionMode="single"` to allow one selected item at a time.

```tsx
const [theme, setTheme] = useState<string | undefined>('system');

<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={180}>
      <Menu.Label>Appearance</Menu.Label>
      <Menu.Group selectionMode="single" value={theme} onValueChange={setTheme}>
        <Menu.Item value="light">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>Light</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="dark">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>Dark</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="system">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>System</Menu.ItemTitle>
        </Menu.Item>
      </Menu.Group>
    </Menu.Content>
  </Menu.Portal>
</Menu>;
```

### Multiple Selection

Use `selectionMode="multiple"` to allow selecting multiple items simultaneously.

```tsx
const [textStyles, setTextStyles] = useState<string[]>(['bold', 'italic']);

<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={250}>
      <Menu.Label>Text Style</Menu.Label>
      <Menu.Group
        selectionMode="multiple"
        value={textStyles}
        onValueChange={setTextStyles}
      >
        <Menu.Item value="bold">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>Bold</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="italic">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>Italic</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="underline">
          <Menu.ItemIndicator />
          <Menu.ItemTitle>Underline</Menu.ItemTitle>
        </Menu.Item>
      </Menu.Group>
    </Menu.Content>
  </Menu.Portal>
</Menu>;
```

### With SubMenu

Place a `SubMenu` inside `Menu.Content` to open more items as a card over the menu. The card opens with the trigger row repeated as its first row. The menu behind steps back: it gets smaller and its rows fade.

- A press on the card's first row, or on the menu behind, goes back to the menu.
- A press beside every card closes the menu.
- Selecting an item or pressing `Menu.Close` closes the whole menu.

```tsx
<Menu>
  <Menu.Trigger render={<Button variant="secondary" />}>
    Editor Menu
  </Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={240}>
      <Menu.Item>
        <Menu.ItemTitle>New Space</Menu.ItemTitle>
      </Menu.Item>
      <SubMenu>
        <SubMenu.Trigger textValue="Focus">
          <SubMenu.TriggerIndicator />
          <Text className="flex-1 text-base font-medium text-foreground">
            Focus
          </Text>
        </SubMenu.Trigger>
        <SubMenu.Content>
          <Menu.Item>
            <Menu.ItemTitle>Zen Mode</Menu.ItemTitle>
          </Menu.Item>
          <Menu.Item>
            <Menu.ItemTitle>Reader Mode</Menu.ItemTitle>
          </Menu.Item>
          <Menu.Item>
            <Menu.ItemTitle>Lock Tab</Menu.ItemTitle>
          </Menu.Item>
        </SubMenu.Content>
      </SubMenu>
      <Menu.Item>
        <Menu.ItemTitle>Heading 1</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

`SubMenu` works in the popover presentation only. Inside a menu with `presentation="dialog"` or `presentation="bottom-sheet"` it throws in development.

### Nested SubMenus

A `SubMenu` inside `SubMenu.Content` opens another card the same way, to any depth. Every card behind steps back a little more. A press on a card behind goes back to that card.

```tsx
<SubMenu>
  <SubMenu.Trigger textValue="Share">
    <SubMenu.TriggerIndicator />
    <Text className="flex-1 text-base font-medium text-foreground">Share</Text>
  </SubMenu.Trigger>
  <SubMenu.Content>
    <Menu.Item>
      <Menu.ItemTitle>Copy Link</Menu.ItemTitle>
    </Menu.Item>
    <SubMenu>
      <SubMenu.Trigger textValue="Export">
        <SubMenu.TriggerIndicator />
        <Text className="flex-1 text-base font-medium text-foreground">
          Export
        </Text>
      </SubMenu.Trigger>
      <SubMenu.Content>
        <Menu.Item>
          <Menu.ItemTitle>Web Page</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item>
          <Menu.ItemTitle>Protected PDF</Menu.ItemTitle>
        </Menu.Item>
      </SubMenu.Content>
    </SubMenu>
  </SubMenu.Content>
</SubMenu>
```

### Danger Variant

Use `variant="danger"` on a menu item for destructive actions.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={220}>
      <Menu.Item>
        <Menu.ItemTitle>Edit</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item variant="danger">
        <Menu.ItemTitle>Delete</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### Item Press Feedback

An item fills with the `default` color (a 10% `danger` on the danger variant) and scales to 0.98 while pressed, in the menu and in a sub-menu card alike. A `data-[pressed=true]:` class replaces either look and animates (see [Data attributes](#data-attributes)):

```tsx
<Menu.Item className="data-[pressed=true]:bg-accent-soft">
  <Menu.ItemTitle>Accent press</Menu.ItemTitle>
</Menu.Item>

<Menu.Item className="data-[pressed=true]:scale-100">
  <Menu.ItemTitle>No press scale</Menu.ItemTitle>
</Menu.Item>

<Menu.Item animation={{ duration: 250 }}>
  <Menu.ItemTitle>Slower press</Menu.ItemTitle>
</Menu.Item>
```

### Content Motion

The content mounts with its hidden look while it is measured and placed, then moves to its open look: it fades in and grows from 0.9, out of its trigger. Closing moves it back. It carries `data-open` (`false` while it is measured and placed, and again while it closes), so the hidden look is a class:

```tsx
<Menu.Content className="data-[open=false]:scale-75 data-[open=false]:opacity-0">
  ...
</Menu.Content>
```

`animation` times the entrance and the exit. By default the entrance fades over 150 ms and grows with a 300 ms spring (bounce 0.1), and the exit takes 150 ms. `entering` / `exiting` take a timing for one direction:

```tsx
// A bouncier entrance and exit
<Menu.Content animation={{ duration: 300, bounce: 0.2 }}>
  ...
</Menu.Content>

// A spring in, a quick curve out
<Menu.Content
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Menu.Content>

// No motion
<Menu.Content animation={false}>
  ...
</Menu.Content>
```

While a sub-menu card is open on top of it, the content carries `data-nested-open`: it scales to 0.95 and its rows fade. The fade is a layer of the content's own background color over its rows, so it follows a content restyled with classes. A `data-[nested-open=true]:` class replaces the scale:

```tsx
<Menu.Content className="data-[nested-open=true]:scale-90">...</Menu.Content>
```

### Placements

Control where the menu appears relative to the trigger. `placement` is the preferred side: when there is no room on it, the content flips to the other side. It also shifts along the edge to stay on screen and limits its height to the room that is left. With too little room on both sides it covers its trigger. The space above the keyboard counts as the room. `avoidCollisions={false}` turns all of this off.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content placement="right" width={200}>
      <Menu.Item>
        <Menu.ItemTitle>Option A</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item>
        <Menu.ItemTitle>Option B</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### Scrollable Content

When the content is limited to the room on screen, its items scroll inside it. The list clips only at its top and bottom, so a full-width row, such as a separator with a negative margin, still reaches the card's edges (on the web it clips on every side). Set `isScrollable={false}` when the content brings its own list.

```tsx
<Menu.Content width={240} isScrollable={false}>
  <FlatList
    data={options}
    renderItem={({ item }) => (
      <Menu.Item>
        <Menu.ItemTitle>{item.label}</Menu.ItemTitle>
      </Menu.Item>
    )}
  />
</Menu.Content>
```

### BottomSheet Presentation

Set `presentation="bottom-sheet"` on `Menu` to display menu content as a bottom sheet modal. The presentation is set on `Menu` only: `Menu.Content` is the same part in every presentation. The sheet's own props go in `bottomSheetProps`.

```tsx
<Menu presentation="bottom-sheet">
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content bottomSheetProps={{ detents: [0.5, 1] }}>
      <Menu.Item>
        <Menu.ItemTitle>Option A</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item>
        <Menu.ItemTitle>Option B</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

The sheet has its own look: `className`, `style`, `background` and `animation` of `Menu.Content` do not reach it.

### Dialog Presentation

Set `presentation="dialog"` on `Menu` to display menu content as a card centered on the screen. The card can be swiped away and stays clear of the keyboard; `dialogProps` turns either off. The placement props (`placement`, `align`, `width` and the others) are ignored here.

```tsx
<Menu presentation="dialog">
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay className="bg-black/40" />
    <Menu.Content dialogProps={{ isSwipeable: false }}>
      <Menu.Item>
        <Menu.ItemTitle>Option A</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item>
        <Menu.ItemTitle>Option B</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### Switching Presentation

The presentation can come from a variable. `Menu.Content` carries the props of every presentation at once, and the one in use reads its own: here the popover takes `placement`, `align` and `width`, and the sheet takes `bottomSheetProps`.

```tsx
const { width } = useWindowDimensions();
const presentation = width >= 768 ? 'popover' : 'bottom-sheet';

<Menu presentation={presentation}>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content
      placement="bottom"
      align="end"
      width={220}
      bottomSheetProps={{ detents: ['auto'] }}
    >
      <Menu.Item>
        <Menu.ItemTitle>Option A</Menu.ItemTitle>
      </Menu.Item>
      <Menu.Item>
        <Menu.ItemTitle>Option B</Menu.ItemTitle>
      </Menu.Item>
    </Menu.Content>
  </Menu.Portal>
</Menu>;
```

### Dismissal

The menu closes on an outside press, the Android back button and the accessibility escape gesture, with or without a `Menu.Overlay`. `isDismissable={false}` on `Menu` turns them off, and the swipe of the dialog presentation with them. The menu then closes when an item is selected, from `Menu.Close`, or from your own state (`isOpen`).

```tsx
<Menu isDismissable={false}>...</Menu>
```

With a sub-menu card open, a menu that is not dismissable stays open on a press beside every card. Going back still works: the card's first row, a press on a card behind, and the Android back button.

In the bottom-sheet presentation the sheet is dismissed natively, so `isDismissable` does not apply there.

### Dot Indicator

Use `variant="dot"` on `Menu.ItemIndicator` to show a filled circle instead of a checkmark.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content width={180}>
      <Menu.Group
        selectionMode="single"
        value={alignment}
        onValueChange={setAlignment}
      >
        <Menu.Item value="left">
          <Menu.ItemIndicator variant="dot" />
          <Menu.ItemTitle>Left</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="center">
          <Menu.ItemIndicator variant="dot" />
          <Menu.ItemTitle>Center</Menu.ItemTitle>
        </Menu.Item>
        <Menu.Item value="right">
          <Menu.ItemIndicator variant="dot" />
          <Menu.ItemTitle>Right</Menu.ItemTitle>
        </Menu.Item>
      </Menu.Group>
    </Menu.Content>
  </Menu.Portal>
</Menu>
```

### Programmatic Control

The ref of `Menu` is its view with four methods: `open()`, `close()`, `toggle()` and `isOpen()`. Use it to control the menu from outside its tree without holding its open state. In controlled mode (`isOpen`) the methods ask through `onOpenChange`.

```tsx
const menuRef = useRef<MenuRootRef>(null);

<Button onPress={() => menuRef.current?.open()}>Open</Button>

<Menu ref={menuRef}>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content>
      ...
    </Menu.Content>
  </Menu.Portal>
</Menu>;
```

Inside the menu, [`useMenu`](#usemenu) gives the same methods.

## Example

```tsx
import { Button, Menu, Separator } from 'heroui-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

export default function MenuExample() {
  const [textStyles, setTextStyles] = useState<string[]>(['bold', 'italic']);
  const [alignment, setAlignment] = useState<string | undefined>('left');

  return (
    <Menu>
      <Menu.Trigger render={<Button variant="secondary" />}>
        Styles
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Overlay />
        <Menu.Content width={250}>
          <Menu.Label className="mb-1">Text Style</Menu.Label>
          <Menu.Group
            selectionMode="multiple"
            value={textStyles}
            onValueChange={setTextStyles}
          >
            <Menu.Item value="bold">
              <Menu.ItemIndicator />
              <Menu.ItemTitle>Bold</Menu.ItemTitle>
              <Text className="text-sm text-muted">⌘ B</Text>
            </Menu.Item>
            <Menu.Item value="italic">
              <Menu.ItemIndicator />
              <Menu.ItemTitle>Italic</Menu.ItemTitle>
              <Text className="text-sm text-muted">⌘ I</Text>
            </Menu.Item>
            <Menu.Item value="underline">
              <Menu.ItemIndicator />
              <Menu.ItemTitle>Underline</Menu.ItemTitle>
              <Text className="text-sm text-muted">⌘ U</Text>
            </Menu.Item>
          </Menu.Group>
          <Separator className="mx-2 my-2 opacity-75" />
          <Menu.Label className="mb-1">Text Alignment</Menu.Label>
          <Menu.Group
            selectionMode="single"
            value={alignment}
            onValueChange={setAlignment}
          >
            <Menu.Item value="left">
              <Menu.ItemIndicator variant="dot" />
              <Menu.ItemTitle>Left</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item value="center">
              <Menu.ItemIndicator variant="dot" />
              <Menu.ItemTitle>Center</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item value="right">
              <Menu.ItemIndicator variant="dot" />
              <Menu.ItemTitle>Right</Menu.ItemTitle>
            </Menu.Item>
          </Menu.Group>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/menu.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

| Attribute          | `true` when                                                                                  | Parts                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `data-open`        | The menu is open                                                                             | `Menu.Trigger`                                                        |
| `data-open`        | The content is placed and shown; `false` while it is measured and placed and while it closes | `Menu.Content` (popover and dialog presentations), `SubMenu.Content`  |
| `data-open`        | The sub-menu is open                                                                         | sub-menu trigger parts                                                |
| `data-nested-open` | A sub-menu card opened from it is on top                                                     | `Menu.Content` (popover presentation), `SubMenu.Content`              |
| `data-pressed`     | The trigger, the item or the sub-menu trigger is pressed                                     | `Menu.Trigger` (without `render`), item parts, sub-menu trigger parts |
| `data-selected`    | The item is selected                                                                         | item parts                                                            |
| `data-disabled`    | The trigger, the item or the sub-menu trigger is disabled                                    | `Menu.Trigger`, item parts, sub-menu trigger parts                    |

The item parts are `Menu.Item`, `Menu.ItemTitle`, `Menu.ItemDescription`, `Menu.ItemIndicator` and its default icon. The sub-menu trigger parts are `SubMenu.Trigger`, `SubMenu.TriggerIndicator` and its default chevron. The first row of a sub-menu card repeats the trigger with `data-open="true"`.

In the popover presentation `Menu.Content` also carries where it ended up: `data-side` (`top`, `bottom`, `left` or `right`, after a flip) and `data-align` (`start`, `center` or `end`).

```tsx
<Menu.Item className="data-[selected=true]:bg-accent-soft">...</Menu.Item>

<Menu.Content
  className="data-[side=bottom]:rounded-t-xl data-[side=top]:rounded-b-xl"
>
  ...
</Menu.Content>
```

`data-disabled` is the effective state: on `Menu.Trigger` the trigger's or the root's `isDisabled`; on `Menu.Item` the item's prop or its group's `isDisabled` and `disabledValues`; on `SubMenu.Trigger` the trigger's or the sub-menu's `isDisabled`. `data-selected` on an item in a `Menu.Group` follows the group's `value`. `Menu.Trigger` (without `render`), `Menu.Content`, `Menu.Item`, `SubMenu.Trigger` and `SubMenu.Content` are animated: a state class you add transitions, timed by their `animation` prop.

## API Reference

### Menu

| prop            | type                                      | default     | description                                                                                                                                                                    |
| --------------- | ----------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`      | `React.ReactNode`                         | -           | The content of the menu                                                                                                                                                        |
| `presentation`  | `'popover' \| 'dialog' \| 'bottom-sheet'` | `'popover'` | How the content is shown: a card anchored to the trigger, a card centered on the screen, or a native sheet                                                                     |
| `isOpen`        | `boolean`                                 | -           | Controlled open state of the menu                                                                                                                                              |
| `isDefaultOpen` | `boolean`                                 | -           | Open state when initially rendered (uncontrolled)                                                                                                                              |
| `isDisabled`    | `boolean`                                 | `false`     | Whether the menu is disabled                                                                                                                                                   |
| `isDismissable` | `boolean`                                 | `true`      | Whether an outside press, the Android back button and the accessibility escape gesture close the menu. In the dialog presentation, also whether the content can be swiped away |
| `animation`     | `MotionDisableAllAnimation`               | -           | Animation configuration for menu root                                                                                                                                          |
| `onOpenChange`  | `(open: boolean) => void`                 | -           | Callback fired when the menu open state changes                                                                                                                                |
| `ref`           | `Ref<MenuRootRef>`                        | -           | The root's view, with `open()`, `close()`, `toggle()` and `isOpen()` to control the menu from outside                                                                          |
| `...ViewProps`  | `ViewProps`                               | -           | All standard React Native View props are supported                                                                                                                             |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the menu and every part inside it
- `undefined`: default motion

### Menu.Trigger

| prop                | type                                               | default | description                                                                                                                                                         |
| ------------------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`                                  | -       | The trigger element content                                                                                                                                         |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open` and `data-disabled`, and `data-pressed` without `render`                                                            |
| `style`             | `ViewStyle \| ((state) => ViewStyle)`              | -       | Raw override: wins over className and the trigger's own motion                                                                                                      |
| `isDisabled`        | `boolean`                                          | `false` | Whether the trigger is disabled                                                                                                                                     |
| `animation`         | `MenuTriggerAnimation`                             | -       | How the trigger moves between states (its open look): `{ duration: 300, bounce: 0.1 }` for the scale by default; `false` changes it at once. Not used with `render` |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                                                                               |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported                                                                                                             |

The trigger scales to 0.95 while the menu is open; `data-[open=true]:scale-100` keeps it still. With `render`, the classes and data attributes go to the rendered element, which animates itself. The trigger reports `aria-expanded`. Its ref still has `open()` and `close()`; they are deprecated in favor of the root's ref.

```tsx
<Menu.Trigger className="data-[open=true]:scale-100">...</Menu.Trigger>
```

### Menu.Portal

| prop           | type                           | default     | description                                                                                                                                                                                                     |
| -------------- | ------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`              | -           | The portal content                                                                                                                                                                                              |
| `className`    | `string`                       | -           | Additional CSS class for the portal container                                                                                                                                                                   |
| `style`        | `StyleProp<ViewStyle>`         | -           | Style of the portal container                                                                                                                                                                                   |
| `hostName`     | `string`                       | -           | Optional name of the host element for the portal                                                                                                                                                                |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false`     | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the menu is positioned relative to the window. No effect on Android |
| `forceMount`   | `true`                         | -           | Keeps the content mounted while the menu is closed                                                                                                                                                              |
| `dismissLabel` | `string`                       | `'Dismiss'` | What screen readers call the area around the content that closes the menu                                                                                                                                       |

The portal's layer closes the menu on a press outside the content. No `Menu.Overlay` is needed for that. In the dialog presentation the portal centers the content and pads it from the screen edges; `className` changes that layout.

### Menu.Overlay

A view behind the content that dims or blurs the screen. It is visual only: presses go through it to the portal's layer, which closes the menu. In the bottom-sheet presentation it renders nothing: the sheet dims the screen natively.

| prop           | type                   | default | description                                        |
| -------------- | ---------------------- | ------- | -------------------------------------------------- |
| `className`    | `string`               | -       | Additional CSS class for the overlay               |
| `style`        | `StyleProp<ViewStyle>` | -       | Style of the overlay                               |
| `animation`    | `MenuOverlayAnimation` | -       | Motion of the overlay's fade                       |
| `...ViewProps` | `ViewProps`            | -       | All standard React Native View props are supported |

#### MenuOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type     | default                                    | description                    |
| ---------- | -------- | ------------------------------------------ | ------------------------------ |
| `entering` | `Motion` | `{ duration: 200, easing: 'ease-in-out' }` | A timing for the fade-in only  |
| `exiting`  | `Motion` | `{ duration: 150, easing: 'ease-in-out' }` | A timing for the fade-out only |

The overlay's strength is its color: `className="bg-black/40"`. The fade runs on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. In the dialog presentation the overlay also fades as the content is swiped away.

### Menu.Content

The menu card. The `presentation` of `Menu` decides how it is shown: a card anchored to the trigger (`"popover"`), a card centered on the screen (`"dialog"`) or a native sheet (`"bottom-sheet"`). The props below are passed directly on `Menu.Content`. Props that only the dialog takes go in [`dialogProps`](#dialogprops), and the sheet's own props in [`bottomSheetProps`](#bottomsheetprops).

| prop                      | type                                               | default                      | description                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`                | `React.ReactNode`                                  | -                            | The menu content                                                                                                                                                                                                                             |
| `placement`               | `'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`                   | The preferred side of the trigger. Popover presentation only                                                                                                                                                                                 |
| `align`                   | `'start' \| 'center' \| 'end'`                     | `'center'`                   | Alignment of the menu relative to the trigger. Popover presentation only                                                                                                                                                                     |
| `avoidCollisions`         | `boolean`                                          | `true`                       | Whether the content flips to the other side when there is no room, shifts along the edge and limits its height to the room on screen. Popover presentation only                                                                              |
| `offset`                  | `number`                                           | `9`                          | Distance from the trigger element in pixels. Popover presentation only                                                                                                                                                                       |
| `alignOffset`             | `number`                                           | `0`                          | Offset along the alignment axis in pixels. Popover presentation only                                                                                                                                                                         |
| `insets`                  | `{ top?, bottom?, left?, right? }`                 | `12` plus the safe area      | Space kept between the content and the screen edges. A side you leave out keeps its default. Popover presentation only                                                                                                                       |
| `width`                   | `'content-fit' \| 'trigger' \| 'full' \| number`   | `'content-fit'`              | Content width sizing strategy. Popover presentation only                                                                                                                                                                                     |
| `minMainSize`             | `number`                                           | `132`                        | The least room worth shrinking into. With less on both sides, the content covers its trigger. Popover presentation only                                                                                                                      |
| `disablePositioningStyle` | `boolean`                                          | `false`                      | Leaves the placement to your own `style`. Popover presentation only                                                                                                                                                                          |
| `background`              | `React.ReactNode`                                  | `<Menu.ContentBackground />` | Background layer behind the content. The default follows the library theme; `null` removes it. Popover and dialog presentations                                                                                                              |
| `isScrollable`            | `boolean`                                          | `true`                       | Whether the items scroll inside the content when it is limited to the room on screen. Set `false` when the content brings its own list. Popover and dialog presentations                                                                     |
| `className`               | `string`                                           | -                            | Classes for the content container. It carries `data-open` (`false` while it is measured and placed and while it closes) and, in the popover presentation, `data-side`, `data-align` and `data-nested-open`. Popover and dialog presentations |
| `style`                   | `ViewStyle`                                        | -                            | Raw override: wins over className and the content's own motion. Popover and dialog presentations                                                                                                                                             |
| `animation`               | `MenuContentAnimation`                             | -                            | How the content enters, exits and moves behind a sub-menu card. Popover and dialog presentations                                                                                                                                             |
| `dialogProps`             | `MenuContentDialogProps`                           | -                            | Props that apply only in the dialog presentation, see [`dialogProps`](#dialogprops)                                                                                                                                                          |
| `bottomSheetProps`        | `MenuContentBottomSheetProps`                      | -                            | Props that apply only in the bottom-sheet presentation, see [`bottomSheetProps`](#bottomsheetprops)                                                                                                                                          |
| `render`                  | `ReactElement \| ((props, state) => ReactElement)` | -                            | Replaces the element this part renders; its children stay on the part. Popover and dialog presentations                                                                                                                                      |
| `...ViewProps`            | `ViewProps`                                        | -                            | All standard React Native View props are supported. Popover and dialog presentations                                                                                                                                                         |

Each group is typed exactly: a dialog prop written directly on `Menu.Content`, or a sheet prop inside `dialogProps`, is a type error.

In the popover presentation the content is a card anchored to the trigger. It grows from the trigger: the component sets the transform origin. With too little room on both sides of the trigger, the content covers the trigger. The space above the keyboard counts as the room on screen.

In the dialog presentation the content is a card centered on the screen. The placement props are ignored.

In the bottom-sheet presentation only `children` and `bottomSheetProps` are used. The sheet has its own look: `className`, `style`, `background` and `animation` of the content do not reach it.

`Menu.ContentBackground` is an absolute-fill view behind the content. With no children, the active library theme decides the layer: a `GlassView` blur under the `glass` theme, nothing under other themes. Wrap custom content in it to keep the fill and the clipping to the content's corners.

#### dialogProps

Props of the dialog presentation (`MenuContentDialogProps`). They apply when `Menu` has `presentation="dialog"`.

| prop            | type      | default | description                                                                                                                                                                                 |
| --------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isSwipeable`   | `boolean` | `true`  | Whether the content can be swiped away. A menu with `isDismissable={false}` cannot be swiped, and neither can one whose motion is off (`animation={false}`, `"disable-all"`, Reduce Motion) |
| `avoidKeyboard` | `boolean` | `true`  | Whether the content moves up to stay clear of the keyboard, and limits its height to the space above it                                                                                     |

The swipe follows the finger, then continues with the release speed; [useMenuAnimation](#usemenuanimation) returns it as shared values.

```tsx
<Menu.Content dialogProps={{ isSwipeable: false, avoidKeyboard: false }}>
  ...
</Menu.Content>
```

#### bottomSheetProps

Props of the bottom-sheet presentation (`MenuContentBottomSheetProps`): the sheet's own props. They apply when `Menu` has `presentation="bottom-sheet"`.

| prop                        | type                                 | default    | description                                                                                                             |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                                    |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the content container                                                                        |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`                    |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                                   |
| `ref`                       | `Ref<BottomSheetRef>`                | -          | Ref to the sheet                                                                                                        |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name`, `children` and TrueSheet's own `presentation` |

The sheet is presented when the Menu opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Menu. Requires `@lodev09/react-native-true-sheet`.

```tsx
<Menu.Content
  bottomSheetProps={{ detents: [0.5, 1], contentContainerClassName: 'px-4' }}
>
  ...
</Menu.Content>
```

#### MenuContentAnimation

How the content enters and exits in the popover and dialog presentations, and scales behind an open sub-menu card. The entrance and the exit are transitions between the content's `data-[open=false]:` and `data-[open=true]:` looks, so classes set the looks and `animation` times the change.

- `undefined`: default motion
- `false`: the content appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below

| property    | animates                                     | default (popover presentation)                                                             | default (dialog presentation)                                                                    |
| ----------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `opacity`   | The fade                                     | `{ duration: 150, easing: 'ease-out' }`                                                    | `{ duration: 200, easing: 'ease-out' }` entering, `{ duration: 150, easing: 'ease-in' }` exiting |
| `transform` | The growth; the scale behind a sub-menu card | `{ duration: 300, bounce: 0.1 }` entering, `{ duration: 150, easing: 'ease-out' }` exiting | `{ duration: 200, easing: 'ease-out' }` entering, `{ duration: 150, easing: 'ease-in' }` exiting |
| `entering`  | A timing for the entrance only               | -                                                                                          | -                                                                                                |
| `exiting`   | A timing for the exit only                   | -                                                                                          | -                                                                                                |

### Menu.Close

Extends `CloseButtonProps`. Automatically closes the menu when pressed. Inside a sub-menu card it closes the whole menu, not only that card.

| prop             | type                   | default | description                          |
| ---------------- | ---------------------- | ------- | ------------------------------------ |
| `iconProps`      | `CloseButtonIconProps` | -       | Props for customizing the close icon |
| `...ButtonProps` | `ButtonRootProps`      | -       | All Button root props are supported  |

### Menu.Group

Single selection uses a string. Tapping the selected item clears it to `undefined` unless `disallowEmptySelection` is set. Multiple selection uses an array of strings and clears to `[]`. An empty string is a valid item value.

Use `defaultValue` to initialize an uncontrolled group once. Passing `value` makes the group controlled. Only changes accepted by the parent reach items and subscribers. Removing `value` clears the selection and returns the group to uncontrolled mode. Keep the value in the parent to preserve it when the menu content unmounts.

The menu stays open by default for multiple selection and closes for single selection or actions. An item's `shouldCloseOnSelect` takes precedence over the group setting.

| prop                     | type                                                                  | default  | description                                        |
| ------------------------ | --------------------------------------------------------------------- | -------- | -------------------------------------------------- |
| `children`               | `React.ReactNode`                                                     | -        | The group content (Menu.Item elements)             |
| `selectionMode`          | `'none' \| 'single' \| 'multiple'`                                    | `'none'` | The type of selection allowed in the group         |
| `value`                  | `string \| string[]`                                                  | -        | Accepted selection in controlled mode              |
| `defaultValue`           | `string \| string[]`                                                  | -        | Initial selection in uncontrolled mode             |
| `isDisabled`             | `boolean`                                                             | `false`  | Whether the entire group is disabled               |
| `disabledValues`         | `readonly string[]`                                                   | -        | Values of disabled items                           |
| `shouldCloseOnSelect`    | `boolean`                                                             | -        | Whether selecting an item should close the menu    |
| `className`              | `string`                                                              | -        | Additional CSS class for the group container       |
| `onValueChange`          | `(value: string \| undefined) => void` or `(value: string[]) => void` | -        | Requested selection in single or multiple mode     |
| `disallowEmptySelection` | `boolean`                                                             | `false`  | Ignore repeat taps on a selected single item       |
| `ref`                    | `Ref<MenuGroupRef>`                                                   | -        | Native view with `getValue()` and `subscribe()`    |
| `...ViewProps`           | `ViewProps`                                                           | -        | All standard React Native View props are supported |

### Menu.Label

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | The label text content                             |
| `className`    | `string`          | -       | Additional CSS class for the label                 |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported |

### Menu.Item

| prop                  | type                                  | default     | description                                                                          |
| --------------------- | ------------------------------------- | ----------- | ------------------------------------------------------------------------------------ |
| `children`            | `React.ReactNode`                     | -           | Text or element children                                                             |
| `value`               | `string`                              | -           | Required inside a group. Optional for standalone items.                              |
| `variant`             | `'default' \| 'danger'`               | `'default'` | Visual variant of the menu item                                                      |
| `isDisabled`          | `boolean`                             | `false`     | Whether the item is disabled                                                         |
| `isSelected`          | `boolean`                             | -           | Controlled selected state for standalone items                                       |
| `shouldCloseOnSelect` | `boolean`                             | -           | Overrides the group setting for this item                                            |
| `className`           | `string`                              | -           | Classes for the item. It carries `data-pressed`, `data-selected` and `data-disabled` |
| `style`               | `ViewStyle \| ((state) => ViewStyle)` | -           | Raw override: wins over className and the item's own motion                          |
| `animation`           | `MenuItemAnimation`                   | -           | How the item moves between states                                                    |
| `onSelectedChange`    | `(selected: boolean) => void`         | -           | Callback when standalone item's selected state changes                               |
| `...PressableProps`   | `PressableProps`                      | -           | All standard React Native Pressable props are supported                              |

A row is at least 44 px tall. An item that closes on select closes the whole menu, from any sub-menu card too.

#### MenuItemAnimation

- `undefined`: default motion
- `false`: changes apply at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property          | animates               | default             |
| ----------------- | ---------------------- | ------------------- |
| `backgroundColor` | The pressed background | `{ duration: 150 }` |
| `transform`       | The press scale        | `{ duration: 150 }` |

### Menu.ItemTitle

| prop           | type              | default | description                                                                                           |
| -------------- | ----------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | The title text content                                                                                |
| `className`    | `string`          | -       | Classes for the item title. It carries its item's `data-pressed`, `data-selected` and `data-disabled` |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported                                                    |

### Menu.ItemDescription

| prop           | type              | default | description                                                                                                 |
| -------------- | ----------------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | The description text content                                                                                |
| `className`    | `string`          | -       | Classes for the item description. It carries its item's `data-pressed`, `data-selected` and `data-disabled` |
| `...TextProps` | `TextProps`       | -       | All standard React Native Text props are supported                                                          |

### Menu.ItemIndicator

| prop           | type                         | default       | description                                                                                               |
| -------------- | ---------------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`            | -             | Custom indicator content, defaults to checkmark or dot                                                    |
| `variant`      | `'checkmark' \| 'dot'`       | `'checkmark'` | Visual variant of the indicator                                                                           |
| `iconProps`    | `MenuItemIndicatorIconProps` | -             | Configuration for the default icon (check or dot)                                                         |
| `forceMount`   | `true`                       | -             | Keeps the indicator mounted when the item is not selected                                                 |
| `className`    | `string`                     | -             | Classes for the item indicator. It carries its item's `data-pressed`, `data-selected` and `data-disabled` |
| `...ViewProps` | `ViewProps`                  | -             | All standard React Native View props are supported                                                        |

#### MenuItemIndicatorIconProps

| prop             | type     | default          | description                                                                                                                  |
| ---------------- | -------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`             | Size of the indicator icon (8 for dot variant)                                                                               |
| `color`          | `string` | -                | Color of the indicator icon; wins over `colorClassName`                                                                      |
| `colorClassName` | `string` | `'accent-muted'` | Classes for the icon's color (`accent-*`). The icon carries its item's data attributes: `data-[selected=true]:accent-accent` |
| `className`      | `string` | -                | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                                                |

### SubMenu

A sub-menu is a popup of its own: its content opens as a card on top of the menu it sits in.

- The card opens over the menu, with its first row over the trigger row. It takes the width and the horizontal position of the card it opens from, and grows from the trigger row.
- The card behind steps back: it scales to 0.95 and its rows fade. With more cards on top it steps back a little more.
- A press on the card's first row goes back one level. A press on a card behind goes back to that card. The Android back button and the accessibility escape gesture go back one level.
- A press beside every card closes the menu.
- Selecting an item or pressing `Menu.Close` closes the whole menu, from any card.
- Sub-menus nest to any depth: place a `SubMenu` inside `SubMenu.Content`.

`SubMenu` works in the popover presentation only. Inside a menu with `presentation="dialog"` or `presentation="bottom-sheet"` it throws in development.

| prop            | type                      | default | description                                                                                                      |
| --------------- | ------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`         | -       | The sub-menu's trigger and content                                                                               |
| `isOpen`        | `boolean`                 | -       | Controlled open state of the sub-menu                                                                            |
| `isDefaultOpen` | `boolean`                 | -       | Open state when initially rendered (uncontrolled)                                                                |
| `isDisabled`    | `boolean`                 | `false` | Whether the sub-menu is disabled                                                                                 |
| `animation`     | `"disable-all"`           | -       | `"disable-all"` turns motion off for the sub-menu and every part inside it                                       |
| `onOpenChange`  | `(open: boolean) => void` | -       | Callback fired when the sub-menu open state changes                                                              |
| `...ViewProps`  | `ViewProps`               | -       | All standard React Native View props are supported                                                               |
| `ref`           | `Ref<SubMenuRootRef>`     | -       | The root's view, with `open()`, `close()`, `toggle()` and `isOpen()` to control the sub-menu's card from outside |

The root is a plain view around the trigger row. The card is styled on `SubMenu.Content`.

#### SubMenu.Background

Absolute-fill layer rendered behind the sub-menu card. With no children, the active library theme decides the layer: a `GlassView` blur under the `glass` theme, nothing under other themes. The card's own color is on `SubMenu.Content`.

Replace it via the `background` prop on `SubMenu.Content`. Wrap custom content in `SubMenu.Background` to keep the absolute fill and the clipping to the card's corners:

```tsx
<SubMenu.Content
  background={
    <SubMenu.Background>
      <LinearGradient
        colors={['#ffffff22', '#ffffff05']}
        style={StyleSheet.absoluteFill}
      />
    </SubMenu.Background>
  }
>
  ...
</SubMenu.Content>
```

Passing `background={null}` removes the layer.

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content replacing the theme default layer   |
| `className`    | `string`          | -       | Additional CSS class for the background container  |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported |

#### SubMenu.Trigger

Menu row that opens the sub-menu's card. The card repeats the row's children as its first row.

| prop                | type                                               | default | description                                                                                                                                              |
| ------------------- | -------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`                                  | -       | The trigger content (title, icons, indicator, etc.)                                                                                                      |
| `textValue`         | `string`                                           | -       | Text of the row, for screen readers                                                                                                                      |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open`, `data-pressed` and `data-disabled`; the pressed and disabled looks are rules on them                    |
| `style`             | `ViewStyle \| ((state) => ViewStyle)`              | -       | Raw override: wins over className and the trigger's own motion                                                                                           |
| `isDisabled`        | `boolean`                                          | `false` | Whether the trigger is disabled                                                                                                                          |
| `animation`         | `SubMenuTriggerAnimation`                          | -       | How the trigger moves between states: its pressed look, and any state class you add, on the base timing (200 ms, `ease-out`); `false` changes it at once |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                                                                    |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported                                                                                                  |

The row is at least 44 px tall. It fills with the `default` color while pressed, and reports `aria-expanded`.

#### SubMenu.TriggerIndicator

Indicator icon that turns when the submenu opens. Defaults to a chevron-right icon, mirrored in RTL. In the card's first row it shows its open look.

| prop           | type                               | default | description                                                                                                                                              |
| -------------- | ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`                  | -       | Custom indicator content (replaces default chevron); it doesn't turn unless a class does                                                                 |
| `className`    | `string`                           | -       | Classes for the indicator. It carries its trigger's `data-open`, `data-pressed` and `data-disabled`; the chevron turns with `data-[open=true]:rotate-90` |
| `style`        | `ViewStyle`                        | -       | Raw override: wins over className and the indicator's own motion                                                                                         |
| `iconProps`    | `SubMenuTriggerIndicatorIconProps` | -       | Icon configuration for the default chevron                                                                                                               |
| `animation`    | `SubMenuTriggerIndicatorAnimation` | -       | How the indicator moves                                                                                                                                  |
| `...ViewProps` | `ViewProps`                        | -       | All standard React Native View props are supported                                                                                                       |

##### SubMenuTriggerIndicatorIconProps

| prop             | type     | default          | description                                                                                                                     |
| ---------------- | -------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`             | Size of the indicator icon                                                                                                      |
| `color`          | `string` | -                | Color of the indicator icon; wins over `colorClassName`                                                                         |
| `colorClassName` | `string` | `'accent-muted'` | Classes for the icon's color (`accent-*`). The icon carries its trigger's data attributes: `data-[open=true]:accent-foreground` |
| `className`      | `string` | -                | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                                                   |

##### SubMenuTriggerIndicatorAnimation

- `undefined`: default motion
- `false`: the indicator changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property    | animates | default                           |
| ----------- | -------- | --------------------------------- |
| `transform` | The turn | `{ duration: 395, bounce: -0.1 }` |

#### SubMenu.Content

The card that opens over the menu. It has the menu card's look and is placed with its first row over the trigger row.

| prop           | type                      | default                           | description                                                                                                                                                 |
| -------------- | ------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`         | -                                 | The submenu items (`Menu.Item`, `Menu.Group`, another `SubMenu`, etc.)                                                                                      |
| `header`       | `React.ReactNode`         | The children of `SubMenu.Trigger` | The card's first row, which goes back to the menu behind when pressed; `null` removes it                                                                    |
| `background`   | `React.ReactNode`         | `<SubMenu.Background />`          | Background layer behind the card. The default follows the library theme; `null` removes it                                                                  |
| `isScrollable` | `boolean`                 | `true`                            | Whether the items scroll inside the card when it is limited to the room on screen                                                                           |
| `dismissLabel` | `string`                  | `'Dismiss'`                       | What screen readers call the area around the card that closes the menu                                                                                      |
| `className`    | `string`                  | -                                 | Classes for the card. It carries `data-open` (`false` while it is measured and placed and while it closes) and `data-nested-open` (a deeper card is on top) |
| `style`        | `ViewStyle`               | -                                 | Raw override: wins over className and the card's own motion                                                                                                 |
| `animation`    | `SubMenuContentAnimation` | -                                 | How the card enters, exits and moves behind a deeper card                                                                                                   |
| `...ViewProps` | `ViewProps`               | -                                 | All standard React Native View props are supported                                                                                                          |

The first row is a pressable row with the trigger's look, shown as open. A custom `header` renders inside that row and goes back when pressed too. With `header={null}`, a press on the card behind or the Android back button goes back.

```tsx
<SubMenu.Content
  header={
    <Text className="flex-1 text-base font-medium text-foreground">Back</Text>
  }
>
  ...
</SubMenu.Content>
```

##### SubMenuContentAnimation

How the card enters and exits, and scales behind a deeper card. The entrance and the exit are transitions between the card's `data-[open=false]:` look (hidden, 0.9 of its height) and its `data-[open=true]:` look, so classes set the looks and `animation` times the change.

- `undefined`: default motion
- `false`: the card appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below

The card opens over the rows of the menu behind, and a card that fades in slowly shows its rows and the menu's at once. So it enters in two steps: the card and its first row, which lies over the trigger row, turn solid in 60 ms, then its other rows fade in on it (150 ms, after 40 ms). Meanwhile it grows downward from the trigger row: its height scales from 0.9, its width stays, so the first row never moves off the trigger row. It leaves in 200 ms: it shrinks back toward the trigger row for 150 ms, stays solid for the first 100 ms and fades out over the next 100 ms.

`animation={false}` turns off the fade of the rows too; other values of `animation` time the card and leave the rows' fade as it is.

| property    | animates                                                        | default                                                                                                      |
| ----------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `opacity`   | The fade of the card                                            | `{ duration: 60, easing: 'ease-out' }` entering, `{ duration: 100, easing: 'ease-out', delay: 100 }` exiting |
| `transform` | The growth from the trigger row; the scale behind a deeper card | `{ duration: 300, bounce: 0.1 }` entering, `{ duration: 150, easing: 'ease-out' }` exiting                   |
| `entering`  | A timing for the entrance only                                  | -                                                                                                            |
| `exiting`   | A timing for the exit only                                      | -                                                                                                            |

```tsx
<SubMenu.Content
  className="data-[open=false]:scale-y-75"
  animation={{ entering: { duration: 250, bounce: 0 } }}
>
  ...
</SubMenu.Content>
```

## Hooks

### useMenu

Hook to access the state of the menu. Must be used within a `Menu` component. It re-renders the caller when the menu opens, closes or changes side.

```tsx
import { useMenu } from 'heroui-native';

const { isOpen, open, close, toggle, presentation, side } = useMenu();
```

#### Returns

| property       | type                                                  | description                                                                                                                                        |
| -------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`       | `boolean`                                             | Whether the menu is open                                                                                                                           |
| `onOpenChange` | `(isOpen: boolean) => void`                           | Opens or closes the menu; in controlled mode it asks the parent                                                                                    |
| `open`         | `() => void`                                          | Opens the menu                                                                                                                                     |
| `close`        | `() => void`                                          | Closes the menu                                                                                                                                    |
| `toggle`       | `() => void`                                          | Opens the menu when it is closed, closes it when it is open                                                                                        |
| `presentation` | `'popover' \| 'dialog' \| 'bottom-sheet'`             | How the content is presented, from the root                                                                                                        |
| `isDisabled`   | `boolean`                                             | Whether the root disables its triggers                                                                                                             |
| `side`         | `'top' \| 'bottom' \| 'left' \| 'right' \| undefined` | The side of the trigger the content is on, after a flip. `undefined` until the content is placed, and outside the popover presentation             |
| `align`        | `'start' \| 'center' \| 'end' \| undefined`           | The alignment of the content along the trigger, as it was asked for. `undefined` until the content is placed, and outside the popover presentation |

The hook reads the nearest popup. Inside a `SubMenu` (its trigger or its card) it returns that sub-menu's state, so `close()` there closes the sub-menu card, not the menu.

### useMenuGroup

Inside a group, `useMenuGroup()` returns the current `value`, `onValueChange`, `selectionMode`, `isDisabled`, `disabledValues`, `shouldCloseOnSelect` and `disallowEmptySelection`. Use `useMenuItem()` inside a row to track just that item.

### useMenuGroupSubscription

Mount the listener alongside the group inside the menu content so they share a lifetime. The listener receives accepted changes without rerendering for selection updates. It skips the initial value and rejected requests.

```tsx
import {
  Menu,
  useMenuGroupSubscription,
  type MenuGroupRef,
} from 'heroui-native';
import { useRef } from 'react';

function Channels() {
  const ref = useRef<MenuGroupRef>(null);

  useMenuGroupSubscription(ref, {
    callback(next, previous) {
      console.log('Channels changed', previous, next);
    },
  });

  return (
    <Menu.Group ref={ref} selectionMode="multiple" defaultValue={['email']}>
      <Menu.Item value="email">Email</Menu.Item>
      <Menu.Item value="push">Push</Menu.Item>
    </Menu.Group>
  );
}
```

Read `ref.current?.getValue()` for a snapshot. For manual cleanup, `ref.current?.subscribe({ callback, signal })` returns an unsubscribe function. Both APIs accept an optional `AbortSignal`.

### useMenuItem

Hook to access the menu item context. Must be used within a `Menu.Item` component.

```tsx
import { useMenuItem } from 'heroui-native';

const { value, isSelected, isDisabled, variant } = useMenuItem();
```

#### Returns

| property     | type                    | description                            |
| ------------ | ----------------------- | -------------------------------------- |
| `value`      | `string \| undefined`   | Item value                             |
| `isSelected` | `boolean`               | Whether the item is currently selected |
| `isDisabled` | `boolean`               | Whether the item is disabled           |
| `variant`    | `'default' \| 'danger'` | Visual variant of the item             |

### useMenuAnimation

Hook to access the swipe of the menu's content in the dialog presentation, as shared values. An overlay or a custom backdrop can follow them. Must be used within a `Menu` component.

```tsx
import { useMenuAnimation } from 'heroui-native';

const { progress, isDragging } = useMenuAnimation();
```

#### Returns

| property                           | type                   | description                                                                                                       |
| ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `progress`                         | `SharedValue<number>`  | `1` while the content rests open. A swipe down moves it toward `2` (off screen, dismissed); a swipe up toward `0` |
| `isDragging`                       | `SharedValue<boolean>` | Whether the content is being dragged                                                                              |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether the content is moving after the finger left it                                                            |

In the popover and bottom-sheet presentations there is no swipe: `progress` stays at `1`.

### useSubMenu

Hook to access the state of the sub-menu. Must be used within a `SubMenu` component.

```tsx
import { useSubMenu } from 'heroui-native';

const { isOpen, open, close, toggle } = useSubMenu();
```

#### Returns

| property       | type                                                  | description                                                                          |
| -------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `isOpen`       | `boolean`                                             | Whether the sub-menu is open                                                         |
| `onOpenChange` | `(isOpen: boolean) => void`                           | Opens or closes the sub-menu; in controlled mode it asks the parent                  |
| `open`         | `() => void`                                          | Opens the sub-menu's card                                                            |
| `close`        | `() => void`                                          | Closes the sub-menu's card: goes back one level                                      |
| `toggle`       | `() => void`                                          | Opens the card when it is closed, closes it when it is open                          |
| `presentation` | `'popover' \| 'dialog' \| 'bottom-sheet'`             | Always `'popover'` for a sub-menu                                                    |
| `isDisabled`   | `boolean`                                             | Whether the sub-menu disables its trigger                                            |
| `side`         | `'top' \| 'bottom' \| 'left' \| 'right' \| undefined` | Where the card was placed. `undefined` until the card is placed                      |
| `align`        | `'start' \| 'center' \| 'end' \| undefined`           | The alignment of the card, as it was asked for. `undefined` until the card is placed |

## Special Notes

### Native Modal

Inside a screen presented as a native modal (`presentation: 'modal' | 'formSheet' | 'pageSheet'`) or a React Native `<Modal>`, wrap the screen's root with `PortalScope`. This is required on iOS and Android: without it the menu renders in the app root, behind the modal. Inside the scope it renders in the modal, in the modal's coordinate space, so it opens next to its trigger without an `offset` workaround:

```tsx
import { PortalScope } from 'heroui-native';

export default function FormSheetScreen() {
  return (
    <PortalScope>
      <Menu>{/* ... */}</Menu>
    </PortalScope>
  );
}
```

`fullWindow` on `Menu.Portal` (iOS) also renders above native modals, but positions the menu relative to the window while its trigger is measured relative to the modal, so it can open away from its trigger. Use `PortalScope` inside native modals.
