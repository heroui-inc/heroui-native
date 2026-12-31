# Skeleton

Displays a loading placeholder with shimmer or pulse animation effects.

## Import

```tsx
import { Skeleton } from 'heroui-native';
```

## Anatomy

```tsx
<Skeleton>...</Skeleton>
<Skeleton.Text>...</Skeleton.Text>
```

- **Skeleton**: A placeholder that is replaced by its children once they are loaded
- **Skeleton.Text**: Text that shows a bar per line while it loads, sized by the text's own classes

Inside a [SkeletonGroup](../skeleton-group/skeleton-group.md) both follow the group's settings.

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

Without children, nothing is rendered once loaded.

### Text

`Skeleton.Text` takes the font size and line height from its classes, so nothing moves as the text arrives. `lines` is how many lines to draw; with more than one, the last is shorter.

```tsx
<Skeleton.Text
  isLoading={isLoading}
  lines={3}
  className="text-base text-foreground"
>
  {post?.text}
</Skeleton.Text>
```

A bar fills the available width. Set its width, color or shape with `classNames.line`; in a row, give it a width, or it takes all of the row:

```tsx
<View className="flex-row justify-between">
  <Text>Plan</Text>
  <Skeleton.Text
    isLoading={isLoading}
    className="text-sm text-muted"
    classNames={{ line: 'w-20' }}
  >
    {account?.plan}
  </Skeleton.Text>
</View>
```

### With Data

Pass the data itself instead of `isLoading`: the skeleton shows while it is `undefined` or `null`. A function as children gets the data and runs only when there is some, so it needs no `?.`:

```tsx
<Skeleton data={post} className="h-44 w-full rounded-2xl">
  {(post) => <Image source={{ uri: post.image }} className="h-44 w-full" />}
</Skeleton>

<Skeleton.Text data={post} className="text-base text-foreground">
  {(post) => post.title}
</Skeleton.Text>
```

An explicit `isLoading`, on the skeleton or its group, still wins. With `isLoading={false}` and no data (a failed request), nothing is rendered.

### Content While Loading

`placeholder` is shown on the skeleton while it loads. Lay it out with `className`:

```tsx
<Skeleton
  isLoading={isLoading}
  className="h-40 w-full items-center justify-center rounded-3xl"
  placeholder={<ImageIcon />}
>
  ...
</Skeleton>
```

`keepMounted` mounts the children while loading too, hidden and at the size of the skeleton, for content that has to be mounted to load:

```tsx
<Skeleton keepMounted isLoading={isLoading} className="h-48 w-full rounded-3xl">
  <Image
    source={source}
    className="h-48 w-full rounded-3xl"
    onLoad={() => setIsLoading(false)}
  />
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

Both variants loop: the shimmer sweeps a highlight across the window every 1500 ms (`linear`), the pulse fades from half to full opacity and back, 1000 ms each way (`ease-in-out`). The top-level timing of `animation` times one cycle of the active variant's loop:

```tsx
<Skeleton className="h-16 w-full rounded-lg" animation={{ duration: 2000 }} />

<Skeleton
  className="h-16 w-full rounded-lg"
  variant="pulse"
  animation={{ duration: 500 }}
/>
```

All shimmers on the screen show parts of one highlight: it crosses the window at one speed, whatever the size and place of each skeleton, and skeletons that appear later join it. Skeletons with another `duration` or `easing` have a sweep of their own, and `delay` runs a skeleton that much behind the others.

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

### Accessibility

Screen readers skip placeholders and what is hidden under them. To announce one, make it accessible: `accessible accessibilityLabel="Loading"`. A [SkeletonGroup](../skeleton-group/skeleton-group.md) marks its container as busy while it loads.

## Example

```tsx
import { Avatar, Card, Skeleton } from 'heroui-native';
import { useState } from 'react';
import { Image, View } from 'react-native';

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

        <View className="flex-1">
          <Skeleton.Text
            isLoading={isLoading}
            className="text-base font-semibold text-foreground"
            classNames={{ line: 'w-32' }}
          >
            John Doe
          </Skeleton.Text>
          <Skeleton.Text
            isLoading={isLoading}
            className="text-sm text-muted"
            classNames={{ line: 'w-24' }}
          >
            @johndoe
          </Skeleton.Text>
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

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/skeleton.tsx>).

## API Reference

### Skeleton

| prop                    | type                                                     | default                                  | description                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`              | `ReactNode \| ((data: NonNullable<TData>) => ReactNode)` | -                                        | Content to show once loaded. A function gets `data`, and runs only when there is some                                                                                     |
| `data`                  | `TData`                                                  | -                                        | The data the content needs: loading while it is `undefined` or `null`, unless `isLoading` is set                                                                          |
| `isLoading`             | `boolean`                                                | group's, or `data` is missing, or `true` | Whether the skeleton is currently loading                                                                                                                                 |
| `placeholder`           | `ReactNode`                                              | -                                        | Shown on the skeleton while it loads                                                                                                                                      |
| `keepMounted`           | `boolean`                                                | `false`                                  | Mounts the children while loading too, hidden. They fade in without mounting, so `entering` takes a timing, not a preset                                                  |
| `variant`               | `'shimmer' \| 'pulse' \| 'none'`                         | group's, or `'shimmer'`                  | Animation variant                                                                                                                                                         |
| `animation`             | `SkeletonRootAnimation`                                  | -                                        | The loop's timing and the swap's presets. Adds to the group's                                                                                                             |
| `highlightColor`        | `string`                                                 | `--skeleton-highlight`                   | Color of the shimmer's highlight; wins over `classNames.highlight`                                                                                                        |
| `classNames`            | `{ highlight?: string; content?: string }`               | -                                        | `highlight`: the shimmer's highlight, read from its `bg-*` class (`bg-accent/20`). `content`: the view around the children once `isLoading` is false. Adds to the group's |
| `className`             | `string`                                                 | -                                        | Classes for the placeholder (shape, color, layout); opacity and transform classes work too. Not applied to the loaded content                                             |
| `...Animated.ViewProps` | `AnimatedProps<ViewProps>`                               | -                                        | All Reanimated Animated.View props are supported, on the placeholder                                                                                                      |

### Skeleton.Text

`isLoading`, `data`, `variant`, `animation` and `highlightColor` are the same as Skeleton's.

| prop           | type                                                     | default | description                                                                           |
| -------------- | -------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `children`     | `ReactNode \| ((data: NonNullable<TData>) => ReactNode)` | -       | The text to show once loaded                                                          |
| `lines`        | `number`                                                 | `1`     | How many lines to draw while loading. Longer or shorter text still changes the height |
| `className`    | `string`                                                 | -       | Classes for the text, and for the size and place of its lines                         |
| `classNames`   | `{ line?: string; highlight?: string }`                  | -       | `line`: each line's bar (`w-32`). `highlight`: the shimmer's highlight                |
| `...TextProps` | `AnimatedProps<TextProps>`                               | -       | All Text props are supported, on the loaded text                                      |

#### SkeletonRootAnimation

- `undefined`: default motion: the variant's loop and a fade as the skeleton and its content swap
- `false`: no loop and no fade
- `"disable-all"`: the same, for every skeleton in a SkeletonGroup
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for one cycle of the loop, plus your own presets for the swap

| prop       | type                              | default                          | description                                                                          |
| ---------- | --------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------ |
| `duration` | `number`                          | `1500` (shimmer), `1000` (pulse) | One cycle of the loop, in ms                                                         |
| `easing`   | `string`                          | `'linear'`, `'ease-in-out'`      | The loop's curve                                                                     |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, 300 ms                 | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, 300 ms                | A timing for the default exit only, or your own preset (it keeps its own timing)     |
