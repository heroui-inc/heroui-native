# Skeleton

Displays a loading placeholder with shimmer or pulse animation effects.

## Import

```tsx
import { Skeleton } from 'heroui-native';
```

## Anatomy

The Skeleton component is a simple wrapper that renders a placeholder for content that is loading. It does not have any child components.

```tsx
<Skeleton />
```

## Usage

### Basic Usage

The Skeleton component creates an animated placeholder while content is loading.

```tsx
<Skeleton className="h-20 w-full rounded-lg" />
```

### With Content

Show skeleton while loading, then display content when ready.

```tsx
<Skeleton isLoading={isLoading} className="h-20 rounded-lg">
  <View className="h-20 bg-primary rounded-lg">
    <Text>Loaded Content</Text>
  </View>
</Skeleton>
```

### Animation Variants

Control the animation style with the `variant` prop.

```tsx
<Skeleton variant="shimmer" className="h-20 w-full rounded-lg" />
<Skeleton variant="pulse" className="h-20 w-full rounded-lg" />
<Skeleton variant="none" className="h-20 w-full rounded-lg" />
```

### Customizing Motion

Both variants loop: the shimmer sweeps a highlight across the screen every 1500 ms (`linear`), the pulse fades from half to full opacity and back, 1000 ms each way (`ease-in-out`). The top-level timing of `animation` times one cycle of the active variant's loop:

```tsx
<Skeleton className="h-16 w-full rounded-lg" animation={{ duration: 2000 }} />

<Skeleton
  className="h-16 w-full rounded-lg"
  variant="pulse"
  animation={{ duration: 500 }}
/>
```

The shimmer's highlight is a soft band of translucent white that eases out to both sides. Set your own color with `highlightColor`:

```tsx
<Skeleton
  className="h-16 w-full rounded-lg"
  highlightColor="rgba(59, 130, 246, 0.3)"
/>
```

Or with a class, `classNames.highlight`:

```tsx
<Skeleton
  className="h-16 w-full rounded-lg"
  classNames={{ highlight: 'bg-accent/20' }}
/>
```

To change it for every skeleton, set the `--skeleton-highlight` variable in your theme:

```css
@layer theme {
  :root {
    @variant light {
      --skeleton-highlight: rgba(255, 255, 255, 0.5);
    }

    @variant dark {
      --skeleton-highlight: rgba(255, 255, 255, 0.08);
    }
  }
}
```

A custom theme that doesn't set it gets white at 20%, a middle value for light and dark, so set your own for each.

The pulse fades the skeleton from half its opacity to all of it, and the shimmer runs on a layer inside it. So layout classes (`flex-1`, `absolute`, `self-*`) lay out the skeleton itself, transform classes apply, and an `opacity-80` dims the whole pulse:

```tsx
<Skeleton className="h-16 w-full rounded-lg opacity-80" variant="pulse" />
```

### Shape Variations

Create different skeleton shapes using className for styling.

```tsx
<Skeleton className="h-4 w-full rounded-md" />
<Skeleton className="h-4 w-3/4 rounded-md" />
<Skeleton className="h-4 w-1/2 rounded-md" />
<Skeleton className="size-12 rounded-full" />
```

### Custom Enter/Exit Animations

The skeleton and its content fade as they swap. Pass your own presets in `animation`; they keep their own timing:

```tsx
import { FadeInUp, FadeOut } from 'react-native-reanimated';

<Skeleton
  isLoading={isLoading}
  className="h-20 w-full rounded-lg"
  animation={{ entering: FadeInUp.duration(300), exiting: FadeOut }}
>
  ...
</Skeleton>;
```

`variant="none"` is a static placeholder: no loop and no default fade, so long lists don't pay for either. Presets you pass still apply.

### Disable Animations

```tsx
{
  /* No loop and no fade */
}
<Skeleton animation={false} className="h-20 w-full rounded-lg" />;
```

With Reduce Motion on, skeletons stand still and swap at once. With motion off, the shimmer's highlight is not shown.

## Example

```tsx
import { Avatar, Card, Skeleton } from 'heroui-native';
import { useState } from 'react';
import { Image, Text, View } from 'react-native';

export default function SkeletonExample() {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <Card className="p-4">
      <View className="flex-row items-center gap-3 mb-4">
        <Skeleton isLoading={isLoading} className="h-10 w-10 rounded-full">
          <Avatar size="sm" alt="Avatar">
            <Avatar.Image source={{ uri: 'https://i.pravatar.cc/150?img=4' }} />
            <Avatar.Fallback />
          </Avatar>
        </Skeleton>

        <View className="flex-1 gap-1">
          <Skeleton isLoading={isLoading} className="h-3 w-32 rounded-md">
            <Text className="font-semibold text-foreground">John Doe</Text>
          </Skeleton>
          <Skeleton isLoading={isLoading} className="h-3 w-24 rounded-md">
            <Text className="text-sm text-muted">@johndoe</Text>
          </Skeleton>
        </View>
      </View>

      <Skeleton
        isLoading={isLoading}
        className="h-48 w-full rounded-lg"
        animation={{ duration: 1500 }}
      >
        <View className="h-48 bg-surface-tertiary rounded-lg overflow-hidden">
          <Image
            source={{
              uri: 'https://heroui-assets.nyc3.cdn.digitaloceanspaces.com/backgrounds/cards/car1.jpg',
            }}
            className="h-full w-full"
          />
        </View>
      </Skeleton>
    </Card>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/skeleton.tsx>).

## API Reference

### Skeleton

| prop                    | type                                       | default                | description                                                                                                                                          |
| ----------------------- | ------------------------------------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`              | `React.ReactNode`                          | -                      | Content to show when not loading                                                                                                                     |
| `isLoading`             | `boolean`                                  | `true`                 | Whether the skeleton is currently loading                                                                                                            |
| `variant`               | `'shimmer' \| 'pulse' \| 'none'`           | `'shimmer'`            | Animation variant                                                                                                                                    |
| `animation`             | `SkeletonRootAnimation`                    | -                      | The loop's timing and the swap's presets                                                                                                             |
| `highlightColor`        | `string`                                   | `--skeleton-highlight` | Color of the shimmer's highlight; wins over `classNames.highlight`                                                                                   |
| `classNames`            | `{ highlight?: string; content?: string }` | -                      | `highlight`: the shimmer's highlight, read from its `bg-*` class (`bg-accent/20`). `content`: the view around the children once `isLoading` is false |
| `className`             | `string`                                   | -                      | Classes for the placeholder (shape, color, layout); opacity and transform classes work too. Not applied to the loaded content                        |
| `...Animated.ViewProps` | `AnimatedProps<ViewProps>`                 | -                      | All Reanimated Animated.View props are supported                                                                                                     |

#### SkeletonRootAnimation

- `undefined`: default motion: the variant's loop and a fade as the skeleton and its content swap
- `false`: no loop and no fade
- `"disable-all"`: the same, for every item of a SkeletonGroup
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for one cycle of the loop, plus your own presets for the swap

| prop       | type                              | default                          | description                                                                          |
| ---------- | --------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------ |
| `duration` | `number`                          | `1500` (shimmer), `1000` (pulse) | One cycle of the loop, in ms                                                         |
| `easing`   | `string`                          | `'linear'`, `'ease-in-out'`      | The loop's curve                                                                     |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, 300 ms                 | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, 300 ms                | A timing for the default exit only, or your own preset (it keeps its own timing)     |
