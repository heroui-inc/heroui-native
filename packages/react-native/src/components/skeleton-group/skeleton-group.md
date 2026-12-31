# SkeletonGroup

Sets the loading state and look of every skeleton inside it.

## Import

```tsx
import { Skeleton, SkeletonGroup } from 'heroui-native';
```

## Anatomy

```tsx
<SkeletonGroup>
  <Skeleton />
  <Skeleton.Text />
</SkeletonGroup>
```

- **SkeletonGroup**: Container whose settings apply to every [Skeleton and Skeleton.Text](../skeleton/skeleton.md) inside it, at any depth
- **SkeletonGroup.Item**: The same component as `Skeleton`

## Usage

### Basic Usage

The group's settings reach every skeleton inside it.

```tsx
<SkeletonGroup isLoading={isLoading}>
  <Skeleton className="h-4 w-full rounded-md" />
  <Skeleton className="h-4 w-3/4 rounded-md" />
  <Skeleton className="h-4 w-1/2 rounded-md" />
</SkeletonGroup>
```

### With Container Layout

Use className on the group to control layout of skeleton items.

```tsx
<SkeletonGroup isLoading={isLoading} className="flex-row items-center gap-3">
  <Skeleton className="h-12 w-12 rounded-lg" />
  <View className="flex-1 gap-1.5">
    <Skeleton className="h-4 w-full rounded-md" />
    <Skeleton className="h-3 w-2/3 rounded-md" />
  </View>
</SkeletonGroup>
```

### With isSkeletonOnly for Pure Skeleton Layouts

Skeletons without children render nothing once loaded, but the group and your own layout views stay. Use `isSkeletonOnly` to hide the entire group when `isLoading` is false.

```tsx
<SkeletonGroup
  isLoading={isLoading}
  isSkeletonOnly // Hides entire group when isLoading is false
  className="flex-row items-center gap-3"
>
  <Skeleton className="h-12 w-12 rounded-lg" />
  {/* This View is only for layout, no content */}
  <View className="flex-1 gap-1.5">
    <Skeleton className="h-4 w-full rounded-md" />
    <Skeleton className="h-3 w-2/3 rounded-md" />
  </View>
</SkeletonGroup>
```

### With Animation Variants

Control animation style for all items in the group.

```tsx
<SkeletonGroup isLoading={isLoading} variant="pulse">
  <Skeleton className="h-10 w-10 rounded-full" />
  <Skeleton className="h-4 w-32 rounded-md" />
  <Skeleton className="h-3 w-24 rounded-md" />
</SkeletonGroup>
```

### With Custom Animation Configuration

Time the loop and set the shimmer's highlight for the entire group.

```tsx
<SkeletonGroup
  isLoading={isLoading}
  variant="shimmer"
  animation={{ duration: 2000 }}
  highlightColor="rgba(59, 130, 246, 0.3)"
>
  <Skeleton className="h-16 w-full rounded-lg" />
  <Skeleton className="h-4 w-3/4 rounded-md" />
</SkeletonGroup>
```

### Different Skeletons in One Group

A skeleton's own props win. Its `animation` and `classNames` add to the group's, so it sets only what differs:

```tsx
<SkeletonGroup variant="pulse" animation={{ duration: 800 }}>
  <Skeleton className="h-6 w-full rounded-lg" />
  <Skeleton className="h-6 w-full rounded-lg" animation={{ delay: 150 }} />
  <Skeleton className="h-6 w-full rounded-lg" animation={{ delay: 300 }} />
</SkeletonGroup>
```

### With Enter/Exit Animations

`entering` and `exiting` animate the group itself as it appears or disappears. For the swap of each skeleton and its content, use `animation={{ entering, exiting }}`.

```tsx
<SkeletonGroup
  entering={FadeInLeft}
  exiting={FadeOutRight}
  isLoading={isLoading}
  className="w-full gap-2"
>
  <Skeleton className="h-4 w-full rounded-md" />
  <Skeleton className="h-4 w-3/4 rounded-md" />
</SkeletonGroup>
```

## Example

```tsx
import { Avatar, Card, Skeleton, SkeletonGroup } from 'heroui-native';
import { useState } from 'react';
import { Image, View } from 'react-native';

export default function SkeletonGroupExample() {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <SkeletonGroup isLoading={isLoading}>
      <Card className="p-4">
        <Card.Header>
          <View className="flex-row items-center gap-3 mb-4">
            <Skeleton className="h-10 w-10 rounded-full">
              <Avatar size="sm" alt="Avatar">
                <Avatar.Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=4' }}
                />
                <Avatar.Fallback />
              </Avatar>
            </Skeleton>

            <View className="flex-1">
              <Skeleton.Text
                className="text-base font-semibold text-foreground"
                classNames={{ line: 'w-32' }}
              >
                John Doe
              </Skeleton.Text>
              <Skeleton.Text
                className="text-sm text-muted"
                classNames={{ line: 'w-24' }}
              >
                @johndoe
              </Skeleton.Text>
            </View>
          </View>

          <Skeleton.Text lines={3} className="mb-4 text-base text-foreground">
            This is the text of the post. It is long enough to take a few lines,
            and each of them had its own bar while it was loading.
          </Skeleton.Text>
        </Card.Header>

        <Skeleton className="h-48 w-full rounded-lg">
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
    </SkeletonGroup>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/skeleton.tsx>).

## API Reference

### SkeletonGroup

| prop                    | type                                       | default     | description                                                                                     |
| ----------------------- | ------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------- |
| `children`              | `React.ReactNode`                          | -           | Skeletons, and any layout around them                                                           |
| `isLoading`             | `boolean`                                  | -           | Whether the skeletons are loading. Without it, each skeleton decides: by its `data`, or loading |
| `isSkeletonOnly`        | `boolean`                                  | `false`     | Hides the entire group when `isLoading` is false (for skeleton-only layouts)                    |
| `variant`               | `'shimmer' \| 'pulse' \| 'none'`           | `'shimmer'` | Animation variant of the skeletons                                                              |
| `animation`             | `SkeletonRootAnimation`                    | -           | The loop's timing and the swap's presets of the skeletons                                       |
| `highlightColor`        | `string`                                   | -           | Color of the shimmer's highlight                                                                |
| `classNames`            | `{ highlight?: string; content?: string }` | -           | Classes for the inner layers of the skeletons                                                   |
| `className`             | `string`                                   | -           | Classes for the group's container                                                               |
| `...Animated.ViewProps` | `AnimatedProps<ViewProps>`                 | -           | All Reanimated Animated.View props are supported, on the group's container                      |

#### SkeletonRootAnimation

The same as [Skeleton's](../skeleton/skeleton.md#skeletonrootanimation): `false` or `"disable-all"` stops every skeleton's loop and fade; an object times one cycle of the loop (`duration`, `easing` or `bounce`, `delay`) and takes your own `entering` / `exiting` presets.

### SkeletonGroup.Item

The same component as [Skeleton](../skeleton/skeleton.md#skeleton-1), with the same props.

## Special Notes

### Inheritance

Every Skeleton and Skeleton.Text reads the nearest group's `isLoading`, `variant`, `animation`, `highlightColor` and `classNames`:

- Its own value wins; `undefined` counts as not set.
- `animation` objects merge field by field. `false` and `"disable-all"` replace.
- `classNames` merge per slot. A skeleton's own `classNames.highlight` wins over the group's `highlightColor`.
- A group inside a group follows the outer one the same way, so one group around a screen can set the variant for all of it.

### Accessibility

While `isLoading` is true the container is marked as busy, and screen readers skip the placeholders inside it.
