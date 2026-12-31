# PressableFeedback

Container component that provides visual feedback for press interactions: a press scale, plus optional highlight and ripple overlays.

## Import

```tsx
import { PressableFeedback } from 'heroui-native';
```

## Anatomy

```tsx
<PressableFeedback>
  <PressableFeedback.Highlight />
  <PressableFeedback.Ripple />
  <PressableFeedback.Scale>...</PressableFeedback.Scale>
</PressableFeedback>
```

- **PressableFeedback**: Pressable container that shrinks a little while pressed. It carries `data-pressed` and `data-disabled`, and shares the press state and its size with the parts.
- **PressableFeedback.Scale**: The same press scale on a specific child. Use it with `animation={false}` on the root, when the root itself should not scale.
- **PressableFeedback.Highlight**: Overlay that fades in while pressed, for an iOS-style feedback.
- **PressableFeedback.Ripple**: A wave that grows from the touch point, for an Android-style feedback.

## Usage

### Basic

PressableFeedback shrinks while pressed out of the box: by the same few points at every width, so a 300 px card scales to 0.985 and a small icon button a little more.

```tsx
<PressableFeedback>...</PressableFeedback>
```

### With Highlight

```tsx
<PressableFeedback>
  <PressableFeedback.Highlight />
  ...
</PressableFeedback>
```

### With Ripple

```tsx
<PressableFeedback>
  <PressableFeedback.Ripple />
  ...
</PressableFeedback>
```

### Custom Highlight and Ripple

The highlight's background color is its color at full press, so the color's alpha is its strength. The same goes for the ripple, through the `ripple` slot:

```tsx
<PressableFeedback>
  <PressableFeedback.Highlight className="bg-white/30" />
  <PressableFeedback.Ripple classNames={{ ripple: 'bg-sky-400/20' }} />
  ...
</PressableFeedback>
```

To make the highlight weaker without changing its color, cap its pressed opacity: `className="data-[pressed=true]:opacity-50"`.

### Customizing Motion

Each part takes its own `animation`:

- **PressableFeedback** and **PressableFeedback.Scale**: the press scale, `{ duration: 300, easing: 'ease-out' }` by default. Every other visual change you style on `data-pressed` / `data-disabled` animates too.
- **PressableFeedback.Highlight**: the fade, 200 ms by default.
- **PressableFeedback.Ripple**: one wave, 1000 ms at a 450 px diagonal by default; faster on smaller elements and slower on larger ones (750 ms to 2000 ms).

```tsx
<PressableFeedback animation={{ transform: { duration: 400, bounce: 0.3 } }}>
  <PressableFeedback.Highlight animation={{ duration: 300 }} />
  <PressableFeedback.Ripple animation={{ duration: 600 }} />
  ...
</PressableFeedback>
```

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

### Scale on a Specific Child (PressableFeedback.Scale)

Turn the root's scale off with `animation={false}` and wrap the element that should scale:

```tsx
<PressableFeedback animation={false}>
  <PressableFeedback.Scale className="flex-row items-center gap-3">
    ...
  </PressableFeedback.Scale>
</PressableFeedback>
```

### Disable Animations

```tsx
{
  /* No press scale; the parts still animate */
}
<PressableFeedback animation={false}>...</PressableFeedback>;

{
  /* No motion for the root and every part */
}
<PressableFeedback animation="disable-all">...</PressableFeedback>;
```

With Reduce Motion on, nothing scales or ripples and the highlight appears at once, as with `animation="disable-all"`.

## Example

```tsx
import { PressableFeedback, Card, Button } from 'heroui-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, Text } from 'react-native';

export default function PressableFeedbackExample() {
  return (
    <PressableFeedback className="w-full aspect-square overflow-auto data-[pressed=true]:scale-[0.995]">
      <Card className="flex-1">
        <Image
          source={{
            uri: 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/docs/neo2.jpeg',
          }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)']}
          style={StyleSheet.absoluteFill}
        />
        <PressableFeedback.Ripple classNames={{ ripple: 'bg-white/30' }} />
        <View className="flex-1 gap-4" pointerEvents="box-none">
          <Card.Body className="flex-1" pointerEvents="none">
            <Card.Title className="text-base text-zinc-50 uppercase mb-0.5">
              Neo
            </Card.Title>
            <Card.Description className="text-zinc-50 font-medium text-base">
              Home robot
            </Card.Description>
          </Card.Body>
          <Card.Footer className="gap-3">
            <View className="flex-row items-center justify-between">
              <View pointerEvents="none">
                <Text className="text-base text-white">Available soon</Text>
                <Text className="text-base text-zinc-300">Get notified</Text>
              </View>
              <Button size="sm" className="bg-white">
                <Button.Label className="text-black">Notify me</Button.Label>
              </Button>
            </View>
          </Card.Footer>
        </View>
      </Card>
    </PressableFeedback>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/pressable-feedback.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `PressableFeedback`, `PressableFeedback.Scale` and `PressableFeedback.Highlight`:

| Attribute       | `true` when               |
| --------------- | ------------------------- |
| `data-pressed`  | The pressable is pressed  |
| `data-disabled` | The pressable is disabled |

```tsx
<PressableFeedback className="rounded-2xl bg-surface data-[pressed=true]:bg-surface-secondary">
  ...
</PressableFeedback>
```

With `render` the attributes, handlers and resolved style reach the rendered element, and a render function gets `isPressed` and `isDisabled` as state. Rendered by a trigger (`<Select.Trigger render={<Button />}>`), the trigger's disabled state counts: the button carries `data-disabled="true"` and can't be pressed.

### Default state styles

A transform class replaces the default press scale with a fixed one:

```tsx
<PressableFeedback className="data-[pressed=true]:scale-95">
  ...
</PressableFeedback>
```

## API Reference

### PressableFeedback

| prop                | type                                               | default | description                                                                    |
| ------------------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `isDisabled`        | `boolean`                                          | `false` | Whether the pressable component is disabled                                    |
| `className`         | `string`                                           | -       | Classes for the root; it carries `data-pressed` and `data-disabled`            |
| `style`             | `MotionPressableStyle`                             | -       | Raw override: wins over className and the root's motion; a function is allowed |
| `animation`         | `PressableFeedbackRootAnimation`                   | -       | How the root moves                                                             |
| `render`            | `ReactElement \| ((props, state) => ReactElement)` | -       | Replaces the element this part renders; its children stay on the part          |
| `...PressableProps` | `PressableProps`                                   | -       | All React Native Pressable props are supported                                 |

#### PressableFeedbackRootAnimation

- `undefined`: default motion: the press scale over 300 ms (`ease-out`)
- `false`: no press scale; other changes apply at once
- `"disable-all"`: no motion for the root and every part inside
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property    | animates        | default                                 |
| ----------- | --------------- | --------------------------------------- |
| `transform` | The press scale | `{ duration: 300, easing: 'ease-out' }` |

### PressableFeedback.Scale

| prop           | type                              | default | description                                                                 |
| -------------- | --------------------------------- | ------- | --------------------------------------------------------------------------- |
| `className`    | `string`                          | -       | Classes for the wrapper; a transform class replaces the default press scale |
| `style`        | `MotionStyle`                     | -       | Raw override: wins over className and the part's motion                     |
| `animation`    | `PressableFeedbackScaleAnimation` | -       | How the child scales; same shape as the root's                              |
| `...ViewProps` | `ViewProps`                       | -       | All standard React Native View props are supported                          |

### PressableFeedback.Highlight

| prop           | type                                  | default | description                                                    |
| -------------- | ------------------------------------- | ------- | -------------------------------------------------------------- |
| `className`    | `string`                              | -       | Classes for the overlay; its `bg-*` is the color at full press |
| `style`        | `MotionStyle`                         | -       | Raw override: wins over className and the part's motion        |
| `animation`    | `PressableFeedbackHighlightAnimation` | -       | How the highlight fades                                        |
| `...ViewProps` | `ViewProps`                           | -       | All standard React Native View props are supported             |

#### PressableFeedbackHighlightAnimation

- `undefined`: default motion: a 200 ms fade
- `false`: the highlight appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` for the fade, plus per-property timings

### PressableFeedback.Ripple

| prop           | type                                      | default | description                                                    |
| -------------- | ----------------------------------------- | ------- | -------------------------------------------------------------- |
| `className`    | `string`                                  | -       | Classes for the container (`absolute inset-0`)                 |
| `classNames`   | `ElementSlots<RippleSlots>`               | -       | Classes for the slots: `container`, and `ripple` for its color |
| `styles`       | `Partial<Record<RippleSlots, ViewStyle>>` | -       | Styles for the slots                                           |
| `animation`    | `PressableFeedbackRippleAnimation`        | -       | How the wave moves                                             |
| `...ViewProps` | `ViewProps`                               | -       | All standard React Native View props are supported             |

#### `ElementSlots<RippleSlots>`

| slot        | description                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `container` | The container that catches the touches (`absolute inset-0`)                                                                      |
| `ripple`    | The wave. Its `bg-*` is the wave's color at its peak, drawn as a radial gradient from the touch point; its alpha is its strength |

#### PressableFeedbackRippleAnimation

- `undefined`: default motion: 1000 ms at a 450 px diagonal, scaled by the element's size (750 ms to 2000 ms)
- `false`: no ripple
- `object`: a curve `{ duration, easing, delay }` for the wave at a 450 px diagonal

## Hooks

### usePressableFeedback

Reads the root's state inside a custom part: `isPressed`, `isDisabled`, and its measured `width` and `height`.

```tsx
import { usePressableFeedback } from 'heroui-native';

function PressedLabel() {
  const { isPressed } = usePressableFeedback();
  return <Text>{isPressed ? 'Release' : 'Press me'}</Text>;
}
```
