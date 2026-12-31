# Switch

A toggle control that allows users to switch between on and off states.

## Import

```tsx
import { Switch } from 'heroui-native';
```

## Anatomy

```tsx
<Switch>
  <Switch.Thumb>...</Switch.Thumb>
  <Switch.StartContent>...</Switch.StartContent>
  <Switch.EndContent>...</Switch.EndContent>
</Switch>
```

- **Switch**: Main container that handles toggle state and user interaction. Renders default thumb if no children provided. Its states are data attributes (`data-selected`, `data-pressed`, `data-disabled`), so the look of each state is a class; changes between states animate natively.
- **Switch.Background**: Optional theme-aware background container rendered behind the switch content. Mounted automatically while the switch is unselected (selection paints an opaque accent color) when the active theme registers default background content (e.g. `glass`). Replace or remove it via the `background` prop.
- **Switch.Thumb**: Optional sliding thumb. Its travel is derived from the track and thumb sizes, and its distance from the edges is a `start-*` class. Can contain custom content like icons.
- **Switch.StartContent**: Optional content on the leading side of the switch. Typically used for icons or text shown while the switch is on. Positioned absolutely within the switch container.
- **Switch.EndContent**: Optional content on the trailing side of the switch. Typically used for icons or text shown while the switch is off. Positioned absolutely within the switch container.

## Usage

### Basic Usage

The Switch component renders with default thumb if no children provided.

```tsx
<Switch isSelected={isSelected} onSelectedChange={setIsSelected} />
```

### With Custom Thumb

Replace the default thumb with custom content using the Thumb component.

```tsx
<Switch isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Switch.Thumb>...</Switch.Thumb>
</Switch>
```

### With Start and End Content

Add icons or text that appear on each side of the switch.

```tsx
<Switch isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Switch.Thumb />
  <Switch.StartContent>...</Switch.StartContent>
  <Switch.EndContent>...</Switch.EndContent>
</Switch>
```

### With Render Function

Use render functions for dynamic content based on switch state.

```tsx
<Switch isSelected={isSelected} onSelectedChange={setIsSelected}>
  {({ isSelected, isDisabled, isPressed }) => (
    <>
      <Switch.Thumb>
        {({ isSelected }) => (isSelected ? <CheckIcon /> : <XIcon />)}
      </Switch.Thumb>
    </>
  )}
</Switch>
```

### Customizing Motion

Values and timing live in different places: `className` (or `style`) sets what each state looks like, `animation` sets how the switch moves between states.

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

The top-level timing applies to everything the part animates. A property key overrides one of them, and `false` on a property makes that change instant.

```tsx
<Switch animation={{ duration: 300, easing: 'ease-in-out' }}>
  <Switch.Thumb
    animation={{
      duration: 200, // the color
      transform: { duration: 400, bounce: 0.3 }, // the travel, as a spring
    }}
  />
</Switch>
```

#### What Animates

Every visual change animates: colors, opacity, transform, corner radius, outline and shadow. A state class you add animates with no extra prop:

```tsx
<Switch className="border-2 border-transparent data-[selected=true]:border-success">
  <Switch.Thumb className="rounded-[10px] data-[selected=true]:rounded-sm" />
</Switch>
```

The properties each part's states change have tuned timings (see [SwitchRootAnimation](#switchrootanimation) and [SwitchThumbAnimation](#switchthumbanimation)); every other visual property uses `{ duration: 200, easing: 'ease-out' }`. Retime any of them, or turn one off, by name:

```tsx
<Switch animation={{ borderColor: { duration: 400 }, opacity: false }} />
```

Layout properties (`width`, `height`, margins, padding, `borderWidth`) re-lay out the screen on every frame, so they change instantly unless you name them: `animation={{ width: true }}`.

A thumb that gets wider while pressed stays against the edge: the travel follows the width of the current state. Give the width the travel's timing and the outer edge stays pinned while both move:

```tsx
<Switch.Thumb
  className="data-[pressed=true]:w-9"
  animation={{ duration: 250, bounce: 0, width: true }}
/>
```

Give a state's property a starting value in the base class too (`border-transparent` next to `data-[selected=true]:border-success`): a value that appears from nothing has nothing to animate from. Animate a corner radius from an explicit value (`rounded-[10px]`) rather than `rounded-full`: `rounded-full` is 9999px, so the change only becomes visible in its last frame.

Timing classes (`duration-*`, `ease-*`, `delay-*`, `transition-*`) have no effect on the switch's parts; a development warning points to `animation` instead.

### Disable Animations

```tsx
{
  /* Disable all animations including children */
}
<Switch animation="disable-all">
  <Switch.Thumb />
</Switch>;

{
  /* Disable only root animations, thumb can still animate */
}
<Switch animation={false}>
  <Switch.Thumb />
</Switch>;

{
  /* The thumb's color changes instantly, its travel still animates */
}
<Switch>
  <Switch.Thumb animation={{ backgroundColor: false }} />
</Switch>;
```

## Example

```tsx
import { Switch } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

export default function SwitchExample() {
  const [darkMode, setDarkMode] = React.useState(false);

  return (
    <View className="flex-row gap-4">
      <Switch
        isSelected={darkMode}
        onSelectedChange={setDarkMode}
        className="w-[56px] h-[32px] bg-[#172554] data-[selected=true]:bg-[#eab308]"
      >
        <Switch.Thumb
          className="size-[22px] start-1"
          animation={{ transform: { duration: 363, bounce: 0.13 } }}
        />
        <Switch.StartContent className="start-2">
          {darkMode && (
            <Animated.View key="sun" entering={ZoomIn.springify()}>
              <Ionicons name="sunny" size={16} color="#854d0e" />
            </Animated.View>
          )}
        </Switch.StartContent>
        <Switch.EndContent className="end-2">
          {!darkMode && (
            <Animated.View key="moon" entering={ZoomIn.springify()}>
              <Ionicons name="moon" size={16} color="#dbeafe" />
            </Animated.View>
          )}
        </Switch.EndContent>
      </Switch>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/switch.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Switch`, `Switch.Thumb`, `Switch.StartContent` and `Switch.EndContent`:

| Attribute       | `true` when                                             |
| --------------- | ------------------------------------------------------- |
| `data-selected` | The switch is on                                        |
| `data-pressed`  | The switch, or the `ControlField` around it, is pressed |
| `data-disabled` | The switch is disabled                                  |

```tsx
<Switch
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
  className="bg-default data-[selected=true]:bg-success data-[pressed=true]:scale-90"
>
  <Switch.Thumb className="start-1 bg-white data-[selected=true]:bg-black" />
</Switch>
```

### Default state styles

The thumb's distance from the edges is `start-*`: it sits that far from the leading edge when off and from the trailing edge when on. Its travel is computed from the track and thumb sizes of the current state, so `w-16` on the switch, `w-8` on the thumb, or a size that changes by state (`data-[pressed=true]:w-9`) needs no extra classes. Transform classes on the thumb (`data-[pressed=true]:scale-110`) apply on top of the travel.

`Switch.StartContent` and `Switch.EndContent` are animated, so an icon shown on one side is a class: `opacity-0 data-[selected=true]:opacity-100`.

## API Reference

### Switch

| prop                | type                                                                 | default     | description                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode \| ((props: SwitchRenderProps) => React.ReactNode)` | `undefined` | Content to render inside the switch, or a render function                                                                                            |
| `isSelected`        | `boolean`                                                            | `false`     | Whether the switch is currently selected                                                                                                             |
| `isDisabled`        | `boolean`                                                            | `false`     | Whether the switch is disabled and cannot be interacted with                                                                                         |
| `className`         | `string`                                                             | `undefined` | Classes for the track; style states with `data-[selected=true]:`, `data-[pressed=true]:`, `data-[disabled=true]:`                                    |
| `animation`         | `SwitchRootAnimation`                                                | -           | How the root moves between states                                                                                                                    |
| `onSelectedChange`  | `(isSelected: boolean) => void`                                      | -           | Callback fired when the switch selection state changes                                                                                               |
| `background`        | `React.ReactNode`                                                    | -           | Background layer behind the switch content. `undefined` renders the theme-aware default while unselected; custom node replaces it; `null` removes it |
| `...PressableProps` | `PressableProps`                                                     | -           | All React Native Pressable props are supported, including a function `style`                                                                         |

#### SwitchRenderProps

| prop         | type      | description                                                   |
| ------------ | --------- | ------------------------------------------------------------- |
| `isSelected` | `boolean` | Whether the switch is selected                                |
| `isDisabled` | `boolean` | Whether the switch is disabled                                |
| `isPressed`  | `boolean` | Whether the switch, or the ControlField around it, is pressed |

#### SwitchRootAnimation

- `undefined`: default motion
- `false`: root changes apply instantly; the thumb still moves
- `"disable-all"`: no motion for the root and every part inside
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

Tuned timings:

| property          | animates    | default                             |
| ----------------- | ----------- | ----------------------------------- |
| `backgroundColor` | Track color | `{ duration: 175, easing: 'ease' }` |
| `transform`       | Press scale | `{ duration: 150 }`                 |

### Switch.Background

Absolute-fill container rendered behind the switch content. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### Switch.Thumb

| prop           | type                                                                 | default     | description                                                                                         |
| -------------- | -------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode \| ((props: SwitchRenderProps) => React.ReactNode)` | `undefined` | Content to render inside the thumb, or a render function                                            |
| `className`    | `string`                                                             | `undefined` | Classes for the thumb; same data attributes as the root; `start-*` sets the distance from the edges |
| `animation`    | `SwitchThumbAnimation`                                               | -           | How the thumb moves between states                                                                  |
| `...ViewProps` | `ViewProps`                                                          | -           | All standard React Native View props are supported                                                  |

#### SwitchThumbAnimation

- `undefined`: default motion
- `false`: the thumb jumps between positions and colors
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

Tuned timings:

| property          | animates     | default                             |
| ----------------- | ------------ | ----------------------------------- |
| `backgroundColor` | Thumb color  | `{ duration: 175, easing: 'ease' }` |
| `transform`       | Thumb travel | `{ duration: 222, bounce: -0.06 }`  |

### Switch.StartContent

| prop           | type                     | default     | description                                                   |
| -------------- | ------------------------ | ----------- | ------------------------------------------------------------- |
| `children`     | `React.ReactNode`        | `undefined` | Content to render inside the switch content                   |
| `className`    | `string`                 | `undefined` | Classes for the content; carries the switch's data attributes |
| `animation`    | `SwitchContentAnimation` | `undefined` | How the content moves between states                          |
| `...ViewProps` | `ViewProps`              | -           | All standard React Native View props are supported            |

### Switch.EndContent

| prop           | type              | default     | description                                        |
| -------------- | ----------------- | ----------- | -------------------------------------------------- |
| `children`     | `React.ReactNode` | `undefined` | Content to render inside the switch content        |
| `className`    | `string`          | `undefined` | Custom class name for the content element          |
| `...ViewProps` | `ViewProps`       | -           | All standard React Native View props are supported |

## Hooks

### useSwitch

A hook that provides access to the Switch context. This is useful when building custom switch components or when you need to access switch state in child components.

**Returns:**

| Property     | Type      | Description                                                   |
| ------------ | --------- | ------------------------------------------------------------- |
| `isSelected` | `boolean` | Whether the switch is selected                                |
| `isDisabled` | `boolean` | Whether the switch is disabled                                |
| `isPressed`  | `boolean` | Whether the switch, or the ControlField around it, is pressed |

**Example:**

```tsx
import { useSwitch } from 'heroui-native';

function CustomSwitchContent() {
  const { isSelected, isDisabled } = useSwitch();

  return (
    <View>
      <Text>Status: {isSelected ? 'On' : 'Off'}</Text>
      {isDisabled && <Text>Disabled</Text>}
    </View>
  );
}

// Usage
<Switch>
  <CustomSwitchContent />
  <Switch.Thumb />
</Switch>;
```

## Special Notes

### Border Styling

A border on the switch root is taken into account in the thumb's travel, so `border-2` keeps the thumb aligned with both edges. `outline` also works when the border should sit outside the track.

### Combining with Your Own Animations

`style` on the switch and on the thumb accepts your own Reanimated CSS animations (keyframes) and `useAnimatedStyle` results. They run together with the switch's motion as long as they animate different properties. State changes of visual properties animate on their own (see [What Animates](#what-animates)); you don't need `transition*` keys in `style`.

```tsx
// A pulsing border next to the switch's own color transition
<Switch
  style={{
    borderWidth: 2,
    animationName: {
      from: { borderColor: '#f59e0b' },
      to: { borderColor: 'transparent' },
    },
    animationDuration: 700,
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
  }}
/>
```

When you animate the same property as the switch, yours wins:

- `transition*` keys in `style` replace the whole transition from `animation`, defaults included: listing only `backgroundColor` stops the press scale from animating.
- `transform` from `useAnimatedStyle` or keyframes on the switch replaces the press scale. To add a transform on press, use a class instead (`skew-x-0 data-[pressed=true]:skew-x-6`): it merges with the press scale and uses the same timing. To rotate or move the whole switch, animate a parent view.
- `transform` in the thumb's `style` replaces its travel; use transform classes on the thumb instead, which apply on top of it.

### Integration with ControlField

The Switch component integrates seamlessly with ControlField for press state sharing:

```tsx
import { Description, ControlField, Label } from 'heroui-native';

<ControlField isSelected={isSelected} onSelectedChange={setIsSelected}>
  <View className="flex-1">
    <Label>Enable notifications</Label>
    <Description>Receive push notifications</Description>
  </View>
  <ControlField.Indicator />
</ControlField>;
```

When wrapped in ControlField, pressing anywhere on the field presses the switch: it gets `data-pressed`, so its press styles apply, and the whole field is a larger touch target.
