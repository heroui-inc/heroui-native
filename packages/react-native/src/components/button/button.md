# Button

Interactive component that triggers an action when pressed.

## Import

```tsx
import { Button } from 'heroui-native';
```

## Anatomy

```tsx
<Button>
  <Button.Label>...</Button.Label>
</Button>
```

- **Button**: Main container that handles press interactions, animations, and variants. Renders the press feedback chosen by `feedbackVariant`, and string children as label or compound components for custom layouts.
- **Button.Background**: Optional theme-aware background container rendered behind the button surface. Mounted automatically for the `secondary` and `tertiary` variants when the active theme registers default background content (e.g. `glass`). Replace or remove it via the `background` prop.
- **Button.Label**: Text content of the button. Inherits size and variant styling from parent Button context.

## Usage

### Basic Usage

The Button component accepts string children that automatically render as label.

```tsx
<Button>Basic Button</Button>
```

### With Compound Parts

Use Button.Label for explicit control over the label component.

```tsx
<Button>
  <Button.Label>Click me</Button.Label>
</Button>
```

### With Icons

Combine icons with labels for enhanced visual communication.

```tsx
<Button>
  <Icon name="add" size={20} />
  <Button.Label>Add Item</Button.Label>
</Button>

<Button>
  <Button.Label>Download</Button.Label>
  <Icon name="download" size={18} />
</Button>
```

### Icon Only

Create square icon-only buttons using the isIconOnly prop.

```tsx
<Button isIconOnly>
  <Icon name="heart" size={18} />
</Button>
```

### Sizes

Control button dimensions with three size options.

```tsx
<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>
```

### Variants

Choose from seven visual variants for different emphasis levels.

```tsx
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="tertiary">Tertiary</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="danger">Danger</Button>
<Button variant="danger-soft">Danger Soft</Button>
```

### Feedback Variants

The `feedbackVariant` prop controls which press feedback the button renders:

- `'scale-highlight'` (default): the press scale and an overlay that fades in while pressed
- `'scale-ripple'`: the press scale and a wave from the touch point
- `'scale'`: the press scale only
- `'none'`: no press scale and no overlay

```tsx
<Button feedbackVariant="scale-highlight">Highlight Effect</Button>
<Button feedbackVariant="scale-ripple">Ripple Effect</Button>
<Button feedbackVariant="scale">Scale Only</Button>
<Button feedbackVariant="none">No Feedback</Button>
```

### Custom Highlight and Ripple

The highlight and the ripple take the variant's color. A `bg-*` class in `classNames.highlight` / `classNames.ripple` replaces it; the color's alpha is its strength:

```tsx
<Button
  className="bg-purple-600"
  classNames={{ highlight: 'bg-purple-300/50' }}
>
  Custom highlight
</Button>

<Button feedbackVariant="scale-ripple" classNames={{ ripple: 'bg-white/40' }}>
  Custom ripple
</Button>
```

### Customizing Motion

`animation` times the press scale and the button's own state changes; its `highlight` / `ripple` key times the overlay:

```tsx
<Button
  animation={{
    transform: { duration: 400, bounce: 0.3 },
    highlight: { duration: 300 },
  }}
>
  Bouncy press
</Button>

<Button feedbackVariant="scale-ripple" animation={{ ripple: { duration: 600 } }}>
  Faster ripple
</Button>
```

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

### Disable Animations

```tsx
{
  /* No press scale; the highlight still fades */
}
<Button animation={false}>No scale</Button>;

{
  /* The highlight appears at once */
}
<Button animation={{ highlight: false }}>Instant highlight</Button>;

{
  /* No ripple */
}
<Button feedbackVariant="scale-ripple" animation={{ ripple: false }}>
  No ripple
</Button>;

{
  /* No motion for the button and its overlay */
}
<Button animation="disable-all">No motion</Button>;
```

With Reduce Motion on, nothing scales or ripples and the highlight appears at once.

### Loading State with Spinner

Transform button to loading state with spinner animation.

```tsx
const themeColorAccentForeground = useThemeColor('accent-foreground');

<Button
  layout={LinearTransition.springify()}
  variant="primary"
  onPress={() => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
    }, 3000);
  }}
  isIconOnly={isDownloading}
  className="self-center"
>
  {isDownloading ? (
    <Spinner entering={FadeIn.delay(50)} color={themeColorAccentForeground} />
  ) : (
    'Download now'
  )}
</Button>;
```

### Custom Background with LinearGradient

Pass a gradient (or any custom layer) as `background`: it renders behind the press feedback and the content, so the highlight or the ripple draws over it and the content over both. Use `feedbackVariant="scale"` for no overlay.

```tsx
import { Button } from 'heroui-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

{
  /* Gradient with the press scale only */
}
<Button
  feedbackVariant="scale"
  background={
    <LinearGradient
      colors={['#9333ea', '#ec4899']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={StyleSheet.absoluteFill}
    />
  }
>
  <Button.Label className="text-white font-bold">Gradient</Button.Label>
</Button>;

{
  /* Gradient with a custom ripple */
}
<Button
  feedbackVariant="scale-ripple"
  classNames={{ ripple: 'bg-white/50' }}
  background={
    <LinearGradient
      colors={['#0d9488', '#ec4899']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={StyleSheet.absoluteFill}
    />
  }
>
  <Button.Label className="text-white font-bold" pointerEvents="none">
    Gradient with Ripple
  </Button.Label>
</Button>;
```

A layer placed among the children instead sits above the feedback: an opaque one hides the highlight or the ripple and takes the touches the ripple starts from.

## Example

```tsx
import { Button, useThemeColor } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

export default function ButtonExample() {
  const [
    themeColorAccentForeground,
    themeColorAccentSoftForeground,
    themeColorDangerForeground,
    themeColorDefaultForeground,
  ] = useThemeColor([
    'accent-foreground',
    'accent-soft-foreground',
    'danger-foreground',
    'default-foreground',
  ]);

  return (
    <View className="gap-4 p-4">
      <Button variant="primary">
        <Ionicons name="add" size={20} color={themeColorAccentForeground} />
        <Button.Label>Add Item</Button.Label>
      </Button>

      <View className="flex-row gap-4">
        <Button size="sm" isIconOnly>
          <Ionicons name="heart" size={16} color={themeColorAccentForeground} />
        </Button>
        <Button size="sm" variant="secondary" isIconOnly>
          <Ionicons
            name="bookmark"
            size={16}
            color={themeColorAccentSoftForeground}
          />
        </Button>
        <Button size="sm" variant="danger" isIconOnly>
          <Ionicons name="trash" size={16} color={themeColorDangerForeground} />
        </Button>
      </View>

      <Button variant="tertiary">
        <Button.Label>Learn More</Button.Label>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={themeColorDefaultForeground}
        />
      </Button>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/button.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Button` and `Button.Label`:

| Attribute       | `true` when            |
| --------------- | ---------------------- |
| `data-pressed`  | The button is pressed  |
| `data-disabled` | The button is disabled |

```tsx
<Button className="bg-emerald-600 data-[pressed=true]:bg-emerald-700">
  Save
</Button>
```

`Button.Label` is animated: a `data-[pressed=true]:text-*` class transitions, timed by its `animation` prop.

`render` replaces the button's Pressable with your own element. The button's layers (background, highlight, ripple) and its content go to that element as children, so the feedback stays. Put classes on the `Button`, not on the element: the button's classes are resolved into `style` and win over a `className` on the element.

### Default state styles

The press scale shrinks the button by the same few points at every width, so small icon buttons get a stronger press than wide ones. A transform class replaces it with a fixed scale:

```tsx
<Button className="data-[pressed=true]:scale-95">Fixed scale</Button>
```

## API Reference

### Button

Button extends all props from [PressableFeedback](../pressable-feedback/pressable-feedback.md) (except `animation`, which is redefined) with additional button-specific props.

| prop              | type                                                                                          | default             | description                                                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`         | `'primary' \| 'secondary' \| 'tertiary' \| 'outline' \| 'ghost' \| 'danger' \| 'danger-soft'` | `'primary'`         | Visual variant of the button                                                                                                                                                    |
| `size`            | `'sm' \| 'md' \| 'lg'`                                                                        | `'md'`              | Size of the button                                                                                                                                                              |
| `isIconOnly`      | `boolean`                                                                                     | `false`             | Whether the button displays an icon only (square aspect ratio)                                                                                                                  |
| `feedbackVariant` | `'scale-highlight' \| 'scale-ripple' \| 'scale' \| 'none'`                                    | `'scale-highlight'` | Which press feedback the button renders                                                                                                                                         |
| `classNames`      | `{ highlight?: string }` or `{ ripple?: string }`                                             | -                   | Classes for the overlay of the feedback variant. Its `bg-*` color replaces the variant's color; the alpha is its strength                                                       |
| `animation`       | `ButtonRootAnimation`                                                                         | -                   | How the button and its overlay move                                                                                                                                             |
| `background`      | `React.ReactNode`                                                                             | -                   | Background layer behind the button surface. `undefined` renders the theme-aware default for the `secondary` and `tertiary` variants; custom node replaces it; `null` removes it |

`classNames.highlight` applies with `'scale-highlight'`, `classNames.ripple` with `'scale-ripple'`.

For inherited props including `isDisabled`, `className`, `children`, and all Pressable props, see [PressableFeedback API Reference](../pressable-feedback/pressable-feedback.md#api-reference).

#### ButtonRootAnimation

- `undefined`: default motion: the press scale over 300 ms (`ease-out`), the highlight fade over 200 ms, the ripple over 1000 ms at a 450 px diagonal (750 ms to 2000 ms by size)
- `false`: no press scale; other changes apply at once; the overlay keeps its motion
- `"disable-all"`: no motion for the button and its overlay
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the button's animated properties, plus per-property timings and the overlay's key

| property    | animates                                                           | default                                 |
| ----------- | ------------------------------------------------------------------ | --------------------------------------- |
| `transform` | The press scale                                                    | `{ duration: 300, easing: 'ease-out' }` |
| `highlight` | The highlight fade (`'scale-highlight'`); `false` shows it at once | `{ duration: 200 }`                     |
| `ripple`    | The wave (`'scale-ripple'`); `false` turns it off                  | `{ duration: 1000 }`                    |

### Button.Background

Absolute-fill container rendered behind the button surface. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### Button.Label

| prop           | type                   | default | description                                                    |
| -------------- | ---------------------- | ------- | -------------------------------------------------------------- |
| `children`     | `React.ReactNode`      | -       | Content to be rendered as label                                |
| `className`    | `string`               | -       | Classes for the label; carries `data-pressed`, `data-disabled` |
| `animation`    | `ButtonLabelAnimation` | -       | How the label moves between states                             |
| `...TextProps` | `TextProps`            | -       | All standard Text props are supported                          |

## Hooks

### useButton

Hook to access the Button context values. Returns the button's size, variant, and disabled state.

```tsx
import { useButton } from 'heroui-native';

const { size, variant, isDisabled } = useButton();
```

#### Return Value

| property     | type                                                                                          | description                    |
| ------------ | --------------------------------------------------------------------------------------------- | ------------------------------ |
| `size`       | `'sm' \| 'md' \| 'lg'`                                                                        | Size of the button             |
| `variant`    | `'primary' \| 'secondary' \| 'tertiary' \| 'outline' \| 'ghost' \| 'danger' \| 'danger-soft'` | Visual variant of the button   |
| `isDisabled` | `boolean`                                                                                     | Whether the button is disabled |

**Note:** This hook must be used within a `Button` component. It will throw an error if called outside of the button context.
