# Spinner

Displays an animated loading indicator.

## Import

```tsx
import { Spinner } from 'heroui-native';
```

## Anatomy

```tsx
<Spinner>
  <Spinner.Indicator>...</Spinner.Indicator>
</Spinner>
```

- **Spinner**: Main container that controls loading state, size, and color. Renders a default animated indicator if no children provided.
- **Spinner.Indicator**: Optional sub-component for the icon and its turn. Accepts custom children to replace the default icon; they turn too.

## Usage

### Basic Usage

The Spinner component displays a rotating loading indicator.

```tsx
<Spinner />
```

### Sizes

Control the spinner size with the `size` prop.

```tsx
<Spinner size="sm" />
<Spinner size="md" />
<Spinner size="lg" />
```

### Colors

Use predefined color variants or custom colors.

```tsx
<Spinner color="default" />
<Spinner color="success" />
<Spinner color="warning" />
<Spinner color="danger" />
<Spinner color="#8B5CF6" />
```

### Loading State

Control the visibility of the spinner with the `isLoading` prop.

```tsx
<Spinner isLoading={true} />
<Spinner isLoading={false} />
```

### Customizing Motion

The indicator turns in a loop: a full turn every 910 ms, `linear`. Its `animation` times one turn:

```tsx
<Spinner>
  <Spinner.Indicator animation={{ duration: 1400 }} />
</Spinner>

<Spinner>
  <Spinner.Indicator animation={{ duration: 600, easing: 'ease-in-out' }} />
</Spinner>
```

The root fades in over 200 ms (`ease-out`) and out over 100 ms as it mounts and unmounts. Its `animation` takes the timing of those fades, or your own `entering` / `exiting` presets, which keep their own timing:

```tsx
import { ZoomIn, ZoomOut } from 'react-native-reanimated';

<Spinner animation={{ entering: ZoomIn, exiting: ZoomOut }} />;
```

The turn runs on a view inside the indicator, so transform and opacity classes on `Spinner.Indicator` work while it turns:

```tsx
<Spinner>
  <Spinner.Indicator className="scale-125 opacity-70" />
</Spinner>
```

### Disable Animations

```tsx
{
  /* No fade and no turn */
}
<Spinner animation="disable-all" />;

{
  /* Appears at once; the indicator still turns */
}
<Spinner animation={false} />;

{
  /* A spinner that stands still */
}
<Spinner>
  <Spinner.Indicator animation={false} />
</Spinner>;
```

With Reduce Motion on, the spinner stands still and appears at once, as with `animation="disable-all"`.

### Custom Icon

Replace the default spinner icon with custom content.

```tsx
const themeColorForeground = useThemeColor('foreground')

<Spinner>
  <Spinner.Indicator>
    <Ionicons name="refresh" size={24} color={themeColorForeground} />
  </Spinner.Indicator>
</Spinner>

<Spinner>
  <Spinner.Indicator>
    <Text>⏳</Text>
  </Spinner.Indicator>
</Spinner>
```

## Example

```tsx
import { Spinner } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function SpinnerExample() {
  const [isLoading, setIsLoading] = React.useState(true);

  return (
    <View className="gap-4 p-4 bg-background">
      <View className="flex-row items-center gap-2 p-4 rounded-lg bg-stone-200">
        <Spinner size="sm" color="default" />
        <Text className="text-stone-500">Loading content...</Text>
      </View>

      <View className="items-center p-8 rounded-2xl bg-stone-200">
        <Spinner size="lg" color="success" isLoading={isLoading} />
        <Text className="text-stone-500 mt-4">Processing...</Text>
        <TouchableOpacity onPress={() => setIsLoading(!isLoading)}>
          <Text className="text-primary mt-2 text-sm">
            {isLoading ? 'Tap to stop' : 'Tap to start'}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row gap-4 items-center justify-center">
        <Spinner size="md" color="#EC4899">
          <Spinner.Indicator animation={{ duration: 1430 }}>
            <Ionicons name="refresh" size={24} color="#EC4899" />
          </Spinner.Indicator>
        </Spinner>
      </View>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/spinner.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Spinner`:

| Attribute      | `true` when           |
| -------------- | --------------------- |
| `data-loading` | `isLoading` is `true` |

```tsx
<Spinner isLoading={isLoading} className="data-[loading=false]:hidden" />
```

The root stays mounted while `isLoading` is `false`; only the indicator unmounts.

## API Reference

### Spinner

| prop           | type                                                        | default     | description                                        |
| -------------- | ----------------------------------------------------------- | ----------- | -------------------------------------------------- |
| `children`     | `React.ReactNode`                                           | `undefined` | Content to render inside the spinner               |
| `size`         | `'sm' \| 'md' \| 'lg'`                                      | `'md'`      | Size of the spinner                                |
| `color`        | `'default' \| 'success' \| 'warning' \| 'danger' \| string` | `'default'` | Color theme of the spinner                         |
| `isLoading`    | `boolean`                                                   | `true`      | Whether the spinner is loading                     |
| `className`    | `string`                                                    | `undefined` | Classes for the spinner; carries `data-loading`    |
| `animation`    | `SpinnerRootAnimation`                                      | -           | How the spinner fades in and out                   |
| `...ViewProps` | `ViewProps`                                                 | -           | All standard React Native View props are supported |

#### SpinnerRootAnimation

- `undefined`: default motion: fades in over 200 ms (`ease-out`) and out over 100 ms
- `false`: appears and disappears at once; the indicator still turns
- `"disable-all"`: no motion for the spinner and its indicator
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the default fades, or your own presets

| prop       | type                              | default                      | description                                                                          |
| ---------- | --------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, 200 ms, `ease-out` | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, 100 ms            | A timing for the default exit only, or your own preset (it keeps its own timing)     |

### Spinner.Indicator

| prop                    | type                        | default     | description                                                       |
| ----------------------- | --------------------------- | ----------- | ----------------------------------------------------------------- |
| `children`              | `React.ReactNode`           | `undefined` | Content to render inside the indicator; it turns too              |
| `iconProps`             | `SpinnerIconProps`          | `undefined` | Props for the default icon                                        |
| `className`             | `string`                    | `undefined` | Classes for the indicator; transform and opacity classes work too |
| `animation`             | `SpinnerIndicatorAnimation` | -           | How the indicator turns                                           |
| `...Animated.ViewProps` | `Animated.ViewProps`        | -           | All Reanimated Animated.View props are supported                  |

#### SpinnerIndicatorAnimation

- `undefined`: default motion: a full turn every 910 ms, `linear`
- `false`: the indicator stands still
- `object`: a curve `{ duration, easing, delay }` for one turn

### SpinnerIconProps

| prop             | type               | default                                             | description                                                                              |
| ---------------- | ------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `width`          | `number \| string` | `24`                                                | Width of the icon                                                                        |
| `height`         | `number \| string` | `24`                                                | Height of the icon                                                                       |
| `color`          | `string`           | -                                                   | Color of the icon; wins over `colorClassName`                                            |
| `colorClassName` | `string`           | the Spinner's `color` as a class (`accent-accent`…) | Classes for the icon's color: an `accent-*` class becomes its color                      |
| `className`      | `string`           | -                                                   | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `width` / `height` win |
