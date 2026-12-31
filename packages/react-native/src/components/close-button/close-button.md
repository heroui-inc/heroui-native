# CloseButton

Button component for closing dialogs, modals, or dismissing content.

## Import

```tsx
import { CloseButton } from 'heroui-native';
```

## Usage

### Basic Usage

The CloseButton component renders a close icon button with default styling.

```tsx
<CloseButton />
```

### Custom Icon Color

The icon's color is a class: an `accent-*` class in `iconProps.colorClassName` becomes its color. A `color` string still works and wins over the class.

```tsx
<CloseButton iconProps={{ colorClassName: 'accent-danger' }} />
<CloseButton iconProps={{ colorClassName: 'accent-accent' }} />
```

### Custom Icon Size

Adjust the icon size using the `iconProps` prop.

```tsx
<CloseButton iconProps={{ size: 24 }} />
```

### Custom Children

Replace the default close icon with custom content.

```tsx
<CloseButton>
  <CustomIcon />
</CloseButton>
```

### Disabled State

Disable the button to prevent interactions.

```tsx
<CloseButton isDisabled />
```

## Example

```tsx
import { CloseButton, useThemeColor } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledIonicons = withUniwind(Ionicons);

export default function CloseButtonExample() {
  const themeColorForeground = useThemeColor('foreground');

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="flex-row items-center gap-4">
        <CloseButton />
        <CloseButton iconProps={{ colorClassName: 'accent-danger' }} />
        <CloseButton>
          <StyledIonicons
            name="close-circle"
            size={28}
            color={themeColorForeground}
          />
        </CloseButton>
        <CloseButton isDisabled />
      </View>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/close-button.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `CloseButton` and its default icon:

| Attribute       | `true` when            |
| --------------- | ---------------------- |
| `data-pressed`  | The button is pressed  |
| `data-disabled` | The button is disabled |

```tsx
<CloseButton
  iconProps={{
    colorClassName: 'accent-muted data-[pressed=true]:accent-foreground',
  }}
/>
```

## API Reference

### CloseButton

CloseButton extends all props from [Button](../button/button.md) component. It defaults to `variant='tertiary'`, `size='sm'`, `isIconOnly=true`, and `aria-label="Close"`.

| prop         | type                   | default   | description                                      |
| ------------ | ---------------------- | --------- | ------------------------------------------------ |
| `iconProps`  | `CloseButtonIconProps` | -         | Props for customizing the close icon             |
| `children`   | `React.ReactNode`      | -         | Custom content to replace the default close icon |
| `aria-label` | `string`               | `"Close"` | Label screen readers announce for the button     |

For inherited props including `isDisabled`, `className`, `animation`, `feedbackVariant`, and all Pressable props, see [Button API Reference](../button/button.md#api-reference).

#### CloseButtonIconProps

| prop             | type     | default          | description                                                                   |
| ---------------- | -------- | ---------------- | ----------------------------------------------------------------------------- |
| `size`           | `number` | `18`             | Size of the icon                                                              |
| `colorClassName` | `string` | `'accent-muted'` | Classes for the icon's color: an `accent-*` class is its color                |
| `className`      | `string` | -                | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins |
| `color`          | `string` | -                | Color of the icon; wins over `colorClassName`                                 |
