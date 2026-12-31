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
    <Select.Value placeholder="..." />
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

- **Select**: Main container that manages open/close state, value selection and provides context to child components. Sets the `presentation` (popover, bottom sheet or dialog) and whether the select can be dismissed.
- **Select.Trigger**: Pressable element that toggles the select visibility. Looks like a form field and is highlighted while the select is open. With `render` it has no look of its own: the element you render brings it.
- **Select.TriggerBackground**: Optional theme-aware background container rendered behind the trigger's form field surface. Mounted automatically when the active theme registers default background content (e.g. `glass`) and the trigger has no `render`. Replace or remove it via the `background` prop on `Select.Trigger`.
- **Select.Value**: Displays the selected value or placeholder text. Automatically updates when selection changes. Styling changes based on selection state.
- **Select.TriggerIndicator**: Optional visual indicator showing open/close state. Renders an animated chevron icon by default that rotates when the select opens/closes.
- **Select.Portal**: Renders select content in a portal layer above other content. Its layer closes the select on an outside press.
- **Select.Overlay**: Optional backdrop behind the content. Visual only: it is transparent until you give it a color, and presses go through it. The select closes on an outside press with or without it.
- **Select.Content**: Container for select content. It is shown in the presentation set on `Select`: popover (anchored to the trigger and kept on screen), bottom sheet modal, or dialog modal. It takes the popover's props directly, the dialog's in `dialogProps` and the sheet's in `bottomSheetProps`. In the popover presentation the items scroll inside it when there is not enough room.
- **Select.ContentBackground**: Optional theme-aware background container rendered behind the content (popover and dialog presentations). Mounted automatically; the active theme decides what it shows (e.g. a blur layer for `glass`). Replace or remove it via the `background` prop on `Select.Content`.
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
    <Select.Content>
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
    <Select.Content>
      <Select.Item value="apple" label="Apple" />
      <Select.Item value="orange" label="Orange" />
      <Select.Item value="banana" label="Banana" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Popover Presentation

Popover is the default presentation: the content is anchored to the trigger. `placement` is the preferred side. When there is no room there, the content flips to the other side, shifts along the edge and limits its height to the room on screen. The space above the keyboard counts as the room.

```tsx
<Select>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content placement="bottom" align="center">
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

`presentation` is set on `Select` only. `Select.Content` has one set of props: it takes the props of the popover presentation directly (`placement`, `align`, `width` and the others), the props of the dialog in `dialogProps` and the props of the bottom sheet in `bottomSheetProps`.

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
    <Select.Content width={280}>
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
    <Select.Content width="trigger">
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
    <Select.Content width="full">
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
    <Select.Content width="content-fit">
      <Select.Item value="1" label="Item 1" />
    </Select.Content>
  </Select.Portal>
</Select>;
```

### BottomSheet Presentation

Use bottom sheet for mobile-optimized selection experience. The sheet dims the screen natively, so `Select.Overlay` renders nothing in this presentation. The sheet's own props, like `detents`, go in `bottomSheetProps`.

```tsx
<Select presentation="bottom-sheet">
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Content bottomSheetProps={{ detents: [0.35] }}>
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

The sheet has its own look: only `children` and `bottomSheetProps` are used in this presentation. The content's `className`, `style`, `background` and `animation` do not reach the sheet.

### Dialog Presentation

Use dialog presentation for centered modal-style selection. The content can be swiped down to dismiss, and it moves up to stay clear of the keyboard. Give the overlay a color to dim the screen behind it. The placement props (`placement`, `align`, `width` and the others) are not used in this presentation.

```tsx
<Select presentation="dialog">
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay className="bg-black/40" />
    <Select.Content>
      <Select.Close />
      <Select.ListLabel>Choose an option</Select.ListLabel>
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

The props of the dialog alone go in `dialogProps`: `isSwipeable`, `avoidKeyboard`, and `classNames` and `styles`, which reach the wrapper that centers the content and the content itself. The content's own `className` and `style` style the dialog card too:

```tsx
<Select.Content
  className="rounded-2xl"
  dialogProps={{
    isSwipeable: false,
    classNames: { wrapper: 'justify-end' },
  }}
>
  ...
</Select.Content>
```

### Switching the Presentation

The presentation can come from a variable, for example one that follows the screen width. The same `Select.Content` carries the props of each presentation, and only those of the current one are used.

```tsx
const { width } = useWindowDimensions();
const presentation = width >= 768 ? 'popover' : 'bottom-sheet';

<Select presentation={presentation}>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content
      placement="bottom"
      width="trigger"
      bottomSheetProps={{ detents: ['auto'] }}
    >
      <Select.Item value="1" label="Item 1" />
      <Select.Item value="2" label="Item 2" />
    </Select.Content>
  </Select.Portal>
</Select>;
```

### Long Lists

In the popover presentation the content has a built-in scroll area: when the content is limited to the room on screen, the items scroll inside it, and the list opens with the selected item in view. Everything inside the content scrolls together, so you don't wrap the items in a `ScrollView`.

```tsx
<Select.Content width="trigger">
  {COUNTRIES.map((country) => (
    <Select.Item
      key={country.value}
      value={country.value}
      label={country.label}
    />
  ))}
</Select.Content>
```

When the content brings its own list (a `FlatList`, a scroll view with a ref of your own), set `isScrollable={false}`:

```tsx
<Select.Content width="trigger" className="h-64" isScrollable={false}>
  <FlatList
    data={COUNTRIES}
    keyExtractor={(country) => country.value}
    renderItem={({ item }) => (
      <Select.Item value={item.value} label={item.label} />
    )}
  />
</Select.Content>
```

In the dialog presentation the built-in scroll area is off by default, as a dialog often has a title, a close button or a search field above its list. Pass `isScrollable` on `Select.Content` to scroll everything inside the content when its height is limited. In the bottom-sheet presentation `isScrollable` is not used.

### Dismissal

The select closes on an outside press, the Android back button and the accessibility escape gesture, with or without `Select.Overlay`. In the dialog presentation a swipe down closes it too; `dialogProps={{ isSwipeable: false }}` on `Select.Content` turns off the swipe alone. `isDismissable={false}` on `Select` turns all of these off: the select then closes through an item, `Select.Close` or your own code. It does not apply to the bottom-sheet presentation, where the sheet is dismissed natively.

```tsx
<Select presentation="dialog" isDismissable={false}>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay className="bg-black/40" />
    <Select.Content>
      <Select.Close />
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
    <Select.Content>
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
    <Select.Content>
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
    <Select.Content>
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>

<Select.TriggerIndicator className="data-[open=true]:rotate-90" />
<Select.TriggerIndicator animation={{ duration: 300, easing: 'ease-out' }} />
```

### Open Trigger

While the select is open, the default trigger is highlighted: its border takes the focus color. It does not scale, as a form field stays in line with the fields around it. The trigger carries `data-open`, so the open look is a class, and `animation` times the change:

```tsx
<Select.Trigger className="data-[open=true]:border-accent">...</Select.Trigger>

<Select.Trigger animation={{ duration: 300, easing: 'ease-out' }}>
  ...
</Select.Trigger>

{/* The look changes at once */}
<Select.Trigger animation={false}>...</Select.Trigger>
```

With `render`, the rendered element receives the classes and the data attributes and animates itself, so `animation` is not used, and the trigger has no open look of its own.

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

The content carries `data-open`. It mounts with its hidden look (`data-open=false`) while it is measured and placed, then moves to its open look; closing moves it back. By default it is hidden at `opacity-0` and `scale-90` and grows from its trigger: the component sets the transform origin. The hidden look is a class:

```tsx
<Select.Content className="data-[open=false]:scale-50">...</Select.Content>
```

`animation` times the change. A timing at the top level applies to both directions, `opacity` and `transform` time one property, and `entering` / `exiting` take a timing for one direction:

```tsx
{
  /* A bouncier entrance and exit */
}
<Select.Content animation={{ duration: 300, bounce: 0.2 }}>...</Select.Content>;

{
  /* A spring in, a quick curve out */
}
<Select.Content
  animation={{
    entering: { duration: 300, bounce: 0.5 },
    exiting: { duration: 100, easing: 'ease-in' },
  }}
>
  ...
</Select.Content>;

{
  /* A slower fade, the default scale */
}
<Select.Content animation={{ opacity: { duration: 250, easing: 'ease-out' } }}>
  ...
</Select.Content>;

{
  /* No motion */
}
<Select.Content animation={false}>...</Select.Content>;
```

The dialog presentation works the same way, with the same `className` and `animation` props: its content is hidden at `opacity-0` and `scale-96`, and `animation` takes the same keys. The bottom sheet has its own motion, so these props are not used there.

```tsx
<Select presentation="dialog">
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay className="bg-black/40" />
    <Select.Content
      className="data-[open=false]:scale-90"
      animation={{
        entering: { duration: 250, easing: 'ease-out' },
        exiting: { duration: 200, easing: 'ease-in' },
      }}
    >
      ...
    </Select.Content>
  </Select.Portal>
</Select>
```

### Custom Trigger

Render the trigger as another component, a Button for example, with `render`. The element you render brings its own look, so the trigger drops the form field look.

```tsx
<Select>
  <Select.Trigger render={<Button variant="secondary" />}>
    <Select.Value placeholder="Select..." />
    <Select.TriggerIndicator />
  </Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content>
      <Select.Item value="1" label="Option 1" />
      <Select.Item value="2" label="Option 2" />
    </Select.Content>
  </Select.Portal>
</Select>
```

### Programmatic Control

The ref of `Select` is its view with four methods for its popup: `open()`, `close()`, `toggle()` and `isOpen()`. Use them to control the select from outside its tree without holding its open state. In controlled mode (`isOpen`) the methods ask through `onOpenChange`. The same ref reads and observes the value: `getValue()` and `subscribe()`, see [useSelectSubscription](#useselectsubscription).

```tsx
const selectRef = useRef<SelectRootRef>(null);

<Button onPress={() => selectRef.current?.open()}>Open</Button>

<Select ref={selectRef}>
  <Select.Trigger>...</Select.Trigger>
  <Select.Portal>
    <Select.Overlay />
    <Select.Content>
      ...
    </Select.Content>
  </Select.Portal>
</Select>;
```

Inside the select, [`useSelect`](#useselect) gives the same methods.

### Controlled Mode

Control the select state programmatically.

```tsx
const [value, setValue] = useState<SelectOption>();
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
    <Select.Content>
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
        <Select.Content width="trigger">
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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/select.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, so you style a state with a `data-[name=true]:` class. A state is always `"true"` or `"false"`; `data-side` and `data-align` hold a value. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

| Attribute          | `true` when                                                                              | Parts                                                        |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `data-open`        | The select is open                                                                       | `Select.Trigger`, `Select.TriggerIndicator`, default chevron |
| `data-pressed`     | The trigger is pressed (not with `render`)                                               | `Select.Trigger`                                             |
| `data-disabled`    | The trigger or the root is disabled                                                      | `Select.Trigger`                                             |
| `data-placeholder` | No value is selected                                                                     | `Select.Value`                                               |
| `data-open`        | The content is shown: `false` while it is measured and placed, and again while it closes | `Select.Content` (popover and dialog presentations)          |
| `data-nested-open` | A popup opened from the content is on top of it                                          | `Select.Content` (popover presentation)                      |
| `data-selected`    | The item is selected                                                                     | item parts                                                   |
| `data-pressed`     | The item is pressed                                                                      | item parts                                                   |
| `data-disabled`    | The item is disabled                                                                     | item parts                                                   |

| Attribute    | Value                                                                                       | Parts                                   |
| ------------ | ------------------------------------------------------------------------------------------- | --------------------------------------- |
| `data-side`  | The side of the trigger the content is on, after a flip: `top`, `bottom`, `left` or `right` | `Select.Content` (popover presentation) |
| `data-align` | The content's `align`: `start`, `center` or `end`                                           | `Select.Content` (popover presentation) |

The item parts are `Select.Item`, `Select.ItemLabel`, `Select.ItemDescription`, `Select.ItemIndicator` and its default check icon.

```tsx
<Select.Trigger className="data-[open=true]:border-accent">...</Select.Trigger>

<Select.Content
  className="data-[side=top]:rounded-b-xl data-[side=bottom]:rounded-t-xl"
>
  ...
</Select.Content>
```

The default looks behind these attributes:

- `Select.Trigger`: with its form field look, its border takes the focus color while open. With or without `render`, it is dimmed and takes no presses while disabled.
- `Select.TriggerIndicator`: turned over (`-rotate-180`) while open.
- `Select.Value`: `text-field-placeholder` while the placeholder shows, `text-foreground` otherwise.
- `Select.Content`: `opacity-0` and `scale-90` while `data-open` is `false` (`scale-96` in the dialog presentation).
- `Select.Item`: dimmed while disabled.

With `render`, the rendered element receives the trigger's attributes (`data-open` and `data-disabled`), and a render function gets them as state (`isOpen`, `isDisabled`).

## API Reference

### Select

| prop            | type                                               | default     | description                                                                                                                                                                                                                           |
| --------------- | -------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`      | `ReactNode`                                        | -           | The content of the select                                                                                                                                                                                                             |
| `selectionMode` | `'single' \| 'multiple'`                           | `'single'`  | Whether one option or several can be selected                                                                                                                                                                                         |
| `value`         | `SelectOption \| SelectOption[]`                   | -           | The selected option (an array in the multiple mode), when controlled                                                                                                                                                                  |
| `onValueChange` | `(value: SelectOption \| SelectOption[]) => void`  | -           | Callback when the selection changes                                                                                                                                                                                                   |
| `defaultValue`  | `SelectOption \| SelectOption[]`                   | -           | The option(s) selected at first, when uncontrolled                                                                                                                                                                                    |
| `isOpen`        | `boolean`                                          | -           | Whether the select is open (controlled mode)                                                                                                                                                                                          |
| `isDefaultOpen` | `boolean`                                          | -           | Whether the select is open when initially rendered (uncontrolled mode)                                                                                                                                                                |
| `onOpenChange`  | `(isOpen: boolean) => void`                        | -           | Callback when the select open state changes                                                                                                                                                                                           |
| `isDisabled`    | `boolean`                                          | `false`     | Whether the select is disabled                                                                                                                                                                                                        |
| `isDismissable` | `boolean`                                          | `true`      | Whether an outside press, the Android back button and the accessibility escape gesture close the select. In the dialog presentation it also decides whether the content can be swiped away. Not used in the bottom-sheet presentation |
| `presentation`  | `'popover' \| 'dialog' \| 'bottom-sheet'`          | `'popover'` | How the content is presented: a card anchored to the trigger, a card centered on the screen, or a native sheet                                                                                                                        |
| `animation`     | `MotionDisableAllAnimation`                        | -           | Animation configuration                                                                                                                                                                                                               |
| `className`     | `string`                                           | -           | Additional CSS classes for the root                                                                                                                                                                                                   |
| `render`        | `ReactElement \| ((props, state) => ReactElement)` | -           | Replaces the element this part renders; its children stay on the part                                                                                                                                                                 |
| `ref`           | `Ref<SelectRootRef>`                               | -           | The root's view, with `open()`, `close()`, `toggle()` and `isOpen()` to control the select from outside, and `getValue()` and `subscribe()` for its value                                                                             |
| `...ViewProps`  | `ViewProps`                                        | -           | All standard React Native View props are supported                                                                                                                                                                                    |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the select and every part inside it
- `undefined`: default motion

### Select.Trigger

| prop                | type                                               | default | description                                                                                                                                                                                    |
| ------------------- | -------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `ReactNode`                                        | -       | The trigger element content                                                                                                                                                                    |
| `className`         | `string`                                           | -       | Classes for the trigger. It carries `data-open`, `data-disabled` and `data-pressed`                                                                                                            |
| `style`             | `ViewStyle \| ((state) => ViewStyle)`              | -       | Raw override: wins over className and the trigger's own motion                                                                                                                                 |
| `animation`         | `SelectTriggerAnimation`                           | -       | How the trigger moves between states, see below. Not used with `render`: the rendered element animates itself                                                                                  |
| `background`        | `ReactNode`                                        | -       | Background layer behind the trigger surface. `undefined` renders the theme-aware default while the trigger has its form field look (no `render`); a custom node replaces it; `null` removes it |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part                                                                                                                          |
| `isDisabled`        | `boolean`                                          | -       | Whether the trigger is disabled. The root's `isDisabled` disables it too                                                                                                                       |
| `...PressableProps` | `PressableProps`                                   | -       | All standard React Native Pressable props are supported, except `disabled` (use `isDisabled`)                                                                                                  |

While the select is open, the form field's border takes the focus color (`data-[open=true]:` classes change the look). With `render` the rendered element has its own look and no field styles. The trigger does not scale. It reports `aria-expanded`. Its ref still has `open()` and `close()`; they are deprecated in favor of the root's ref.

#### SelectTriggerAnimation

- `undefined`: default motion
- `false`: the look changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property    | animates                                   | default                          |
| ----------- | ------------------------------------------ | -------------------------------- |
| `transform` | A transform you style on one of its states | `{ duration: 300, bounce: 0.1 }` |

Every other property, like the border color of the open look, changes over 200 ms (`ease-out`).

### Select.TriggerBackground

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | Custom content inside the background container     |
| `className`    | `string`    | -       | Additional CSS classes                             |
| `...ViewProps` | `ViewProps` | -       | All standard React Native View props are supported |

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

| prop           | type                           | default     | description                                                                                                                                                                                                         |
| -------------- | ------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode`                    | -           | The portal content (required)                                                                                                                                                                                       |
| `className`    | `string`                       | -           | Additional CSS classes for the portal's layer                                                                                                                                                                       |
| `style`        | `StyleProp<ViewStyle>`         | -           | Styles for the portal's layer                                                                                                                                                                                       |
| `hostName`     | `string`                       | -           | Optional name of the host element for the portal                                                                                                                                                                    |
| `fullWindow`   | `boolean \| FullWindowOptions` | `false`     | iOS: render in the full-window overlay, above native modals and their headers. Inside native modals prefer `PortalScope`: with `fullWindow` the dropdown is positioned relative to the window. No effect on Android |
| `forceMount`   | `true`                         | -           | Keeps the content mounted while the select is closed                                                                                                                                                                |
| `dismissLabel` | `string`                       | `'Dismiss'` | What screen readers call the area around the content that closes the select                                                                                                                                         |

The portal's layer fills its host and closes the select when it is pressed outside the content. No `Select.Overlay` is needed for that. In the bottom-sheet presentation the sheet presents natively: the portal renders its children in place, and `className`, `style` and `dismissLabel` are not used.

### Select.Overlay

| prop           | type                     | default | description                                        |
| -------------- | ------------------------ | ------- | -------------------------------------------------- |
| `className`    | `string`                 | -       | Additional CSS classes for the overlay             |
| `style`        | `StyleProp<ViewStyle>`   | -       | Styles for the overlay                             |
| `animation`    | `SelectOverlayAnimation` | -       | Motion of the overlay's fade                       |
| `...ViewProps` | `ViewProps`              | -       | All standard React Native View props are supported |

The overlay is visual only: a view that presses go through. The select closes on an outside press with or without it.

#### SelectOverlayAnimation

- `undefined`: default motion
- `false`: the overlay appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for both fades, plus the keys below

| property   | animates                       | default                                                                                       |
| ---------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| `opacity`  | The fade                       | `{ duration: 200, easing: 'ease-in-out' }` in, `{ duration: 150, easing: 'ease-in-out' }` out |
| `entering` | A timing for the fade-in only  | -                                                                                             |
| `exiting`  | A timing for the fade-out only | -                                                                                             |

The overlay is transparent by default. Its strength is its color: `className="bg-black/40"`. The fade runs on a view around the overlay, so `opacity-*` classes and `style` on the overlay still apply. In the dialog presentation the overlay also fades as the content is swiped away. In the bottom-sheet presentation it renders nothing: the sheet dims the screen natively.

### Select.Content

The content is shown in the presentation set on `Select`. The props below are set directly on `Select.Content`. The props of the dialog alone go in [`dialogProps`](#dialogprops), and the props of the bottom sheet in [`bottomSheetProps`](#bottomsheetprops).

| prop                      | type                                               | default                                                       | description                                                                                                                                                                                                                                    |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`                | `ReactNode`                                        | -                                                             | The select content                                                                                                                                                                                                                             |
| `width`                   | `number \| 'trigger' \| 'content-fit' \| 'full'`   | `'content-fit'`                                               | Width sizing strategy for the content. Popover presentation only                                                                                                                                                                               |
| `placement`               | `'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`                                                    | The preferred side of the trigger. Popover presentation only                                                                                                                                                                                   |
| `align`                   | `'start' \| 'center' \| 'end'`                     | `'center'`                                                    | Alignment along the trigger's edge. Popover presentation only                                                                                                                                                                                  |
| `avoidCollisions`         | `boolean`                                          | `true`                                                        | Whether the content flips to the other side when there is no room, shifts along the edge and limits its height to the room on screen. With too little room on both sides it covers its trigger. Popover presentation only                      |
| `offset`                  | `number`                                           | `8`                                                           | Distance from trigger element in pixels. Popover presentation only                                                                                                                                                                             |
| `alignOffset`             | `number`                                           | `0`                                                           | Offset along the alignment axis in pixels. Popover presentation only                                                                                                                                                                           |
| `insets`                  | `Insets`                                           | `12` on each side, plus the safe area                         | Screen edge insets to respect when positioning. A side you leave out keeps its default. Popover presentation only                                                                                                                              |
| `disablePositioningStyle` | `boolean`                                          | `false`                                                       | Leaves the placement to your own `style`. Popover presentation only                                                                                                                                                                            |
| `minMainSize`             | `number`                                           | `132`                                                         | The least room worth shrinking into. With less on both sides, the content covers its trigger. Popover presentation only                                                                                                                        |
| `isScrollable`            | `boolean`                                          | `true` in the popover presentation, `false` in the dialog one | Whether the items scroll inside the content when its height is limited, opening with the selected item in view. Set `false` when the content brings its own list. Popover and dialog presentations                                             |
| `background`              | `ReactNode`                                        | -                                                             | Background layer behind the content. `undefined` renders `<Select.ContentBackground />`, which follows the library theme; a custom node replaces it; `null` removes it. Popover and dialog presentations                                       |
| `className`               | `string`                                           | -                                                             | Classes for the content card. It carries `data-open` (`false` while it is measured and placed, and again while it closes) and, in the popover presentation, `data-side`, `data-align` and `data-nested-open`. Popover and dialog presentations |
| `style`                   | `ViewStyle`                                        | -                                                             | Raw override for the content card: wins over className and the content's own motion. Popover and dialog presentations                                                                                                                          |
| `animation`               | `SelectContentAnimation`                           | -                                                             | How the content enters and exits. Popover and dialog presentations                                                                                                                                                                             |
| `dialogProps`             | `SelectContentDialogProps`                         | -                                                             | Props that apply only in the dialog presentation, see [`dialogProps`](#dialogprops)                                                                                                                                                            |
| `bottomSheetProps`        | `SelectContentBottomSheetProps`                    | -                                                             | Props that apply only in the bottom-sheet presentation, see [`bottomSheetProps`](#bottomsheetprops)                                                                                                                                            |
| `render`                  | `ReactElement \| ((props, state) => ReactElement)` | -                                                             | Replaces the element this part renders; its children stay on the part. Popover and dialog presentations                                                                                                                                        |
| `...ViewProps`            | `ViewProps`                                        | -                                                             | All standard React Native View props are supported. Popover and dialog presentations                                                                                                                                                           |

In the popover presentation the room on screen is the portal's layer minus `insets` and the part the keyboard covers.

In the dialog presentation the props marked as popover only are ignored. In the bottom-sheet presentation only `children` and `bottomSheetProps` are used: the sheet has its own look.

Each group takes only its own props: a dialog or sheet prop set directly on `Select.Content`, or a sheet prop inside `dialogProps`, is a type error.

#### `dialogProps`

Props of the dialog presentation (`SelectContentDialogProps`). They are used when `Select` has `presentation="dialog"`.

| prop            | type                                           | default | description                                                                                                                                                              |
| --------------- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `isSwipeable`   | `boolean`                                      | `true`  | Whether the content can be swiped away. A select that is not dismissable (`isDismissable={false}` on `Select`) cannot be swiped, and neither can one whose motion is off |
| `avoidKeyboard` | `boolean`                                      | `true`  | Whether the content moves up to stay clear of the keyboard, and limits its height to the space above it                                                                  |
| `classNames`    | `{ wrapper?: string; content?: string }`       | -       | Additional CSS classes for the wrapper around the content and for the content                                                                                            |
| `styles`        | `{ wrapper?: ViewStyle; content?: ViewStyle }` | -       | Styles for the wrapper around the content and for the content                                                                                                            |

The `wrapper` slot is the view that fills the screen and centers the content. The `content` slot is the dialog card, the same view that `className` and `style` on `Select.Content` reach: `className` is merged with `classNames.content`, and `style` is applied after `styles.content`.

```tsx
<Select.Content
  className="gap-2"
  dialogProps={{
    isSwipeable: false,
    classNames: { wrapper: 'justify-start' },
    styles: { wrapper: { paddingTop: 80 } },
  }}
>
  ...
</Select.Content>
```

#### `bottomSheetProps`

Props of the bottom-sheet presentation (`SelectContentBottomSheetProps`): the sheet's own props. They are used when `Select` has `presentation="bottom-sheet"`.

| prop                        | type                                 | default    | description                                                                                                             |
| --------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `detents`                   | `('auto' \| 'peek' \| number)[]`     | `['auto']` | Sizes the sheet can rest at, smallest first, up to 3                                                                    |
| `contentContainerClassName` | `string`                             | -          | Additional CSS classes for the content container                                                                        |
| `className`                 | `string`                             | -          | Classes for the sheet's content view (see `BottomSheet`); the sheet's color is `backgroundClassName`                    |
| `scrollableRef`             | `RefObject<ScrollViewInstance \| …>` | -          | Ref of a scroll view inside the sheet                                                                                   |
| `ref`                       | `Ref<BottomSheetRef>`                | -          | Ref to the sheet                                                                                                        |
| `...BottomSheetProps`       | `BottomSheetProps`                   | -          | All [`BottomSheet`](../bottom-sheet/bottom-sheet.md) props except `name`, TrueSheet's own `presentation` and `children` |

The sheet is presented when the Select opens and dismissed when it closes. Dismissing the sheet natively (dragging it down, tapping the dimmed area, Android back) closes the Select. Requires `@lodev09/react-native-true-sheet`.

#### SelectContentAnimation

How the content enters and exits, in the popover and dialog presentations. The content moves between its hidden look (`data-[open=false]:` classes) and its open look. The default hidden look is `opacity-0` and `scale-90` in the popover presentation, where the content grows from its trigger, and `opacity-0` and `scale-96` in the dialog one. In the dialog presentation, swiping the content down to dismiss follows the finger, then continues with the release speed.

- `undefined`: default motion
- `false`: the content appears and disappears at once, and in the dialog presentation it can't be swiped
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the entrance and the exit, plus the keys below

| property    | animates                       | default (popover presentation)                                                   | default (dialog presentation)                                                          |
| ----------- | ------------------------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `opacity`   | The fade                       | `{ duration: 150, easing: 'ease-out' }` in and out                               | `{ duration: 200, easing: 'ease-out' }` in, `{ duration: 150, easing: 'ease-in' }` out |
| `transform` | The scale                      | `{ duration: 300, bounce: 0.1 }` in, `{ duration: 150, easing: 'ease-out' }` out | `{ duration: 200, easing: 'ease-out' }` in, `{ duration: 150, easing: 'ease-in' }` out |
| `entering`  | A timing for the entrance only | -                                                                                | -                                                                                      |
| `exiting`   | A timing for the exit only     | -                                                                                | -                                                                                      |

### Select.ContentBackground

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | Custom content inside the background container     |
| `className`    | `string`    | -       | Additional CSS classes                             |
| `...ViewProps` | `ViewProps` | -       | All standard React Native View props are supported |

### Select.Close

Select.Close extends [CloseButton](../close-button/close-button.md) and automatically handles select dismissal when pressed.

### Select.ListLabel

| prop           | type        | default | description                                        |
| -------------- | ----------- | ------- | -------------------------------------------------- |
| `children`     | `ReactNode` | -       | The label text content                             |
| `className`    | `string`    | -       | Additional CSS classes for the list label          |
| `...TextProps` | `TextProps` | -       | All standard React Native Text props are supported |

### Select.Item

| prop                | type                                  | default                                                 | description                                                                          |
| ------------------- | ------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `children`          | `ReactNode`                           | -                                                       | Custom item content. Defaults to the label and indicator                             |
| `value`             | `string`                              | -                                                       | The value associated with this item (required)                                       |
| `label`             | `string`                              | -                                                       | The label text for this item (required)                                              |
| `closeOnPress`      | `boolean`                             | `true` in the single mode, `false` in the multiple mode | Whether the select closes when this item is pressed                                  |
| `disabled`          | `boolean`                             | `false`                                                 | Whether this item is disabled. A disabled item is dimmed                             |
| `className`         | `string`                              | -                                                       | Classes for the item. It carries `data-pressed`, `data-selected` and `data-disabled` |
| `style`             | `ViewStyle \| ((state) => ViewStyle)` | -                                                       | Raw override: wins over className and the item's own motion                          |
| `animation`         | `SelectItemAnimation`                 | -                                                       | How the item moves between states (200 ms by default; `false` for none)              |
| `...PressableProps` | `PressableProps`                      | -                                                       | All standard React Native Pressable props are supported                              |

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

The root ref keeps its native view methods and its popup methods (`open()`, `close()`, `toggle()`, `isOpen()`). Use `ref.current?.getValue()` to read the current selection or `ref.current?.subscribe({ callback, signal })` to register a listener imperatively. Call the returned function to unsubscribe. Both APIs accept an optional `AbortSignal`. The hook cleans up on unmount.

Single selection returns a `{ value, label }` option or `undefined`. Multiple selection returns an array, with `[]` for an empty selection. Use `defaultValue` to initialize uncontrolled selection once. Pass `value` and `onValueChange` for controlled selection. Removing a controlled value clears selection and returns control to the component.

Each item tracks its own string key. For large controlled lists, keep the JSX children stable so the parent does not recreate every row when the selection changes.

### useSelect

Hook to access the state of the select it is used in: its value and its open state. The component re-renders when the select opens, closes, changes side or changes value.

```tsx
import { useSelect } from 'heroui-native';

const {
  isOpen,
  onOpenChange,
  open,
  close,
  toggle,
  presentation,
  isDisabled,
  side,
  align,
  value,
  onValueChange,
  selectionMode,
} = useSelect();
```

#### Return Value

| property        | type                                                  | description                                                                                                                            |
| --------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`        | `boolean`                                             | Whether the select is open                                                                                                             |
| `onOpenChange`  | `(isOpen: boolean) => void`                           | Opens or closes the select; in controlled mode it asks the parent                                                                      |
| `open`          | `() => void`                                          | Opens the select                                                                                                                       |
| `close`         | `() => void`                                          | Closes the select                                                                                                                      |
| `toggle`        | `() => void`                                          | Opens the select when it is closed, closes it when it is open                                                                          |
| `presentation`  | `'popover' \| 'dialog' \| 'bottom-sheet'`             | How the content is presented, from `Select`                                                                                            |
| `isDisabled`    | `boolean`                                             | Whether `Select` disables its trigger                                                                                                  |
| `side`          | `'top' \| 'bottom' \| 'left' \| 'right' \| undefined` | The side of the trigger the content is on, after a flip. `undefined` until the content is placed, and outside the popover presentation |
| `align`         | `'start' \| 'center' \| 'end' \| undefined`           | The content's alignment. `undefined` until the content is placed, and outside the popover presentation                                 |
| `value`         | `SelectOption \| SelectOption[]`                      | The selected option; an array in the multiple mode                                                                                     |
| `onValueChange` | `(value: SelectOption \| SelectOption[]) => void`     | Changes the selection                                                                                                                  |
| `selectionMode` | `'single' \| 'multiple'`                              | Whether one option or several can be selected                                                                                          |

`value` covers both selection modes, so narrow it before you read an option:

```tsx
const { value } = useSelect();

const selected = Array.isArray(value) ? value[0] : value;
const selectedValue = selected?.value;
```

**Note:** This hook must be used within a `Select` component. It will throw an error if called outside of the select context.

#### SelectOption

| property | type     | description                  |
| -------- | -------- | ---------------------------- |
| `value`  | `string` | The value of the option      |
| `label`  | `string` | The label text of the option |

A `SelectOption` is `undefined` while nothing is selected.

### useSelectAnimation

Hook to access the swipe of the select's content in the dialog presentation, as shared values. A custom backdrop can follow them. In the other presentations the values stay at rest.

```tsx
import { useSelectAnimation } from 'heroui-native';

const { progress, isDragging, isGestureReleaseAnimationRunning } =
  useSelectAnimation();
```

#### Return Value

| property                           | type                   | description                                                                                                  |
| ---------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `progress`                         | `SharedValue<number>`  | `1` while the content rests. A swipe down moves it toward `2` (off screen, dismissed); a swipe up toward `0` |
| `isDragging`                       | `SharedValue<boolean>` | Whether the content is being dragged                                                                         |
| `isGestureReleaseAnimationRunning` | `SharedValue<boolean>` | Whether the content is moving after the finger left it                                                       |

`progress` is the swipe only: it does not follow the entrance and the exit, and it is `1` while the select is closed too. For the open state use `isOpen` from `useSelect`, or `data-open` on the content.

```tsx
const { progress } = useSelectAnimation();

// Fades out as the content is swiped away
const rBackdropStyle = useAnimatedStyle(() => ({
  opacity: interpolate(progress.get(), [1, 2], [1, 0], Extrapolation.CLAMP),
}));
```

**Note:** This hook must be used within a `Select` component. It will throw an error if called outside of the select animation context.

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

### Inputs Inside a Select Opened From a Scroll View

The select's content stays a React child of the screen it is written in. If that screen is a `ScrollView` or a list, React Native's rule for scroll views applies inside the select too: while the keyboard is up, the first press on anything that is not a text input only dismisses the keyboard. A press on the close button or on an item then needs a second press.

Set `keyboardShouldPersistTaps="handled"` on that scroll view:

```tsx
<ScrollView keyboardShouldPersistTaps="handled">
  {/* the screen, with the Select somewhere inside */}
</ScrollView>
```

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
