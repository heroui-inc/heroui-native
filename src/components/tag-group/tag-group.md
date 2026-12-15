# TagGroup

A compound component for displaying and managing selectable tags with optional removal.

## Import

```tsx
import { TagGroup } from 'heroui-native';
```

## Anatomy

```tsx
<TagGroup>
  <TagGroup.List>
    <TagGroup.Item value="tag-1">
      <TagGroup.ItemLabel>...</TagGroup.ItemLabel>
      <TagGroup.ItemRemoveButton />
    </TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

- **TagGroup**: Main container that manages tag selection state, disabled tags, and remove functionality. Provides size and variant context to all child components.
- **TagGroup.List**: Container for rendering the list of tags with optional empty state rendering.
- **TagGroup.Item**: Individual tag within the group. Supports string children (auto-wrapped in TagGroup.ItemLabel), render function children, or custom layouts.
- **TagGroup.ItemBackground**: Optional theme-aware background container rendered behind the tag surface. Mounted automatically for unselected items when the active theme registers default background content (e.g. `glass`); the fallback color follows the variant (`surface` or `default`). Replace or remove it via the `background` prop on `TagGroup.Item`.
- **TagGroup.ItemLabel**: Text label for the tag. Automatically rendered when string children are provided, or can be used explicitly.
- **TagGroup.ItemRemoveButton**: Remove button for the tag. Must be placed explicitly when removal is needed. Only functional when `onRemove` is provided to TagGroup.

## Usage

### Basic Usage

Display a simple tag group with selectable items.

```tsx
<TagGroup selectionMode="single">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
    <TagGroup.Item value="gaming">Gaming</TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### Single Selection Mode

Allow only one tag to be selected at a time.

```tsx
<TagGroup selectionMode="single" defaultValue="news">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
    <TagGroup.Item value="gaming">Gaming</TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### Multiple Selection Mode

Allow multiple tags to be selected simultaneously.

```tsx
<TagGroup selectionMode="multiple" defaultValue={['news', 'travel']}>
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
    <TagGroup.Item value="gaming">Gaming</TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### Controlled Selection

The group reads `defaultValue` once. Passing a defined `value` puts the parent in control. When the parent removes `value`, the group clears the selection and returns to uncontrolled mode. Pressing a selected tag again clears it in single mode.

The root, `TagGroup.Item` and `TagGroup.ItemRemoveButton` support [render composition](../../../docs/v2/render-prop.md).

Use a string for single selection and a string array for multiple selection.

```tsx
const [selected, setSelected] = useState<string | undefined>('news');

<TagGroup selectionMode="single" value={selected} onValueChange={setSelected}>
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
    <TagGroup.Item value="gaming">Gaming</TagGroup.Item>
  </TagGroup.List>
</TagGroup>;
```

### Variants

Apply different visual variants to the tags.

```tsx
<TagGroup selectionMode="single" variant="default">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
  </TagGroup.List>
</TagGroup>

<TagGroup selectionMode="single" variant="surface">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### Sizes

Control the size of all tags in the group.

```tsx
<TagGroup selectionMode="single" size="sm">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
  </TagGroup.List>
</TagGroup>

<TagGroup selectionMode="single" size="md">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
  </TagGroup.List>
</TagGroup>

<TagGroup selectionMode="single" size="lg">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### With Remove Button

Add remove buttons to tags by providing `onRemove` and placing `TagGroup.ItemRemoveButton` in each item. With `onRemove`, each tag also offers a "Remove" accessibility action, so screen reader users can remove it. VoiceOver merges a tag's content into one element, so the button inside it cannot be focused on its own.

```tsx
const [tags, setTags] = useState([
  { id: 'news', name: 'News' },
  { id: 'travel', name: 'Travel' },
]);

const onRemove = (value: string) => {
  setTags((prev) => prev.filter((tag) => tag.id !== value));
};

<TagGroup selectionMode="single" onRemove={onRemove}>
  <TagGroup.List>
    {tags.map((tag) => (
      <TagGroup.Item key={tag.id} value={tag.id}>
        <TagGroup.ItemLabel>{tag.name}</TagGroup.ItemLabel>
        <TagGroup.ItemRemoveButton />
      </TagGroup.Item>
    ))}
  </TagGroup.List>
</TagGroup>;
```

### Render Function Children

Use a render function to access `isSelected` and `isDisabled` for custom layouts.

```tsx
<TagGroup selectionMode="single">
  <TagGroup.List>
    <TagGroup.Item value="news">
      {({ isSelected }) => (
        <>
          <SquareArticleIcon
            size={16}
            colorClassName={
              isSelected
                ? 'accent-accent-soft-foreground'
                : 'accent-field-foreground'
            }
          />
          <TagGroup.ItemLabel>News</TagGroup.ItemLabel>
        </>
      )}
    </TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

### Rendering Tags From Data

Pass `items` and `renderItem` to `TagGroup.List` instead of children. Memoized rows skip updates when the item, index and `extraData` stay the same. If `renderItem` reads external state, pass that state as `extraData`. Keys come from `keyExtractor`, or `item.key`, `item.id`, then the index.

```tsx
<TagGroup selectionMode="multiple" value={selected} onValueChange={setSelected}>
  <TagGroup.List
    items={users}
    keyExtractor={(user) => user.id}
    renderItem={({ item }) => (
      <TagGroup.Item value={item.id}>{item.name}</TagGroup.Item>
    )}
  />
</TagGroup>
```

### Empty State

Render custom content when the list has no tags (no children, or an empty `items`).

```tsx
<TagGroup onRemove={onRemove}>
  <TagGroup.List
    renderEmptyState={() => (
      <Text className="text-sm text-muted">No categories found</Text>
    )}
  >
    {tags.map((tag) => (
      <TagGroup.Item key={tag.id} value={tag.id}>
        <TagGroup.ItemLabel>{tag.name}</TagGroup.ItemLabel>
        <TagGroup.ItemRemoveButton />
      </TagGroup.Item>
    ))}
  </TagGroup.List>
</TagGroup>
```

### Disabled Tags

Disable individual tags or the entire group.

```tsx
<TagGroup selectionMode="single" disabledValues={['travel']}>
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
    <TagGroup.Item value="gaming" isDisabled>
      Gaming
    </TagGroup.Item>
  </TagGroup.List>
</TagGroup>
```

## Example

```tsx
import { TagGroup, Label, Description, FieldError } from 'heroui-native';
import { useState, useMemo } from 'react';
import { View } from 'react-native';

export default function TagGroupExample() {
  const [selected, setSelected] = useState<string[]>([]);
  const isInvalid = useMemo(() => selected.length === 0, [selected]);

  return (
    <View className="gap-4">
      <TagGroup
        selectionMode="multiple"
        value={selected}
        onValueChange={setSelected}
        isInvalid={isInvalid}
      >
        <Label isInvalid={false}>Amenities</Label>
        <TagGroup.List>
          <TagGroup.Item value="laundry">Laundry</TagGroup.Item>
          <TagGroup.Item value="fitness">Fitness center</TagGroup.Item>
          <TagGroup.Item value="parking">Parking</TagGroup.Item>
          <TagGroup.Item value="pool">Swimming pool</TagGroup.Item>
          <TagGroup.Item value="breakfast">Breakfast</TagGroup.Item>
        </TagGroup.List>
        <Description hideOnInvalid>
          {`Selected: ${selected.join(', ')}`}
        </Description>
        <FieldError>Please select at least one category</FieldError>
      </TagGroup>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/tag-group.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

On `TagGroup.Item`, `TagGroup.ItemLabel`, `TagGroup.ItemRemoveButton` and its default remove icon:

| Attribute       | `true` when                                                                           |
| --------------- | ------------------------------------------------------------------------------------- |
| `data-selected` | The tag is selected                                                                   |
| `data-pressed`  | The tag is pressed                                                                    |
| `data-disabled` | The tag is disabled: the root's `isDisabled`, `disabledValues` or the item's own prop |

```tsx
<TagGroup.Item value="tag-1" className="data-[selected=true]:bg-accent-soft">
  <TagGroup.ItemLabel>Design</TagGroup.ItemLabel>
</TagGroup.Item>
```

The `animation` prop controls how the tag and label transition between state colors.

## API Reference

### TagGroup

| prop             | type                                                                 | default     | description                                                                     |
| ---------------- | -------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------- |
| `children`       | `React.ReactNode`                                                    | -           | Child elements to render inside the tag group                                   |
| `size`           | `'sm' \| 'md' \| 'lg'`                                               | `'md'`      | Size of all tags in the group                                                   |
| `variant`        | `'default' \| 'surface'`                                             | `'default'` | Visual variant of all tags in the group                                         |
| `selectionMode`  | `'none' \| 'single' \| 'multiple'`                                   | `'none'`    | The type of selection allowed in the tag group                                  |
| `value`          | `string \| undefined` (single), `string[]` (multiple)                | -           | The selected tag(s) (controlled)                                                |
| `defaultValue`   | `string \| undefined` (single), `string[]` (multiple)                | -           | The selected tag(s) in uncontrolled mode                                        |
| `onValueChange`  | `(value: string \| undefined) => void` / `(value: string[]) => void` | -           | Called when a tag requests a selection change                                   |
| `disabledValues` | `readonly string[]`                                                  | -           | Values of the tags that are disabled                                            |
| `isDisabled`     | `boolean`                                                            | `false`     | Whether the entire tag group is disabled                                        |
| `isInvalid`      | `boolean`                                                            | `false`     | Whether the tag group is in an invalid state                                    |
| `isRequired`     | `boolean`                                                            | `false`     | Whether the tag group is required                                               |
| `onRemove`       | `(value: string) => void`                                            | -           | Called with a tag's value when its remove button is pressed                     |
| `className`      | `string`                                                             | -           | Additional CSS classes for the tag group container                              |
| `style`          | `StyleProp<ViewStyle>`                                               | -           | Additional styles for the tag group container                                   |
| `animation`      | `"disable-all" \| undefined`                                         | -           | Use `"disable-all"` to disable all animations including children                |
| `ref`            | `Ref<TagGroupRootRef>`                                               | -           | The native view, plus `getValue()` and `subscribe()` (see Listening to changes) |
| `...ViewProps`   | `ViewProps`                                                          | -           | All standard React Native View props are supported                              |

#### Animation

Use `animation="disable-all"` to disable all animations including children. Omit or use `undefined` for default animations.

### TagGroup.List

| prop               | type                                        | default                               | description                                           |
| ------------------ | ------------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| `children`         | `React.ReactNode`                           | -                                     | Child elements to render inside the list              |
| `className`        | `string`                                    | -                                     | Additional CSS classes for the list container         |
| `style`            | `StyleProp<ViewStyle>`                      | -                                     | Additional styles for the list container              |
| `renderEmptyState` | `() => React.ReactNode`                     | -                                     | Function to render when the list has no tags          |
| `items`            | `readonly T[]`                              | -                                     | Data to render as tags, instead of `children`         |
| `renderItem`       | `({ item, index }) => ReactElement \| null` | -                                     | Renders one item of `items`; return a `TagGroup.Item` |
| `keyExtractor`     | `(item: T, index: number) => string`        | `item.key`, `item.id`, then the index | Key of an item in `items`                             |
| `extraData`        | `unknown`                                   | -                                     | Re-renders every row when it changes                  |
| `...ViewProps`     | `ViewProps`                                 | -                                     | All standard React Native View props are supported    |

### TagGroup.Item

| prop                | type                                                                    | default | description                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode \| ((renderProps: TagRenderProps) => React.ReactNode)` | -       | Tag content: string, elements, or a render function receiving TagRenderProps                                                                                                           |
| `value`             | `string`                                                                | -       | Unique identifier for this tag                                                                                                                                                         |
| `isDisabled`        | `boolean`                                                               | -       | Whether this specific tag is disabled                                                                                                                                                  |
| `className`         | `string`                                                                | -       | Classes for the tag; states are data attributes (`data-selected`, `data-pressed`, `data-disabled`)                                                                                     |
| `style`             | `MotionPressableStyle`                                                  | -       | Raw override; accepts a function of the pressed state                                                                                                                                  |
| `animation`         | `TagGroupItemAnimation`                                                 | -       | How the tag moves between states                                                                                                                                                       |
| `background`        | `React.ReactNode`                                                       | -       | Background layer behind the tag surface. `undefined` renders the theme-aware default while unselected (fallback color follows the variant); custom node replaces it; `null` removes it |
| `...PressableProps` | `PressableProps`                                                        | -       | All standard React Native Pressable props are supported                                                                                                                                |

#### TagRenderProps

| prop         | type      | description                                                                   |
| ------------ | --------- | ----------------------------------------------------------------------------- |
| `isSelected` | `boolean` | Whether the tag is currently selected                                         |
| `isDisabled` | `boolean` | Whether the tag is disabled (merged from root, disabledValues, and item prop) |
| `isPressed`  | `boolean` | Whether the tag is pressed                                                    |

### TagGroup.ItemBackground

Absolute-fill container rendered behind the tag surface. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping. The fallback color follows the active variant (`surface` → surface token, `default` → default token).

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### TagGroup.ItemLabel

| prop           | type                    | default | description                                              |
| -------------- | ----------------------- | ------- | -------------------------------------------------------- |
| `children`     | `React.ReactNode`       | -       | Text content to render                                   |
| `className`    | `string`                | -       | Classes for the label; carries the tag's data attributes |
| `animation`    | `TagGroupItemAnimation` | -       | How the label moves between states                       |
| `...TextProps` | `TextProps`             | -       | All standard React Native Text props are supported       |

### TagGroup.ItemRemoveButton

| prop                | type                       | default | description                                                                              |
| ------------------- | -------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode`          | -       | Custom icon or content for the remove button. Defaults to close icon when omitted        |
| `className`         | `string`                   | -       | Additional CSS classes for the remove button                                             |
| `iconProps`         | `TagRemoveButtonIconProps` | -       | Props for customizing the default close icon. Only applies when no children are provided |
| `hitSlop`           | `number`                   | `8`     | Extends the touchable area                                                               |
| `...PressableProps` | `PressableProps`           | -       | All standard React Native Pressable props are supported                                  |

#### TagRemoveButtonIconProps

| prop             | type     | default                                                                        | description                                                                                                     |
| ---------------- | -------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `12`                                                                           | Size of the icon                                                                                                |
| `color`          | `string` | -                                                                              | Color of the icon; wins over `colorClassName`                                                                   |
| `colorClassName` | `string` | `'accent-field-foreground data-[selected=true]:accent-accent-soft-foreground'` | Classes for the icon's color: an `accent-*` class becomes its color. The icon carries the tag's `data-selected` |
| `className`      | `string` | -                                                                              | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                                   |

## Hooks

### useTagGroup

The root state of the enclosing `TagGroup`. It re-renders on every selection change, so call it only where you need the selection during render. To listen without re-rendering, use `useTagGroupSubscription`.

```tsx
import { useTagGroup } from 'heroui-native';

const { value, onValueChange, selectionMode, disabledValues } = useTagGroup();
```

#### Returns

| property         | type                               | description                                      |
| ---------------- | ---------------------------------- | ------------------------------------------------ |
| `selectionMode`  | `'none' \| 'single' \| 'multiple'` | The type of selection allowed in the tag group   |
| `value`          | `string \| string[] \| undefined`  | Selected tag(s); `[]` when none in multiple mode |
| `onValueChange`  | `(value) => void`                  | Requests a new selection                         |
| `disabledValues` | `readonly string[]`                | Values of the disabled tags                      |
| `isDisabled`     | `boolean`                          | Whether the entire tag group is disabled         |
| `isInvalid`      | `boolean`                          | Whether the tag group is in an invalid state     |
| `isRequired`     | `boolean`                          | Whether the tag group is required                |

### useTagGroupItem

The state of the enclosing `TagGroup.Item`, as plain values. It re-renders only when that tag changes.

```tsx
import { useTagGroupItem } from 'heroui-native';

const { value, isSelected, isDisabled, allowsRemoving } = useTagGroupItem();
```

#### Returns

| property         | type                     | description                                                      |
| ---------------- | ------------------------ | ---------------------------------------------------------------- |
| `value`          | `string`                 | The tag's value                                                  |
| `nativeID`       | `string`                 | Id of the tag view                                               |
| `isSelected`     | `boolean`                | Whether the tag is currently selected                            |
| `isDisabled`     | `boolean`                | Whether the tag is disabled (root, `disabledValues` or its prop) |
| `allowsRemoving` | `boolean`                | Whether the TagGroup has `onRemove`                              |
| `size`           | `'sm' \| 'md' \| 'lg'`   | Size of the enclosing TagGroup                                   |
| `variant`        | `'default' \| 'surface'` | Visual variant of the enclosing TagGroup                         |

### useTagGroupSubscription

Listens to the selection through the TagGroup's ref without re-rendering the calling component. It subscribes after mount and unsubscribes on unmount. An inline `callback` does not resubscribe.

```tsx
import {
  TagGroup,
  useTagGroupSubscription,
  type TagGroupRootRef,
} from 'heroui-native';

const ref = useRef<TagGroupRootRef>(null);
useTagGroupSubscription(ref, {
  callback: (value, previousValue) => analytics.track('tags', value),
});

<TagGroup ref={ref} selectionMode="multiple">
  …
</TagGroup>;
```

## Listening to changes

The root ref is the native view plus two methods:

| method                             | description                                                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getValue()`                       | The selected tag(s), read without re-rendering (`[]` when none in multiple mode)                                                                                         |
| `subscribe({ callback, signal? })` | Calls `callback(value, previousValue)` on every accepted change, never at subscribe time. Returns an unsubscribe function. `signal` (an `AbortSignal`) also unsubscribes |

In controlled mode, `callback` follows the accepted `value` prop. Rejected requests do not trigger it.

## Rendering

Each tag subscribes to its own selection and disabled state. When child elements are stable, a selection change updates only the affected tags. A parent that recreates every child on each render can still cause every tag to render.

Use `TagGroup.List` with `items` and `renderItem` to memoize rows. Keep unchanged item objects stable. Pass any external state read by `renderItem` as `extraData` so rows update when it changes.
