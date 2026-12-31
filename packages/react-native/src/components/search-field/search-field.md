# SearchField

A compound search input for filtering and querying content.

## Import

```tsx
import { SearchField } from 'heroui-native';
```

## Anatomy

```tsx
<SearchField value={value} onChange={onChange}>
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
</SearchField>
```

- **SearchField**: Root container for controlled or uncontrolled search text. Also provides form field state (isDisabled, isInvalid, isRequired) and animation settings.
- **SearchField.Group**: Flex-row container that positions the search icon, input, and clear button horizontally.
- **SearchField.SearchIcon**: Magnifying glass icon positioned absolutely on the leading edge of the input. Supports custom children to replace the default icon. Optional — omitting it drops the Input's leading icon space.
- **SearchField.Input**: Wraps the Input component with search-specific defaults. Reads `value` and `onChangeText` from the SearchField context automatically. Reserves leading space only when `SearchField.SearchIcon` is composed, and trailing space only when `SearchField.ClearButton` is composed.
- **SearchField.ClearButton**: Small icon-only button to clear the search input. Automatically hidden when value is empty. Calls `onChange("")` from context on press. Optional — omitting it drops the Input's trailing clear-button space. While composed but hidden (empty value), trailing padding stays so the text does not jump.

## Usage

### Basic Usage

For an uncontrolled search, omit `value`. Use `defaultValue` to set the initial query. The clear button works even without an `onChange` handler.

```tsx
<SearchField defaultValue="Coffee">
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
</SearchField>
```

### Controlled search

Pass `value` and `onChange` when a parent owns the query. The clear button requests an empty string. The field keeps its current query until the parent accepts the change.

```tsx
<SearchField value={searchValue} onChange={setSearchValue}>
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
</SearchField>
```

### Without Search Icon

Omit `SearchField.SearchIcon` to use the Input's normal leading padding. The Input detects composed slots automatically — no extra prop is required.

```tsx
<SearchField value={searchValue} onChange={setSearchValue}>
  <SearchField.Group>
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
</SearchField>
```

The same applies to `SearchField.ClearButton`: omitting it drops the trailing space reserved for the clear control.

### With Label and Description

Add a Label and Description outside the Group to provide context for the search field.

```tsx
<SearchField value={searchValue} onChange={setSearchValue}>
  <Label>Find products</Label>
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
  <Description>Search by name, category, or SKU</Description>
</SearchField>
```

### With Validation

Use `isInvalid` and `isRequired` on the root to control validation state. Pair with FieldError to display error messages.

```tsx
<SearchField
  value={searchValue}
  onChange={setSearchValue}
  isRequired
  isInvalid={isInvalid}
>
  <Label>Search users</Label>
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
    <SearchField.ClearButton />
  </SearchField.Group>
  <Description hideOnInvalid>Enter at least 3 characters to search</Description>
  <FieldError>No results found. Please try a different search term.</FieldError>
</SearchField>
```

### Custom Search Icon

Replace the default magnifying glass icon by passing children to `SearchField.SearchIcon`.

```tsx
<SearchField value={searchValue} onChange={setSearchValue}>
  <SearchField.Group>
    <SearchField.SearchIcon>
      <Text className="text-base">🔍</Text>
    </SearchField.SearchIcon>
    <SearchField.Input className="pl-10" />
    <SearchField.ClearButton />
  </SearchField.Group>
</SearchField>
```

### Disabled

Set `isDisabled` on the root to disable all child components via context.

```tsx
<SearchField value="Previous query" isDisabled>
  <Label>Disabled search</Label>
  <SearchField.Group>
    <SearchField.SearchIcon />
    <SearchField.Input />
  </SearchField.Group>
  <Description>Search is temporarily unavailable</Description>
</SearchField>
```

## Example

```tsx
import { Description, Label, SearchField } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

export default function SearchFieldExample() {
  const [searchValue, setSearchValue] = useState('');

  return (
    <View className="px-5">
      <SearchField value={searchValue} onChange={setSearchValue}>
        <Label>Find products</Label>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input />
          <SearchField.ClearButton />
        </SearchField.Group>
        <Description>Search by name, category, or SKU</Description>
      </SearchField>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/search-field.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

| Attribute       | `true` when                  | Parts                                                |
| --------------- | ---------------------------- | ---------------------------------------------------- |
| `data-disabled` | The field is disabled        | `SearchField`, `SearchField.SearchIcon`, search icon |
| `data-invalid`  | The field is invalid         | `SearchField`, `SearchField.SearchIcon`, search icon |
| `data-required` | The field is required        | `SearchField`, `SearchField.SearchIcon`, search icon |
| `data-pressed`  | The clear button is pressed  | `SearchField.ClearButton`, clear icon                |
| `data-disabled` | The clear button is disabled | `SearchField.ClearButton`, clear icon                |

```tsx
<SearchField.SearchIcon
  iconProps={{
    colorClassName: 'accent-muted data-[invalid=true]:accent-danger',
  }}
/>
```

`SearchField.Input` is an `Input` and carries its attributes (`data-focused`, `data-invalid`, `data-disabled`, `data-readonly`): see [Input](../input/input.md#data-attributes).

## API Reference

### SearchField

| prop           | type                        | default | description                                              |
| -------------- | --------------------------- | ------- | -------------------------------------------------------- |
| `children`     | `React.ReactNode`           | -       | Children elements to be rendered inside the search field |
| `ref`          | `Ref<SearchFieldRef>`       | -       | Native view with `getValue()` and `subscribe()`          |
| `defaultValue` | `string`                    | `''`    | Initial uncontrolled query, read once                    |
| `value`        | `string`                    | -       | Controlled search text value                             |
| `onChange`     | `(value: string) => void`   | -       | Requested text from typing or pressing Clear             |
| `isDisabled`   | `boolean`                   | `false` | Whether the search field is disabled                     |
| `isInvalid`    | `boolean`                   | `false` | Whether the search field is in an invalid state          |
| `isRequired`   | `boolean`                   | `false` | Whether the search field is required                     |
| `className`    | `string`                    | -       | Additional CSS classes                                   |
| `animation`    | `MotionDisableAllAnimation` | -       | Animation configuration for the search field             |
| `...ViewProps` | `ViewProps`                 | -       | All standard React Native View props are supported       |

#### MotionDisableAllAnimation

- `"disable-all"`: no motion for the search field and every part inside it
- `undefined`: default motion

### SearchField.Group

| prop           | type              | default | description                                        |
| -------------- | ----------------- | ------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Children elements to be rendered inside the group  |
| `className`    | `string`          | -       | Additional CSS classes                             |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported |

### SearchField.SearchIcon

| prop           | type                             | default | description                                                                        |
| -------------- | -------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`                | -       | Custom content to replace the default search icon                                  |
| `className`    | `string`                         | -       | Additional CSS classes                                                             |
| `iconProps`    | `SearchFieldSearchIconIconProps` | -       | Props for customizing the default search icon (ignored when children are provided) |
| `...ViewProps` | `ViewProps`                      | -       | All standard React Native View props are supported                                 |

#### SearchFieldSearchIconIconProps

| prop             | type     | default          | description                                                                                         |
| ---------------- | -------- | ---------------- | --------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`             | Size of the icon                                                                                    |
| `color`          | `string` | -                | Color of the icon; wins over `colorClassName`                                                       |
| `colorClassName` | `string` | `'accent-muted'` | Icon color as an `accent-*` class; carries the field's states (`data-[invalid=true]:accent-danger`) |
| `className`      | `string` | -                | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                       |

### SearchField.Input

Extends [Input](../input/input.md) props with search-specific defaults (`placeholder="Search..."`, `returnKeyType="search"`, `accessibilityRole="search"`). Omits `value` and `onChangeText` because they are provided by the SearchField context.

### SearchField.ClearButton

The button hides when the accepted text is empty. Pressing it clears an uncontrolled input and calls `onChange('')` if provided. In controlled mode it requests the same change. The optional `onPress` handler runs after that request. Disabling the field or button prevents both actions.

| prop             | type                              | default | description                                      |
| ---------------- | --------------------------------- | ------- | ------------------------------------------------ |
| `children`       | `React.ReactNode`                 | -       | Custom content to replace the default close icon |
| `iconProps`      | `SearchFieldClearButtonIconProps` | -       | Props for customizing the clear button icon      |
| `className`      | `string`                          | -       | Additional CSS classes                           |
| `...ButtonProps` | `ButtonRootProps`                 | -       | All Button root props are supported              |

#### SearchFieldClearButtonIconProps

| prop             | type     | default          | description                                                                                              |
| ---------------- | -------- | ---------------- | -------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | `14`             | Size of the icon                                                                                         |
| `color`          | `string` | -                | Color of the icon; wins over `colorClassName`                                                            |
| `colorClassName` | `string` | `'accent-muted'` | Icon color as an `accent-*` class; carries the button's states (`data-[pressed=true]:accent-foreground`) |
| `className`      | `string` | -                | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                            |

## Reading the query

The root ref keeps the native view methods. Call `ref.current?.getValue()` for the current accepted string. A ref on `SearchField.Input` keeps the native text input methods, including `focus()`, `blur()` and `clear()`.

```tsx
const stop = ref.current?.subscribe({
  callback(next, previous) {
    recordLengthChange(next.length, previous.length);
  },
  signal: controller.signal,
});

stop?.();
```

Subscriptions skip the initial value, unchanged strings and rejected requests. Call the returned function or abort the optional signal to stop listening. Removing a controlled `value` resets the query to an empty string and enables uncontrolled editing. A legacy `defaultValue` on `SearchField.Input` still works when the root supplies neither `value` nor `defaultValue`.

## Hooks

### useSearchFieldSubscription

Observe accepted changes without rerendering the listener. The hook uses the latest callback and cleans up when the listener unmounts.

```tsx
import { useRef } from 'react';
import {
  SearchField,
  type SearchFieldRef,
  useSearchFieldSubscription,
} from 'heroui-native';

function ProductSearch({
  onLengthChange,
}: {
  onLengthChange: (length: number) => void;
}) {
  const ref = useRef<SearchFieldRef>(null);

  useSearchFieldSubscription(ref, {
    callback: (next) => onLengthChange(next.length),
  });

  return (
    <SearchField ref={ref}>
      <SearchField.Group>
        <SearchField.Input />
        <SearchField.ClearButton />
      </SearchField.Group>
    </SearchField>
  );
}
```

### useSearchField

Hook to access the search field state from context. Must be used within a `SearchField` component.

```tsx
import { useSearchField } from 'heroui-native';

const { value, onChange, isDisabled, isInvalid, isRequired } = useSearchField();
```

#### Returns

| property     | type                                     | description                                     |
| ------------ | ---------------------------------------- | ----------------------------------------------- |
| `value`      | `string \| undefined`                    | Accepted query in either mode                   |
| `onChange`   | `((value: string) => void) \| undefined` | The caller’s optional change handler            |
| `isDisabled` | `boolean`                                | Whether the search field is disabled            |
| `isInvalid`  | `boolean`                                | Whether the search field is in an invalid state |
| `isRequired` | `boolean`                                | Whether the search field is required            |
