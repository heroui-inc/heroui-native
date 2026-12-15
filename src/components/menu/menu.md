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
    <Menu.Content presentation="popover">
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

- **Menu**: Main container that manages open/close state, positioning, and provides context to child components.
- **Menu.Trigger**: Clickable element that toggles the menu visibility.
- **Menu.Portal**: Renders menu content in a portal layer above other content.
- **Menu.Overlay**: Optional background overlay to capture outside clicks and close the menu.
- **Menu.Content**: Container for menu content with two presentation modes: floating popover with positioning and collision detection, or bottom sheet modal.
- **Menu.Close**: Close button that dismisses the menu when pressed.
- **Menu.Label**: Non-interactive section heading text within the menu.
- **Menu.Group**: Groups menu items with optional selection state (none, single, multiple).
- **Menu.Item**: Pressable menu item with animated press feedback. Standalone or within a Group for selection.
- **Menu.ItemTitle**: Primary label text for a menu item.
- **Menu.ItemDescription**: Secondary description text for a menu item.
- **Menu.ItemIndicator**: Visual selection indicator (checkmark or dot) for a menu item.
- **SubMenu**: Root container that manages the expand/collapse state and provides animation context to children.
- **SubMenu.Background**: Absolute-fill layer that paints the sub-menu surface while it is open. Rendered automatically; replaceable via the `background` prop on `SubMenu`.
- **SubMenu.Trigger**: Pressable row that toggles the submenu open/closed. Styled like a regular menu item.
- **SubMenu.TriggerIndicator**: Animated chevron icon (default: chevron-right) that rotates when the submenu opens/closes. Place inside `SubMenu.Trigger`.
- **SubMenu.Content**: Absolutely positioned container that animates its height when the submenu opens/closes. Place `Menu.Item` elements inside.

## Usage

### Basic Usage

The Menu component uses compound parts to create a floating context menu.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="popover" width={220}>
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
    <Menu.Content presentation="popover" width={260}>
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
    <Menu.Content presentation="popover" width={180}>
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
    <Menu.Content presentation="popover" width={250}>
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

Nest a `SubMenu` inside `Menu.Content` to reveal additional items on press.

```tsx
<Menu>
  <Menu.Trigger render={<Button variant="secondary" />}>
    Editor Menu
  </Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="popover" width={240}>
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

### Danger Variant

Use `variant="danger"` on a menu item for destructive actions.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="popover" width={220}>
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

An item fills with the `default` color (a 10% `danger` on the danger variant) and scales to 0.98 while pressed; items inside a sub-menu don't scale. A `data-[pressed=true]:` class replaces either look and animates (see [Data attributes](#data-attributes)):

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

The content mounts hidden while it is measured and placed, then enters: it fades in, grows from 0.97 and slides in from the trigger over 200 ms. It carries `data-ready` (`false` until placed), so the look it enters from is a class:

```tsx
<Menu.Content
  presentation="popover"
  className="data-[ready=false]:scale-90 data-[ready=false]:opacity-0"
>
  ...
</Menu.Content>
```

`animation` times the entrance and the exit (a 150 ms fade and slide back). `entering` / `exiting` take a timing for one direction, or a preset that replaces it:

```tsx
import { ZoomIn, ZoomOut } from 'react-native-reanimated';

{
  /* A bouncier entrance and exit */
}
<Menu.Content presentation="popover" animation={{ duration: 300, bounce: 0.2 }}>
  ...
</Menu.Content>;

{
  /* A spring in, a quick curve out */
}
<Menu.Content
  presentation="popover"
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Menu.Content>;

{
  /* Presets */
}
<Menu.Content
  presentation="popover"
  animation={{ entering: ZoomIn, exiting: ZoomOut }}
>
  ...
</Menu.Content>;

{
  /* No motion */
}
<Menu.Content presentation="popover" animation={false}>
  ...
</Menu.Content>;
```

While a sub-menu is open, the content carries `data-sub-menu-open`, drops its shadow and scales to 0.98 behind it with a 420 ms spring; `data-[sub-menu-open=true]:*` restyles that look.

### Placements

Control where the menu appears relative to the trigger.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="popover" placement="right" width={200}>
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

### BottomSheet Presentation

Use `presentation="bottom-sheet"` to display menu content as a bottom sheet modal.

```tsx
<Menu presentation="bottom-sheet">
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="bottom-sheet">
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

### Dot Indicator

Use `variant="dot"` on `Menu.ItemIndicator` to show a filled circle instead of a checkmark.

```tsx
<Menu>
  <Menu.Trigger>...</Menu.Trigger>
  <Menu.Portal>
    <Menu.Overlay />
    <Menu.Content presentation="popover" width={180}>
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
        <Menu.Content presentation="popover" width={250}>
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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/menu.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

| Attribute            | `true` when                                               | Parts                                                |
| -------------------- | --------------------------------------------------------- | ---------------------------------------------------- |
| `data-open`          | The menu is open                                          | `Menu.Trigger`                                       |
| `data-open`          | The sub-menu is open                                      | `SubMenu`, `SubMenu.Content`, sub-menu trigger parts |
| `data-ready`         | The content is measured and placed (popover presentation) | `Menu.Content`                                       |
| `data-sub-menu-open` | A sub-menu inside is open (popover presentation)          | `Menu.Content`                                       |
| `data-pressed`       | The item or the sub-menu trigger is pressed               | item parts, sub-menu trigger parts                   |
| `data-selected`      | The item is selected                                      | item parts                                           |
| `data-disabled`      | The trigger, the item or the sub-menu trigger is disabled | `Menu.Trigger`, item parts, sub-menu trigger parts   |

The item parts are `Menu.Item`, `Menu.ItemTitle`, `Menu.ItemDescription`, `Menu.ItemIndicator` and its default icon. The sub-menu trigger parts are `SubMenu.Trigger`, `SubMenu.TriggerIndicator` and its default chevron.

```tsx
<Menu.Item className="data-[selected=true]:bg-accent-soft">...</Menu.Item>
```

`data-disabled` is the effective state: on `Menu.Trigger` the trigger's or the root's `isDisabled`; on `Menu.Item` the item's prop or its group's `isDisabled` and `disabledValues`; on `SubMenu.Trigger` the trigger's or the sub-menu's `isDisabled`. `data-selected` on an item in a `Menu.Group` follows the group's `value`. `Menu.Item` and `SubMenu.Trigger` are animated: a state class you add transitions, timed by their `animation` prop.

## API Reference

### Menu

| prop            | type                          | default     | description                                        |
| --------------- | ----------------------------- | ----------- | -------------------------------------------------- |
| `children`      | `React.ReactNode`             | -           | The content of the menu                            |
| `presentation`  | `'popover' \| 'bottom-sheet'` | `'popover'` | Presentation mode for the menu content             |
| `isOpen`        | `boolean`                     | -           | Controlled open state of the menu                  |
| `isDefaultOpen` | `boolean`                     | -           | Open state when initially rendered (uncontrolled)  |
| `isDisabled`    | `boolean`                     | -           | Whether the menu is disabled                       |
| `animation`     | `MenuRootAnimation`           | -           | Animation configuration for menu root              |
| `onOpenChange`  | `(open: boolean) => void`     | -           | Callback fired when the menu open state changes    |
| `...ViewProps`  | `ViewProps`                   | -           | All standard React Native View props are supported |

#### MenuRootAnimation

- `"disable-all"`: no motion for the menu and every part inside it
- `undefined`: default motion

### Menu.Trigger

| prop                | type                                               | default | description                                                           |
| ------------------- | -------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `children`          | `React.ReactNode`                                  | -       | The trigger element content                                           |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open` and `data-disabled`   |
| `isDisabled`        | `boolean`                                          | `false` | Whether the trigger is disabled                                       |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported               |

### Menu.Portal

| prop         | type                           | default | description                                                                                                                                                                                                     |
| ------------ | ------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`   | `React.ReactNode`              | -       | The portal content                                                                                                                                                                                              |
| `className`  | `string`                       | -       | Additional CSS class for the portal container                                                                                                                                                                   |
| `hostName`   | `string`                       | -       | Optional name of the host element for the portal                                                                                                                                                                |
| `fullWindow` | `boolean \| FullWindowOptions` | `false` | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the menu is positioned relative to the window. No effect on Android |
| `forceMount` | `boolean`                      | -       | Force mount the portal regardless of open state                                                                                                                                                                 |

### Menu.Overlay

| prop                | type                   | default | description                                             |
| ------------------- | ---------------------- | ------- | ------------------------------------------------------- |
| `className`         | `string`               | -       | Additional CSS class for the overlay                    |
| `closeOnPress`      | `boolean`              | `true`  | Whether to close the menu when the overlay is pressed   |
| `animation`         | `MenuOverlayAnimation` | -       | Animation configuration for overlay                     |
| `forceMount`        | `boolean`              | -       | Force mount the overlay regardless of open state        |
| `...PressableProps` | `PressableProps`       | -       | All standard React Native Pressable props are supported |

#### MenuOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type                              | default                        | description                                                                          |
| ---------- | --------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, `{ duration: 200 }`  | A timing for the default fade-in only, or your own preset (it keeps its own timing)  |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, `{ duration: 150 }` | A timing for the default fade-out only, or your own preset (it keeps its own timing) |

The overlay's strength is its color: `className="bg-black/40"`. In the dialog and bottom-sheet presentations its opacity follows the content and the swipe, on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. `animation={false}` keeps it fully shown while open, for a backdrop that animates itself.

### Menu.Content (Popover)

Props when `presentation="popover"`.

| prop              | type                                             | default         | description                                                                                                                   |
| ----------------- | ------------------------------------------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `children`        | `React.ReactNode`                                | -               | The menu content                                                                                                              |
| `presentation`    | `'popover'`                                      | -               | Presentation mode (must match Menu root)                                                                                      |
| `placement`       | `'top' \| 'bottom' \| 'left' \| 'right'`         | `'bottom'`      | Where the menu appears relative to the trigger                                                                                |
| `align`           | `'start' \| 'center' \| 'end'`                   | `'center'`      | Alignment of the menu relative to the trigger                                                                                 |
| `avoidCollisions` | `boolean`                                        | `true`          | Whether to reposition to avoid screen edges                                                                                   |
| `offset`          | `number`                                         | `9`             | Distance from the trigger element in pixels                                                                                   |
| `alignOffset`     | `number`                                         | `0`             | Offset along the alignment axis in pixels                                                                                     |
| `width`           | `'content-fit' \| 'trigger' \| 'full' \| number` | `'content-fit'` | Content width sizing strategy                                                                                                 |
| `className`       | `string`                                         | -               | Classes for the content container. It carries `data-ready` (`false` while it is measured and placed) and `data-sub-menu-open` |
| `animation`       | `MenuContentAnimation`                           | -               | How the content enters, exits and moves behind a sub-menu                                                                     |
| `...ViewProps`    | `ViewProps`                                      | -               | All standard React Native View props are supported                                                                            |

#### MenuContentAnimation

How the content enters, exits and scales behind an open sub-menu (popover presentation).

- `undefined`: default motion
- `false`: the content appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below. `entering` / `exiting` take a timing for one direction or a preset

| property    | animates                                                                                                         | default                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `opacity`   | The entrance's fade                                                                                              | `{ duration: 200, easing: 'ease-out' }` |
| `transform` | The entrance's scale and slide; the scale behind a sub-menu (`{ duration: 420, bounce: 0 }` once one has opened) | `{ duration: 200, easing: 'ease-out' }` |
| `entering`  | A timing for the entrance only, or a layout animation preset that replaces it (played once placed)               | -                                       |
| `exiting`   | A timing for the exit only (a fade and slide back toward the trigger over 150 ms), or a preset that replaces it  | -                                       |

### Menu.Content (BottomSheet)

Props when `presentation="bottom-sheet"`.

| prop                        | type                                 | default    | description                                                                                                 |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------- |
| `children`                  | `ReactNode`                          | -          | The bottom sheet content                                                                                    |
| `presentation`              | `'bottom-sheet'`                     | -          | Presentation mode - must be 'bottom-sheet' and match Menu.Root presentation prop (required)                 |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                        |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the content container                                                            |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`        |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                       |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name` and TrueSheet's own `presentation` |

The sheet is presented when the Menu opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Menu. Requires `@lodev09/react-native-true-sheet`.

### Menu.Close

Extends `CloseButtonProps`. Automatically closes the menu when pressed.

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
| `forceMount`   | `boolean`                    | `true`        | Force mount the indicator regardless of selected state                                                    |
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

| prop            | type                      | default | description                                                                                                                      |
| --------------- | ------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`         | -       | The sub-menu content (trigger, content, and other items)                                                                         |
| `isOpen`        | `boolean`                 | -       | Controlled open state of the sub-menu                                                                                            |
| `isDefaultOpen` | `boolean`                 | -       | Open state when initially rendered (uncontrolled)                                                                                |
| `isDisabled`    | `boolean`                 | `false` | Whether the sub-menu is disabled                                                                                                 |
| `className`     | `string`                  | -       | Classes for the expanding container. It carries `data-open`; its open margins, padding, outline and shadow are `data-open` rules |
| `style`         | `ViewStyle`               | -       | Raw override: wins over className and the container's own motion                                                                 |
| `background`    | `React.ReactNode`         | -       | Background layer behind the open sub-menu surface                                                                                |
| `animation`     | `SubMenuRootAnimation`    | -       | How the sub-menu expands and collapses                                                                                           |
| `onOpenChange`  | `(open: boolean) => void` | -       | Callback fired when the sub-menu open state changes                                                                              |
| `...ViewProps`  | `ViewProps`               | -       | All standard React Native View props are supported                                                                               |

##### SubMenuRootAnimation

The sub-menu expands over the menu when it opens: it grows from the trigger row to the trigger and its content, reaches past the menu's edges and pads around the content. That open look is a `data-open` rule on the container, so margin and padding classes restyle it and animate. The rule sets each edge, and in React Native an edge wins over `px-*`, `mx-*` or `m-*`, so use edge classes (`pl-*`, `pr-*`, `pt-*`, `mt-*`, `mb-*`, `ml-*`, `mr-*`):

```tsx
<SubMenu className="data-[open=true]:pl-3 data-[open=true]:pr-3 data-[open=true]:pt-4">
  ...
</SubMenu>
```

- `undefined`: default motion
- `false`: the sub-menu opens and closes at once
- `"disable-all"`: no motion for the sub-menu and its parts
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property                                                    | animates                                        | default                           |
| ----------------------------------------------------------- | ----------------------------------------------- | --------------------------------- |
| `height`                                                    | The growth to the content                       | `{ duration: 355, bounce: 0.06 }` |
| `marginTop` / `marginBottom` / `marginLeft` / `marginRight` | The reach past the menu's edges (`-16` open)    | `{ duration: 355, bounce: 0.06 }` |
| `paddingLeft` / `paddingRight` / `paddingTop`               | The padding around the content (`6`, `12` open) | `{ duration: 355, bounce: 0.06 }` |

The default background fades out over 200 ms as the sub-menu collapses.

#### SubMenu.Background

Absolute-fill layer rendered behind the open sub-menu surface. It paints the sub-menu surface coat (`--color-overlay`) and, with no children, the layer chosen by the active library theme — a `GlassView` blur under the `glass` theme, nothing under the default theme.

The surface is mounted only while the sub-menu is open (and faded out on close) so the collapsed trigger row keeps the menu surface it sits on. That matters under themes with a translucent `--color-overlay`, where a permanent coat would tint the trigger row twice and make it read differently from its sibling `Menu.Item`s.

Replace it via the `background` prop on `SubMenu` — a custom node takes over the mount and exit transition as well, so wrap content in `SubMenu.Background` to keep the absolute-fill, surface coat, and clipping:

```tsx
<SubMenu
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
</SubMenu>
```

Passing `background={null}` removes the layer entirely, leaving the open sub-menu transparent over the menu content.

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content replacing the theme default layer   |
| `className`    | `string`          | -       | Additional CSS class for the background container  |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported |

#### SubMenu.Trigger

| prop                | type                                               | default | description                                                                                                                                                                    |
| ------------------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`          | `React.ReactNode`                                  | -       | The trigger content (title, icons, indicator, etc.)                                                                                                                            |
| `textValue`         | `string`                                           | -       | Accessible text value announced by screen readers                                                                                                                              |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open`, `data-pressed` and `data-disabled`; the disabled look is a `data-disabled` rule                                               |
| `style`             | `ViewStyle \| ((state) => ViewStyle)`              | -       | Raw override: wins over className and the trigger's own motion                                                                                                                 |
| `isDisabled`        | `boolean`                                          | `false` | Whether the trigger is disabled                                                                                                                                                |
| `animation`         | `SubMenuTriggerAnimation`                          | -       | How the trigger moves between states: its dim while another sub-menu is open, and any state class you add, on the base timing (200 ms, `ease-out`); `false` changes it at once |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                                                                                          |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported                                                                                                                        |

#### SubMenu.TriggerIndicator

Indicator icon that turns when the submenu opens. Defaults to a chevron-right icon, mirrored in RTL.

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

| prop                | type                      | default | description                                                                               |
| ------------------- | ------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`         | -       | The submenu items (Menu.Item, Menu.Group, etc.)                                           |
| `className`         | `string`                  | -       | Classes for the content. It carries `data-open` and fades in on it                        |
| `animation`         | `SubMenuContentAnimation` | -       | How the content fades: `{ duration: 150 }` by default; `false` shows and hides it at once |
| `...PressableProps` | `PressableProps`          | -       | All standard React Native Pressable props are supported                                   |

## Hooks

### useMenu

Hook to access the menu root context. Must be used within a `Menu` component.

```tsx
import { useMenu } from 'heroui-native';

const { isOpen, onOpenChange, presentation, isDisabled } = useMenu();
```

#### Returns

| property       | type                          | description                             |
| -------------- | ----------------------------- | --------------------------------------- |
| `isOpen`       | `boolean`                     | Whether the menu is currently open      |
| `onOpenChange` | `(open: boolean) => void`     | Callback to change the open state       |
| `presentation` | `'popover' \| 'bottom-sheet'` | Current presentation mode               |
| `isDisabled`   | `boolean \| undefined`        | Whether the menu is disabled            |
| `nativeID`     | `string`                      | Unique identifier for the menu instance |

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

Hook to access the menu animation context. Must be used within a `Menu` component.

```tsx
import { useMenuAnimation } from 'heroui-native';

const { progress, isDragging } = useMenuAnimation();
```

#### Returns

| property     | type                   | description                                               |
| ------------ | ---------------------- | --------------------------------------------------------- |
| `progress`   | `SharedValue<number>`  | Animation progress shared value (0=idle, 1=open, 2=close) |
| `isDragging` | `SharedValue<boolean>` | Whether the bottom sheet is currently being dragged       |

### useSubMenu

Hook to access the sub-menu context. Must be used within a `SubMenu` component.

```tsx
import { useSubMenu } from 'heroui-native';

const { isOpen, onOpenChange, isDisabled } = useSubMenu();
```

#### Returns

| property       | type                      | description                                 |
| -------------- | ------------------------- | ------------------------------------------- |
| `isOpen`       | `boolean`                 | Whether the sub-menu is currently open      |
| `onOpenChange` | `(open: boolean) => void` | Callback to change the open state           |
| `isDisabled`   | `boolean`                 | Whether the sub-menu is disabled            |
| `nativeID`     | `string`                  | Unique identifier for the sub-menu instance |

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
