# Radio

An individual radio option that indicates a single selection from a set of choices.

## Import

```tsx
import { Radio } from 'heroui-native';
```

## Anatomy

```tsx
<Radio>
  <Radio.Indicator>
    <Radio.IndicatorThumb />
  </Radio.Indicator>
</Radio>
```

- **Radio**: Main container that handles selection state and user interaction. Operates in two modes: standalone with `isSelected`/`onSelectedChange`, or inside a `RadioGroup.Item` where it automatically derives state from the group context. Renders a default indicator if no children are provided. Supports render function children to access state (`isSelected`, `isDisabled`, `isInvalid`).
- **Radio.Indicator**: Optional container for the radio circle. Renders default thumb if no children are provided. Its selected and invalid colors fade between states.
- **Radio.IndicatorBackground**: Optional theme-aware background container rendered behind the indicator content. Mounted automatically for the `secondary` variant while unselected and not invalid, when the active theme registers default background content (e.g. `glass`). Replace or remove it via the `background` prop on `Radio.Indicator`.
- **Radio.IndicatorThumb**: Optional inner circle that appears and shrinks into place when selected. Can be replaced with custom content.

## Usage

### Basic Usage

The Radio component renders with a default indicator and thumb if no children are provided. Inside a surface such as a Card, set `variant="secondary"` on the Radio or its RadioGroup.

```tsx
<Radio isSelected={isSelected} onSelectedChange={setIsSelected} />
```

### Inside RadioGroup

When used inside a `RadioGroup.Item`, the Radio automatically derives its state from the group context.

```tsx
<RadioGroup value={value} onValueChange={setValue}>
  <RadioGroup.Item value="option1">
    <Label>Option 1</Label>
    <Radio />
  </RadioGroup.Item>
  <RadioGroup.Item value="option2">
    <Label>Option 2</Label>
    <Radio />
  </RadioGroup.Item>
</RadioGroup>
```

### Custom Indicator Styling

Customize the indicator and thumb appearance using className props on compound parts.

```tsx
<Radio>
  <Radio.Indicator className="size-8 bg-red-500 border-red-400">
    <Radio.IndicatorThumb className="size-3.5 bg-red-100" />
  </Radio.Indicator>
</Radio>
```

### With ControlField

Wrap the Radio inside a `ControlField.Indicator` to create a tappable field row with label and description. The `ControlField` manages the selection state and passes it down to the Radio automatically.

```tsx
<ControlField isSelected={isSelected} onSelectedChange={setIsSelected}>
  <View className="flex-1">
    <Label>Enable notifications</Label>
    <Description>Receive alerts for important updates</Description>
  </View>
  <ControlField.Indicator variant="radio" />
</ControlField>
```

### Custom Indicator Content

Replace the default thumb with custom content inside the indicator.

```tsx
<RadioGroup.Item value="email">
  {({ isSelected }) => (
    <>
      <Radio>
        <Radio.Indicator>{isSelected && <CustomIcon />}</Radio.Indicator>
      </Radio>
      <Label>Email Notifications</Label>
    </>
  )}
</RadioGroup.Item>
```

### Render Function Children

Use a render function on the Radio root to access selection state for conditional styling.

```tsx
<RadioGroup.Item value="item1">
  {({ isSelected }) => (
    <View className={cn('p-3 rounded-2xl', isSelected && 'bg-surface')}>
      <Radio>
        <Radio.Indicator
          className={cn(!isSelected && 'border border-muted/10')}
        />
      </Radio>
      <Label>Item Label</Label>
    </View>
  )}
</RadioGroup.Item>
```

### Customizing Motion

Values and timing live in different places: `className` (or `style`) sets what each state looks like, `animation` sets how each part moves between states.

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

The top-level timing applies to everything the part animates. A property key overrides one of them, and `false` on a property makes that change instant.

```tsx
<Radio isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Radio.Indicator animation={{ backgroundColor: { duration: 400 } }}>
    <Radio.IndicatorThumb
      animation={{
        transform: { duration: 400, bounce: 0.4 }, // a bouncy scale in
        opacity: { duration: 200 }, // fade in instead of appearing at once
      }}
    />
  </Radio.Indicator>
</Radio>
```

Every visual change animates: colors, opacity, transform, corner radius and shadow, so a state class you add (`data-[invalid=true]:border-warning`) animates with no extra prop. Layout properties (`width`, `height`, margins, `borderWidth`) don't, because they move the views around the radio on every frame: `className="size-6 data-[selected=true]:size-8"` jumps. Name them to animate them: `animation={{ width: true, height: true }}`.

Timing classes (`duration-*`, `ease-*`, `delay-*`, `transition-*`) have no effect on the radio's parts; a development warning points to `animation` instead.

### Disable Animations

```tsx
{
  /* Disable all animations, including the indicator and its thumb */
}
<Radio
  animation="disable-all"
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
/>;

{
  /* Disable only the thumb; the indicator's colors still fade */
}
<Radio isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Radio.Indicator>
    <Radio.IndicatorThumb animation={false} />
  </Radio.Indicator>
</Radio>;
```

### Combining with Your Own Animations

`style` on every part is the raw override: it wins over className and over the radio's own motion. It accepts your own Reanimated CSS animations (keyframes) and `useAnimatedStyle` results.

- A `useAnimatedStyle` result takes over the properties it animates: the part stops transitioning them, with no `animation` prop. Plain values in `style` keep the part's timing.
- `transition*` keys in `style` replace the whole transition from `animation`, defaults included.

## Example

```tsx
import {
  cn,
  Description,
  Label,
  Radio,
  RadioGroup,
  Separator,
  Surface,
} from 'heroui-native';
import React from 'react';
import { View, Text } from 'react-native';

export default function RadioExample() {
  const [priority, setPriority] = React.useState('medium');

  return (
    <Surface className="w-full gap-6">
      <View>
        <Text className="text-foreground font-semibold text-base">
          Priority Level
        </Text>
        <Text className="text-muted text-sm">
          Set the priority for this task
        </Text>
      </View>
      <RadioGroup
        value={priority}
        onValueChange={setPriority}
        variant="secondary"
      >
        <RadioGroup.Item value="high">
          <View className="flex-1">
            <Label>High Priority</Label>
            <Description>Urgent - requires immediate attention</Description>
          </View>
          <Radio>
            <Radio.Indicator className="size-8 data-[selected=true]:bg-red-500 data-[selected=true]:border-red-400">
              <Radio.IndicatorThumb className="size-3.5 bg-red-100" />
            </Radio.Indicator>
          </Radio>
        </RadioGroup.Item>

        <Separator />

        <RadioGroup.Item value="medium">
          <View className="flex-1">
            <Label>Medium Priority</Label>
            <Description>Important - complete within this week</Description>
          </View>
          <Radio>
            <Radio.Indicator className="size-8 data-[selected=true]:bg-amber-500 data-[selected=true]:border-amber-400">
              <Radio.IndicatorThumb className="size-3.5 bg-amber-100" />
            </Radio.Indicator>
          </Radio>
        </RadioGroup.Item>

        <Separator />

        <RadioGroup.Item value="low">
          <View className="flex-1">
            <Label>Low Priority</Label>
            <Description>Standard - complete when possible</Description>
          </View>
          <Radio>
            <Radio.Indicator className="size-8 data-[selected=true]:bg-emerald-500 data-[selected=true]:border-emerald-400">
              <Radio.IndicatorThumb className="size-3.5 bg-emerald-100" />
            </Radio.Indicator>
          </Radio>
        </RadioGroup.Item>
      </RadioGroup>
    </Surface>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/radio-group.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Radio`, `Radio.Indicator` and `Radio.IndicatorThumb`:

| Attribute       | `true` when                                                                 |
| --------------- | --------------------------------------------------------------------------- |
| `data-selected` | The radio is selected                                                       |
| `data-pressed`  | The radio, or the `ControlField` or `RadioGroup.Item` around it, is pressed |
| `data-disabled` | The radio is disabled                                                       |
| `data-invalid`  | The radio is invalid                                                        |

```tsx
<Radio className="data-[pressed=true]:scale-95">
  <Radio.Indicator className="size-8 data-[selected=true]:bg-success data-[selected=true]:border-success">
    <Radio.IndicatorThumb className="size-3.5" />
  </Radio.Indicator>
</Radio>
```

### Default state styles

The thumb is hidden and larger while unselected (`opacity-0 scale-150`) and shrinks into place when selected (`opacity-100 scale-100`). Its opacity changes at once; give it a timing to fade it. Override either state, e.g. `scale-50` on the thumb to grow it in instead. Keep the same transform functions in both states (`scale-*`), or the change jumps instead of animating.

## API Reference

### Radio

| prop                | type                                                                | default     | description                                                               |
| ------------------- | ------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| `children`          | `React.ReactNode \| ((props: RadioRenderProps) => React.ReactNode)` | `undefined` | Child elements or render function to customize the radio                  |
| `variant`           | `'primary' \| 'secondary'`                                          | `'primary'` | Variant style for the radio                                               |
| `isSelected`        | `boolean`                                                           | `undefined` | Whether the radio is currently selected                                   |
| `isDisabled`        | `boolean`                                                           | `undefined` | Whether the radio is disabled and cannot be interacted with               |
| `isInvalid`         | `boolean`                                                           | `false`     | Whether the radio is invalid (shows danger color)                         |
| `className`         | `string`                                                            | `undefined` | Classes for the radio; states are data attributes                         |
| `style`             | `MotionPressableStyle`                                              | `undefined` | Raw override: wins over className and the radio's own motion              |
| `animation`         | `RadioRootAnimation`                                                | -           | How the radio moves between states                                        |
| `hitSlop`           | `number`                                                            | `6`         | Hit slop for the pressable area                                           |
| `onSelectedChange`  | `(isSelected: boolean) => void`                                     | `undefined` | Callback fired when the radio selection state changes                     |
| `...PressableProps` | `PressableProps`                                                    | -           | All standard React Native Pressable props are supported (except disabled) |

#### RadioRenderProps

| prop         | type      | description                                                  |
| ------------ | --------- | ------------------------------------------------------------ |
| `isSelected` | `boolean` | Whether the radio is selected                                |
| `isDisabled` | `boolean` | Whether the radio is disabled                                |
| `isInvalid`  | `boolean` | Whether the radio is invalid                                 |
| `isPressed`  | `boolean` | Whether the radio, or the ControlField around it, is pressed |

#### RadioRootAnimation

- `undefined`: default motion
- `false`: root changes apply instantly; the indicator and thumb still animate
- `"disable-all"`: no motion for the root and every part inside
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. The root has no motion of its own by default: it animates the state classes you add on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

### Radio.Indicator

| prop           | type                      | default     | description                                                                                                                                                                                         |
| -------------- | ------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`         | `undefined` | Content for the radio indicator                                                                                                                                                                     |
| `className`    | `string`                  | `undefined` | Classes for the indicator; same data attributes as the radio                                                                                                                                        |
| `style`        | `MotionStyle`             | `undefined` | Raw override: wins over className and the indicator's own motion                                                                                                                                    |
| `animation`    | `RadioIndicatorAnimation` | -           | How the indicator moves between states                                                                                                                                                              |
| `background`   | `React.ReactNode`         | -           | Background layer behind the indicator content. `undefined` renders the theme-aware default for the `secondary` variant while unselected and not invalid; custom node replaces it; `null` removes it |
| `...ViewProps` | `ViewProps`               | -           | All standard View props are supported                                                                                                                                                               |

#### RadioIndicatorAnimation

- `undefined`: default motion: the selected and invalid colors fade on `{ duration: 200, easing: 'ease-out' }`
- `false`: the indicator changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings

### Radio.IndicatorBackground

Absolute-fill container rendered behind the indicator content. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### Radio.IndicatorThumb

| prop           | type                           | default     | description                                                  |
| -------------- | ------------------------------ | ----------- | ------------------------------------------------------------ |
| `className`    | `string`                       | `undefined` | Classes for the thumb; same data attributes as the radio     |
| `style`        | `MotionStyle`                  | `undefined` | Raw override: wins over className and the thumb's own motion |
| `animation`    | `RadioIndicatorThumbAnimation` | -           | How the thumb moves between states                           |
| `...ViewProps` | `ViewProps`                    | -           | All standard View props are supported                        |

#### RadioIndicatorThumbAnimation

- `undefined`: default motion
- `false`: the thumb appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`.

Tuned timings:

| property    | animates                       | default                                     |
| ----------- | ------------------------------ | ------------------------------------------- |
| `transform` | Scale into place when selected | `{ duration: 250, easing: 'ease-out' }`     |
| `opacity`   | Appearing and disappearing     | `false` (at once); pass a timing to fade it |

## Hooks

### useRadio

Hook to access radio context values within custom components or compound components.

```tsx
import { useRadio } from 'heroui-native';

const CustomIndicator = () => {
  const { isSelected, isDisabled, isInvalid, variant } = useRadio();
};
```

**Returns:** `UseRadioReturn`

| property           | type                                           | description                                                 |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------------- |
| `isSelected`       | `boolean \| undefined`                         | Whether the radio is currently selected                     |
| `onSelectedChange` | `((isSelected: boolean) => void) \| undefined` | Callback function to change the radio selection state       |
| `isDisabled`       | `boolean`                                      | Whether the radio is disabled and cannot be interacted with |
| `isInvalid`        | `boolean`                                      | Whether the radio is invalid (shows danger color)           |
| `variant`          | `'primary' \| 'secondary' \| undefined`        | Current variant style of the radio                          |
| `nativeID`         | `string \| undefined`                          | Native ID for the radio element                             |

**Note:** This hook must be used within a `Radio` component. It will throw an error if called outside of the radio context.
