# LinkButton

A ghost-variant button with the press scale and no highlight, designed for inline link-style interactions.

## Import

```tsx
import { LinkButton } from 'heroui-native';
```

## Anatomy

```tsx
<LinkButton>
  <LinkButton.Label>...</LinkButton.Label>
</LinkButton>
```

- **LinkButton**: Root pressable container. Renders a `Button` with the `ghost` variant and `feedbackVariant="scale"` (no highlight). These cannot be overridden by consumers.
- **LinkButton.Label**: Text content of the link button. Inherits size and variant styling from the parent context.

## Usage

### Basic Usage

The LinkButton component renders inline link-style text that responds to press events.

```tsx
<LinkButton onPress={handlePress}>Learn more</LinkButton>
```

### Sizes

Control the text size with the `size` prop.

```tsx
<LinkButton size="sm">
  Small
</LinkButton>

<LinkButton size="md">
  Medium
</LinkButton>

<LinkButton size="lg">
  Large
</LinkButton>
```

### Disabled State

Disable the link button to prevent interaction.

```tsx
<LinkButton isDisabled>Disabled link</LinkButton>
```

### Custom Styling

Apply custom styles using the `className` prop on both root and label.

```tsx
<LinkButton className="px-2">
  <LinkButton.Label className="text-accent underline">
    Styled link
  </LinkButton.Label>
</LinkButton>
```

### Inline with Text

Place link buttons inline alongside regular text for terms, policies, or contextual navigation.

```tsx
<View className="flex-row flex-wrap">
  <Text className="text-sm text-muted">I agree to the </Text>
  <LinkButton size="sm" onPress={handleTermsPress}>
    <LinkButton.Label className="text-accent">
      Terms of Service
    </LinkButton.Label>
  </LinkButton>
  <Text className="text-sm text-muted"> and </Text>
  <LinkButton size="sm" onPress={handlePrivacyPress}>
    <LinkButton.Label className="text-accent">Privacy Policy</LinkButton.Label>
  </LinkButton>
</View>
```

## Example

```tsx
import { Button, Checkbox, ControlField, LinkButton } from 'heroui-native';
import React from 'react';
import { Alert, View } from 'react-native';

export default function LinkButtonExample() {
  const [isAgreed, setIsAgreed] = React.useState(false);

  const handleTermsPress = () => Alert.alert('Terms', 'Navigate to Terms');
  const handlePrivacyPress = () =>
    Alert.alert('Privacy', 'Navigate to Privacy Policy');

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="w-full max-w-xs gap-6">
        <ControlField
          isSelected={isAgreed}
          onSelectedChange={setIsAgreed}
          className="items-start"
        >
          <ControlField.Indicator>
            <Checkbox className="mt-0.5" />
          </ControlField.Indicator>
          <View className="flex-row flex-wrap flex-1">
            <Text className="text-sm text-muted">I agree to the </Text>
            <LinkButton size="sm" onPress={handleTermsPress}>
              <LinkButton.Label className="text-accent">
                Terms of Service
              </LinkButton.Label>
            </LinkButton>
            <Text className="text-sm text-muted"> and </Text>
            <LinkButton size="sm" onPress={handlePrivacyPress}>
              <LinkButton.Label className="text-accent">
                Privacy Policy
              </LinkButton.Label>
            </LinkButton>
          </View>
        </ControlField>
        <Button isDisabled={!isAgreed}>Sign up</Button>
      </View>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/link-button.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `LinkButton` and `LinkButton.Label`:

| Attribute       | `true` when            |
| --------------- | ---------------------- |
| `data-pressed`  | The button is pressed  |
| `data-disabled` | The button is disabled |

```tsx
<LinkButton>
  <LinkButton.Label className="data-[pressed=true]:underline">
    Learn more
  </LinkButton.Label>
</LinkButton>
```

## API Reference

### LinkButton

Extends all [Button](../button/button.md) props except `variant`, `feedbackVariant` and `classNames`.

**Behavioral overrides applied internally:**

| override          | value        | description                                         |
| ----------------- | ------------ | --------------------------------------------------- |
| `variant`         | `ghost`      | Always renders as a ghost button, cannot be changed |
| `feedbackVariant` | `scale`      | The press scale without a highlight                 |
| `className`       | `h-auto p-0` | Removes default button height and padding           |

### LinkButton.Label

Equivalent to [Button.Label](../button/button.md). Accepts the same props.
