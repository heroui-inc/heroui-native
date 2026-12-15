# Select

Displays a list of options for the user to pick from—triggered by a button.

## Import

```tsx
import { Select } from 'heroui-native';
```

## Anatomy

```tsx
<Select>
  <Select.Trigger>
    <Select.Value />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content>
      <Select.Close />
      <Select.ListLabel>...</Select.ListLabel>
      <Select.Item>
        <Select.ItemLabel />
        <Select.ItemDescription>...</Select.ItemDescription>
        <Select.ItemIndicator />
      </Select.Item>
    </Select.Content>
  </Select.Portal>
</Select>
```

- **Select**: Main container that manages open/close state, value selection and provides context to child components.
- **Select.Trigger**: Clickable element that toggles the select visibility. Wraps any child element with press handlers. Supports `variant` prop (`'default'` or `'unstyled'`).
- **Select.Value**: Displays the selected value or placeholder text. Automatically updates when selection changes. Styling changes based on selection state.
- **Select.TriggerIndicator**: Optional visual indicator showing open/close state. Renders an animated chevron icon by default that rotates when the select opens/closes.
- **Select.Portal**: Renders select content in a portal layer above other content. Ensures proper stacking and positioning.
- **Select.Overlay**: Optional background overlay. Can be transparent or semi-transparent to capture outside clicks.
- **Select.Content**: Container for select content with three presentation modes: popover (floating with positioning), bottom sheet modal, or dialog modal.
- **Select.Close**: Close button for the select. Can accept custom children or uses default close icon.
- **Select.ListLabel**: Label for the list of items with pre-styled typography.
- **Select.Item**: Selectable option item. Handles selection state and press events.
- **Select.ItemLabel**: Displays the label text for an item.
- **Select.ItemDescription**: Optional description text for items with muted styling.
- **Select.ItemIndicator**: Optional indicator shown for selected items. Renders a check icon by default.

## Usage

### Basic Usage

The Select component uses compound parts to create dropdown selection interfaces.

```tsx
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### With Value Display

Display the selected value in the trigger using the Value component.

```tsx
<Select>
  <Select.Trigger>
    <Select.Value placeholder="Choose an option" />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="apple" label="Apple" />
      <Select.Item value="orange" label="Orange" />
      <Select.Item value="banana" label="Banana" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Popover Presentation

Use popover presentation for floating content with automatic positioning.

```tsx
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover" placement="bottom" align="center">
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Width Control

Control the width of the select content using the `width` prop. This only works with popover presentation.

```tsx
{
  /* Fixed width in pixels */
}
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover" width={280}>
      <Select.Item value="1" label="Item 1" />
    </Select.Content>
  </Select.Portal>
</Select>;

{
  /* Match trigger width */
}
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover" width="trigger">
      <Select.Item value="1" label="Item 1" />
    </Select.Content>
  </Select.Portal>
</Select>;

{
  /* Full width (100%) */
}
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover" width="full">
      <Select.Item value="1" label="Item 1" />
    </Select.Content>
  </Select.Portal>
</Select>;

{
  /* Auto-size to content (default) */
}
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover" width="content-fit">
      <Select.Item value="1" label="Item 1" />
    </Select.Content>
  </Select.Portal>
</Select>;
```

### BottomSheet Presentation

Use bottom sheet for mobile-optimized selection experience.

```tsx
<Select presentation="bottom-sheet">
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="bottom-sheet" detents={[0.35]}>
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Dialog Presentation

Use dialog presentation for centered modal-style selection.

```tsx
<Select presentation="dialog">
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="dialog">
      <Select.Close />
      <Select.ListLabel>Choose an option</Select.ListLabel>
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Custom Item Content

Customize item appearance with custom content and indicators.

```tsx
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="us" label="United States">
        <View className="flex-row items-center gap-3 flex-1">
          <Text>🇺🇸</Text>
          <Select.ItemLabel />
        </View>
        <Select.ItemIndicator />
      </Select.Item>
      <Select.Item value="uk" label="United Kingdom">
        <View className="flex-row items-center gap-3 flex-1">
          <Text>🇬🇧</Text>
          <Select.ItemLabel />
        </View>
        <Select.ItemIndicator />
      </Select.Item>
    </Select.Content>
  </Select.Portal>
</Select>
```

### Custom item state

Pass JSX to `Select.Item`. Use state classes for styling or call `useSelectItem()` inside a child when the content depends on selection.

```tsx
import { Select, useSelectItem } from 'heroui-native';

function CountryDescription() {
  const { isSelected } = useSelectItem();

  return (
    <Select.ItemDescription>
      {isSelected ? 'Current country' : 'Choose this country'}
    </Select.ItemDescription>
  );
}

// Inside Select.Content
<Select.Item value="us" label="United States">
  <Select.ItemLabel className="data-[selected=true]:text-accent" />
  <CountryDescription />
  <Select.ItemIndicator />
</Select.Item>;
```

### With Item Description

Add descriptions to items for additional context.

```tsx
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="basic" label="Basic">
        <View className="flex-1">
          <Select.ItemLabel />
          <Select.ItemDescription>
            Essential features for personal use
          </Select.ItemDescription>
        </View>
        <Select.ItemIndicator />
      </Select.Item>
    </Select.Content>
  </Select.Portal>
</Select>
```

### With Trigger Indicator

Add a visual indicator to show the open/close state of the select. The indicator turns over when the select opens; it carries `data-open`, so a rotate class replaces the turn and `animation` times it:

```tsx
<Select>
  <Select.Trigger>
    <Select.Value placeholder="Select one" />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>

<Select.TriggerIndicator className="data-[open=true]:rotate-90" />
<Select.TriggerIndicator animation={{ duration: 300, easing: 'ease-out' }} />
```

### Pressed Items

A disabled item is dimmed. Items have no pressed look by default; a `data-[pressed=true]:` class adds one and animates (see [Data attributes](#data-attributes)):

```tsx
<Select.Item
  value="1"
  label="Option 1"
  className="rounded-xl data-[pressed=true]:bg-default"
/>
```

### Content Motion

The content mounts hidden while it is measured and placed, then enters: it fades in, grows from 0.97 and slides in from the trigger over 200 ms. It carries `data-ready` (`false` until placed), so the look it enters from is a class:

```tsx
<Select.Content
  presentation="popover"
  className="data-[ready=false]:scale-90 data-[ready=false]:opacity-0"
>
  ...
</Select.Content>
```

`animation` times the entrance and the exit (a 150 ms fade and slide back). `entering` / `exiting` take a timing for one direction, or a preset that replaces it:

```tsx
import { ZoomIn, ZoomOut } from 'react-native-reanimated';

{
  /* A bouncier entrance and exit */
}
<Select.Content
  presentation="popover"
  animation={{ duration: 300, bounce: 0.2 }}
>
  ...
</Select.Content>;

{
  /* A spring in, a quick curve out */
}
<Select.Content
  presentation="popover"
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Select.Content>;

{
  /* Presets */
}
<Select.Content
  presentation="popover"
  animation={{ entering: ZoomIn, exiting: ZoomOut }}
>
  ...
</Select.Content>;

{
  /* No motion */
}
<Select.Content presentation="popover" animation={false}>
  ...
</Select.Content>;
```

### Custom Trigger with Unstyled Variant

Use the `unstyled` variant when composing a custom trigger with other components like Button.

```tsx
<Select>
  <Select.Trigger variant="unstyled" render={<Button variant="secondary" />}>
    <Select.Value placeholder="Select..." />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Controlled Mode

Control the select state programmatically.

```tsx
const [value, setValue] = useState();
const [isOpen, setIsOpen] = useState(false);

<Select
  value={value}
  onValueChange={setValue}
  isOpen={isOpen}
  onOpenChange={setIsOpen}
>
  <Select.Trigger>
    <Select.Value placeholder="Select..." />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content presentation="popover">
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>;
```

## Example

```tsx
import { Select, Separator } from 'heroui-native';
import React, { useState } from 'react';

type SelectOption = {
  value: string;
  label: string;
};

const US_STATES: SelectOption[] = [
  { value: 'CA', label: 'California' },
  { value: 'NY', label: 'New York' },
  { value: 'TX', label: 'Texas' },
  { value: 'FL', label: 'Florida' },
];

export default function SelectExample() {
  const [value, setValue] = useState<SelectOption | undefined>();

  return (
    <Select value={value} onValueChange={setValue}>
      <Select.Trigger>
        <Select.Value placeholder="Select one" />
        <Select.TriggerIndicator />
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay />
        <Select.Content presentation="popover" width="trigger">
          <Select.ListLabel className="mb-2">Choose a state</Select.ListLabel>
          {US_STATES.map((state, index) => (
            <React.Fragment key={state.value}>
              <Select.Item value={state.value} label={state.label} />
              {index < US_STATES.length - 1 && <Separator />}
            </React.Fragment>
          ))}
        </Select.Content>
      </Select.Portal>
    </Select>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/select.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

| Attribute          | `true` when                                               | Parts                                                        |
| ------------------ | --------------------------------------------------------- | ------------------------------------------------------------ |
| `data-open`        | The select is open                                        | `Select.Trigger`, `Select.TriggerIndicator`, default chevron |
| `data-pressed`     | The trigger is pressed                                    | `Select.Trigger`                                             |
| `data-disabled`    | The trigger or the root is disabled                       | `Select.Trigger`                                             |
| `data-placeholder` | No value is selected                                      | `Select.Value`                                               |
| `data-ready`       | The content is measured and placed (popover presentation) | `Select.Content`                                             |
| `data-selected`    | The item is selected                                      | item parts                                                   |
| `data-pressed`     | The item is pressed                                       | item parts                                                   |
| `data-disabled`    | The item is disabled                                      | item parts                                                   |

The item parts are `Select.Item`, `Select.ItemLabel`, `Select.ItemDescription`, `Select.ItemIndicator` and its default check icon.

```tsx
<Select.Trigger className="data-[open=true]:border-accent">...</Select.Trigger>
```

With `render`, the rendered element receives the trigger's attributes, and a render function gets them as state (`isOpen`, `isDisabled`, `isPressed`).

## API Reference

### Select

| prop            | type                                               | default     | description                                                            |
| --------------- | -------------------------------------------------- | ----------- | ---------------------------------------------------------------------- |
| `children`      | `ReactNode`                                        | -           | The content of the select                                              |
| `value`         | `SelectOption \| SelectOption[]`                   | -           | The selected value(s) (controlled mode)                                |
| `onValueChange` | `(value: SelectOption \| SelectOption[]) => void`  | -           | Callback when the value changes                                        |
| `defaultValue`  | `SelectOption \| SelectOption[]`                   | -           | The default selected value(s) (uncontrolled mode)                      |
| `isOpen`        | `boolean`                                          | -           | Whether the select is open (controlled mode)                           |
| `isDefaultOpen` | `boolean`                                          | -           | Whether the select is open when initially rendered (uncontrolled mode) |
| `onOpenChange`  | `(isOpen: boolean) => void`                        | -           | Callback when the select open state changes                            |
| `isDisabled`    | `boolean`                                          | `false`     | Whether the select is disabled                                         |
| `presentation`  | `'popover' \| 'bottom-sheet' \| 'dialog'`          | `'popover'` | Presentation mode for the select content                               |
| `animation`     | `SelectRootAnimation`                              | -           | Animation configuration                                                |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -           | Replaces the element this part renders; its children stay on the part  |
| `...ViewProps`  | `ViewProps`                                        | -           | All standard React Native View props are supported                     |

#### SelectRootAnimation

- `"disable-all"`: no motion for the select and every part inside it
- `undefined`: default motion

### Select.Trigger

| prop                | type                                               | default     | description                                                                                                       |
| ------------------- | -------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `variant`           | `'default' \| 'unstyled'`                          | `'default'` | The variant of the trigger. `'default'` applies pre-styled container styles, `'unstyled'` removes default styling |
| `children`          | `ReactNode`                                        | -           | The trigger element content                                                                                       |
| `className`         | `string`                                           | -           | Classes for the trigger. It carries `data-open`, `data-disabled` and `data-pressed`                               |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -           | Replaces the element this part renders; its children stay on the part                                             |
| `isDisabled`        | `boolean`                                          | -           | Whether the trigger is disabled. The root's `isDisabled` disables it too                                          |
| `...PressableProps` | `PressableProps`                                   | -           | All standard React Native Pressable props are supported                                                           |

### Select.Value

| prop           | type        | default | description                                          |
| -------------- | ----------- | ------- | ---------------------------------------------------- |
| `placeholder`  | `string`    | -       | Placeholder text when no value is selected           |
| `className`    | `string`    | -       | Classes for the value. It carries `data-placeholder` |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported   |

**Note:** The value carries `data-placeholder`, `true` while no value is selected. Its text color depends on it:

- When a value is selected (`data-placeholder=false`): `text-foreground`
- When no value is selected (`data-placeholder=true`): `text-field-placeholder`

Change the placeholder color with `data-[placeholder=true]:text-muted`.

### Select.TriggerIndicator

| prop           | type                              | default | description                                                                                           |
| -------------- | --------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode`                       | -       | Custom indicator content. Defaults to the chevron icon                                                |
| `className`    | `string`                          | -       | Classes for the indicator. It carries `data-open`; `data-[open=true]:-rotate-180` is the default turn |
| `style`        | `ViewStyle`                       | -       | Raw override: wins over className and the indicator's own motion                                      |
| `iconProps`    | `SelectTriggerIndicatorIconProps` | -       | Chevron icon configuration                                                                            |
| `animation`    | `SelectTriggerIndicatorAnimation` | -       | How the indicator moves between states                                                                |
| `...ViewProps` | `ViewProps`                       | -       | All standard React Native View props are supported                                                    |

#### SelectTriggerIndicatorIconProps

| prop             | type     | default               | description                                                                                       |
| ---------------- | -------- | --------------------- | ------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`                  | Size of the icon                                                                                  |
| `color`          | `string` | -                     | Color of the icon; wins over `colorClassName`                                                     |
| `colorClassName` | `string` | `'accent-foreground'` | Classes for the icon's color: an `accent-*` class becomes its color. The icon carries `data-open` |
| `className`      | `string` | -                     | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                     |

#### SelectTriggerIndicatorAnimation

- `undefined`: default motion
- `false`: the indicator changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property    | animates     | default                           |
| ----------- | ------------ | --------------------------------- |
| `transform` | The rotation | `{ duration: 395, bounce: -0.1 }` |

### Select.Portal

| prop           | type                           | default | description                                                                                                                                                                                                         |
| -------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode`                    | -       | The portal content (required)                                                                                                                                                                                       |
| `className`    | `string`                       | -       | Additional CSS classes for the portal container                                                                                                                                                                     |
| `hostName`     | `string`                       | -       | Optional name of the host element for the portal                                                                                                                                                                    |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false` | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the dropdown is positioned relative to the window. No effect on Android |
| `forceMount`   | `boolean`                      | -       | Whether to force mount the component in the DOM                                                                                                                                                                     |
| `...ViewProps` | `ViewProps`                    | -       | All standard React Native View props are supported                                                                                                                                                                  |

### Select.Overlay

| prop                    | type                                               | default | description                                                           |
| ----------------------- | -------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `className`             | `string`                                           | -       | Additional CSS classes for the overlay                                |
| `animation`             | `SelectOverlayAnimation`                           | -       | Animation configuration                                               |
| `closeOnPress`          | `boolean`                                          | `true`  | Whether to close the select when overlay is pressed                   |
| `forceMount`            | `boolean`                                          | -       | Whether to force mount the component in the DOM                       |
| `render`                | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part |
| `...Animated.ViewProps` | `Animated.ViewProps`                               | -       | All Reanimated Animated.View props are supported                      |

#### SelectOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | type                              | default                        | description                                                                          |
| ---------- | --------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, `{ duration: 200 }`  | A timing for the default fade-in only, or your own preset (it keeps its own timing)  |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, `{ duration: 150 }` | A timing for the default fade-out only, or your own preset (it keeps its own timing) |

The overlay's strength is its color: `className="bg-black/40"`. In the dialog and bottom-sheet presentations its opacity follows the content and the swipe, on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. `animation={false}` keeps it fully shown while open, for a backdrop that animates itself.

### Select.Content (Popover Presentation)

| prop                    | type                                               | default         | description                                                                                          |
| ----------------------- | -------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `children`              | `ReactNode`                                        | -               | The select content                                                                                   |
| `width`                 | `number \| 'trigger' \| 'content-fit' \| 'full'`   | `'content-fit'` | Width sizing strategy for the content                                                                |
| `presentation`          | `'popover'`                                        | `'popover'`     | Presentation mode for the select                                                                     |
| `placement`             | `'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`      | Placement of the content relative to trigger                                                         |
| `align`                 | `'start' \| 'center' \| 'end'`                     | `'center'`      | Alignment along the placement axis                                                                   |
| `avoidCollisions`       | `boolean`                                          | `true`          | Whether to flip placement when close to viewport edges                                               |
| `offset`                | `number`                                           | `8`             | Distance from trigger element in pixels                                                              |
| `alignOffset`           | `number`                                           | `0`             | Offset along the alignment axis in pixels                                                            |
| `className`             | `string`                                           | -               | Classes for the content container. It carries `data-ready` (`false` while it is measured and placed) |
| `animation`             | `SelectContentPopoverAnimation`                    | -               | How the content enters and exits                                                                     |
| `forceMount`            | `boolean`                                          | -               | Whether to force mount the component in the DOM                                                      |
| `insets`                | `Insets`                                           | -               | Screen edge insets to respect when positioning                                                       |
| `render`                | `ReactElement \| ((props, state) => ReactElement)` | -               | Replaces the element this part renders; its children stay on the part                                |
| `...Animated.ViewProps` | `Animated.ViewProps`                               | -               | All Reanimated Animated.View props are supported                                                     |

#### SelectContentPopoverAnimation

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

### Select.Content (BottomSheet Presentation)

| prop                        | type                                 | default    | description                                                                                                 |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------- |
| `children`                  | `ReactNode`                          | -          | The bottom sheet content                                                                                    |
| `presentation`              | `'bottom-sheet'`                     | -          | Presentation mode - must be 'bottom-sheet' and match Select.Root presentation prop (required)               |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                        |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the content container                                                            |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`        |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                       |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name` and TrueSheet's own `presentation` |

The sheet is presented when the Select opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Select. Requires `@lodev09/react-native-true-sheet`.

### Select.Content (Dialog Presentation)

| prop           | type                                                     | default | description                                                           |
| -------------- | -------------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `children`     | `ReactNode`                                              | -       | The dialog content                                                    |
| `presentation` | `'dialog'`                                               | -       | Presentation mode for the select                                      |
| `className`    | `string`                                                 | -       | Additional CSS classes for the content, like `classNames.content`     |
| `classNames`   | `{ wrapper?: string; content?: string }`                 | -       | Additional CSS classes for wrapper and content                        |
| `styles`       | `Partial<Record<DialogContentFallbackSlots, ViewStyle>>` | -       | Styles for different parts of the dialog content                      |
| `animation`    | `SelectContentAnimation`                                 | -       | Animation configuration                                               |
| `isSwipeable`  | `boolean`                                                | `true`  | Whether the dialog content can be swiped to dismiss                   |
| `forceMount`   | `boolean`                                                | -       | Whether to force mount the component in the DOM                       |
| `render`       | `ReactElement \| ((props, state) => ReactElement)`       | -       | Replaces the element this part renders; its children stay on the part |
| `...ViewProps` | `ViewProps`                                              | -       | All standard React Native View props are supported                    |

#### `styles`

| prop      | type        | description                      |
| --------- | ----------- | -------------------------------- |
| `wrapper` | `ViewStyle` | Styles for the wrapper container |
| `content` | `ViewStyle` | Styles for the dialog content    |

#### SelectContentAnimation

The content grows from 0.96 and fades in as it mounts, and shrinks back and fades out as it unmounts. Swiping it down to dismiss follows the finger, then continues with the release speed.

- `undefined`: default motion
- `false`: the content appears and disappears at once, and can't be swiped
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both, plus the keys below

| property   | type                              | default                                                             | description                                                                          |
| ---------- | --------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | scale 0.96 → 1 and fade in, `{ duration: 200, easing: 'ease-out' }` | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | scale 1 → 0.96 and fade out, `{ duration: 150, easing: 'ease-in' }` | A timing for the default exit only, or your own preset (it keeps its own timing)     |

### Select.Close

Select.Close extends [CloseButton](../close-button/close-button.md) and automatically handles select dismissal when pressed.

### Select.ListLabel

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | The label text content                             |
| `className`    | `string`    | -       | Additional CSS classes for the list label          |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported |

### Select.Item

| prop                | type                                  | default          | description                                                                          |
| ------------------- | ------------------------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `children`          | `ReactNode`                           | -                | Custom item content. Defaults to the label and indicator                             |
| `value`             | `string`                              | -                | The value associated with this item (required)                                       |
| `label`             | `string`                              | -                | The label text for this item (required)                                              |
| `closeOnPress`      | `boolean`                             | Single mode only | Close the popup after pressing this item                                             |
| `disabled`          | `boolean`                             | `false`          | Whether this item is disabled. A disabled item is dimmed                             |
| `className`         | `string`                              | -                | Classes for the item. It carries `data-pressed`, `data-selected` and `data-disabled` |
| `style`             | `ViewStyle \| ((state) => ViewStyle)` | -                | Raw override: wins over className and the item's own motion                          |
| `animation`         | `SelectItemAnimation`                 | -                | How the item moves between states (200 ms by default; `false` for none)              |
| `...PressableProps` | `PressableProps`                      | -                | All standard React Native Pressable props are supported                              |

### Select.ItemLabel

| prop           | type        | default | description                                                                                           |
| -------------- | ----------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `className`    | `string`    | -       | Classes for the item label. It carries the item's `data-selected`, `data-pressed` and `data-disabled` |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported                                                    |

### Select.ItemDescription

| prop           | type        | default | description                                                                                                 |
| -------------- | ----------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode` | -       | The description text content                                                                                |
| `className`    | `string`    | -       | Classes for the item description. It carries the item's `data-selected`, `data-pressed` and `data-disabled` |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported                                                          |

### Select.ItemIndicator

The indicator mounts only while its item is selected. For an always-mounted custom indicator, render a child of `Select.Item` that reads `isSelected` from `useSelectItem()`.

| prop           | type                           | default | description                                                                                               |
| -------------- | ------------------------------ | ------- | --------------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode`                    | -       | Custom indicator content. Defaults to check icon                                                          |
| `className`    | `string`                       | -       | Classes for the item indicator. It carries the item's `data-selected`, `data-pressed` and `data-disabled` |
| `iconProps`    | `SelectItemIndicatorIconProps` | -       | Check icon configuration                                                                                  |
| `...ViewProps` | `ViewProps`                    | -       | All standard React Native View props are supported                                                        |

#### SelectItemIndicatorIconProps

| prop             | type     | default                           | description                                                                                                                                          |
| ---------------- | -------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`                              | Size of the icon                                                                                                                                     |
| `color`          | `string` | -                                 | Color of the icon; wins over `colorClassName`                                                                                                        |
| `colorClassName` | `string` | `'accent-accent-soft-foreground'` | Classes for the icon's color: an `accent-*` class becomes its color. The icon carries the item's `data-selected`, `data-pressed` and `data-disabled` |
| `className`      | `string` | -                                 | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                                                                        |

## Hooks

### useSelectSubscription

Use `useSelectSubscription` for analytics or other side effects. The listener receives the next and previous accepted selections without subscribing the calling component to renders. It does not fire on mount, on a repeated selection, or when a controlled parent rejects a request. A label change counts as a change even when the key stays the same.

```tsx
import { Select, useSelectSubscription, type SelectRef } from 'heroui-native';
import { useRef } from 'react';

function CityPicker() {
  const ref = useRef<SelectRef>(null);

  useSelectSubscription(ref, {
    callback(next, previous) {
      console.log('City changed', { next, previous });
    },
  });

  return (
    <Select ref={ref} defaultValue={{ value: 'kyiv', label: 'Kyiv' }}>
      <Select.Trigger>
        <Select.Value placeholder="Choose a city" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay />
        <Select.Content>
          <Select.Item value="kyiv" label="Kyiv" />
          <Select.Item value="lviv" label="Lviv" />
        </Select.Content>
      </Select.Portal>
    </Select>
  );
}
```

The root ref keeps its native view methods. Use `ref.current?.getValue()` to read the current selection or `ref.current?.subscribe({ callback, signal })` to register a listener imperatively. Call the returned function to unsubscribe. Both APIs accept an optional `AbortSignal`. The hook cleans up on unmount.

Single selection returns a `{ value, label }` option or `undefined`. Multiple selection returns an array, with `[]` for an empty selection. Use `defaultValue` to initialize uncontrolled selection once. Pass `value` and `onValueChange` for controlled selection. Removing a controlled value clears selection and returns control to the component.

Each item tracks its own string key. For large controlled lists, keep the JSX children stable so the parent does not recreate every row when the selection changes.

### useSelect

Hook to access the Select root context. Returns the select state and control functions.

```tsx
import { useSelect } from 'heroui-native';

const {
  isOpen,
  onOpenChange,
  isDefaultOpen,
  isDisabled,
  presentation,
  triggerPosition,
  setTriggerPosition,
  contentLayout,
  setContentLayout,
  nativeID,
  value,
  onValueChange,
} = useSelect();
```

#### Return Value

| property             | type                                               | description                                               |
| -------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| `isOpen`             | `boolean`                                          | Whether the select is currently open                      |
| `onOpenChange`       | `(open: boolean) => void`                          | Callback to change the open state                         |
| `isDefaultOpen`      | `boolean \| undefined`                             | Whether the select is open by default (uncontrolled mode) |
| `isDisabled`         | `boolean \| undefined`                             | Whether the select is disabled                            |
| `presentation`       | `'popover' \| 'bottom-sheet' \| 'dialog'`          | Presentation mode for the select content                  |
| `triggerPosition`    | `LayoutPosition \| null`                           | Position of the trigger element relative to viewport      |
| `setTriggerPosition` | `(position: LayoutPosition \| null) => void`       | Updates the trigger element's position                    |
| `contentLayout`      | `LayoutRectangle \| null`                          | Layout measurements of the select content                 |
| `setContentLayout`   | `(layout: LayoutRectangle \| null) => void`        | Updates the content layout measurements                   |
| `nativeID`           | `string`                                           | Unique identifier for the select instance                 |
| `value`              | `SelectOption \| SelectOption[]`                   | Currently selected option                                 |
| `onValueChange`      | `(option: SelectOption \| SelectOption[]) => void` | Callback fired when the selected value changes            |

**Note:** This hook must be used within a `Select` component. It will throw an error if called outside of the select context.

### useSelectAnimation

Hook to access the Select animation state values within custom components or compound components.

```tsx
import { useSelectAnimation } from 'heroui-native';

const { selectState, progress, isDragging, isGestureReleaseAnimationRunning } =
  useSelectAnimation();
```

#### Return Value

| property                           | type                   | description                                                |
| ---------------------------------- | ---------------------- | ---------------------------------------------------------- |
| `progress`                         | `SharedValue<number>`  | Progress value for animations (0=idle, 1=open, 2=close)    |
| `isDragging`                       | `SharedValue<boolean>` | Whether the select content is currently being dragged      |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether the gesture release animation is currently running |

**Note:** This hook must be used within a `Select` component. It will throw an error if called outside of the select animation context.

#### SelectOption

| property | type     | description                  |
| -------- | -------- | ---------------------------- |
| `value`  | `string` | The value of the option      |
| `label`  | `string` | The label text of the option |

### useSelectItem

Read the item's key, label and current state inside a child of `Select.Item`.

```tsx
import { useSelectItem } from 'heroui-native';

const { itemValue, label, isSelected, isDisabled, isPressed } = useSelectItem();
```

#### Return Value

| property     | type      | description                                      |
| ------------ | --------- | ------------------------------------------------ |
| `itemValue`  | `string`  | The value of the current item                    |
| `label`      | `string`  | The label text of the current item               |
| `isSelected` | `boolean` | Whether the current selection includes this item |
| `isDisabled` | `boolean` | Whether the item or root is disabled             |
| `isPressed`  | `boolean` | Whether the item is pressed                      |

## Special Notes

### Native Modal

Inside a screen presented as a native modal (`presentation: 'modal' | 'formSheet' | 'pageSheet'`) or a React Native `<Modal>`, wrap the screen's root with `PortalScope`. This is required on iOS and Android: without it the dropdown renders in the app root, behind the modal. Inside the scope it renders in the modal, in the modal's coordinate space, so it opens right below its trigger:

```tsx
import { PortalScope } from 'heroui-native';

export default function FormSheetScreen() {
  return (
    <PortalScope>
      <Select>{/* ... */}</Select>
    </PortalScope>
  );
}
```

`fullWindow` on `Select.Portal` (iOS) also renders above native modals, but positions the dropdown relative to the window while its trigger is measured relative to the modal, so it can open away from its trigger. Use `PortalScope` inside native modals.
