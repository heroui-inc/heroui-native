# Checkbox

A selectable control that allows users to toggle between checked and unchecked states.

## Import

```tsx
import { Checkbox } from 'heroui-native';
```

## Anatomy

```tsx
<Checkbox>
  <Checkbox.Indicator>...</Checkbox.Indicator>
</Checkbox>
```

- **Checkbox**: Main container that handles selection state and user interaction. Renders default indicator with animated checkmark if no children provided. Shrinks slightly while pressed. Supports render function children to access state (`isSelected`, `isInvalid`, `isDisabled`, `isPressed`).
- **Checkbox.Background**: Optional theme-aware background container rendered behind the checkbox content. Mounted automatically for the `secondary` variant while not invalid, when the active theme registers default background content (e.g. `glass`). Replace or remove it via the `background` prop.
- **Checkbox.Indicator**: Optional checkmark container that fades, slides, scales and squares its corners when selected. Renders the default check icon, whose stroke draws in, if no children provided. Supports render function children to access state.

## Usage

### Basic Usage

The Checkbox component renders with a default animated indicator if no children are provided. Inside a surface such as a Card, set `variant="secondary"`.

```tsx
<Checkbox isSelected={isSelected} onSelectedChange={setIsSelected} />
```

### With Custom Indicator

Use a render function in the Indicator to show/hide custom icons based on state.

```tsx
<Checkbox isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Checkbox.Indicator>
    {({ isSelected }) => (isSelected ? <CheckIcon /> : null)}
  </Checkbox.Indicator>
</Checkbox>
```

### Invalid State

Show validation errors with the `isInvalid` prop, which applies danger color styling.

```tsx
<Checkbox
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
  isInvalid={hasError}
/>
```

### Customizing Motion

Values and timing live in different places: `className` (or `style`) sets what each state looks like, `animation` sets how the checkbox moves between states.

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

The top-level timing applies to everything the part animates. A property key overrides one of them, and `false` on a property makes that change instant. On the indicator, `check` times the default icon's stroke: it draws in after a 100 ms delay and erases at once; your `check` timing applies to both, its delay to the draw only.

```tsx
<Checkbox
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
  animation={{ transform: { duration: 300, bounce: 0.4 } }} // the press
>
  <Checkbox.Indicator
    animation={{
      transform: { duration: 400, bounce: 0.3 }, // the slide and scale in
      check: { duration: 350 }, // a slower stroke
    }}
  />
</Checkbox>
```

Every visual change animates: colors, opacity, transform, corner radius and shadow, so a state class you add (`data-[invalid=true]:border-warning`) animates with no extra prop. Layout properties (`width`, `height`, margins, `borderWidth`) change instantly unless you name them: `animation={{ width: true }}`.

Timing classes (`duration-*`, `ease-*`, `delay-*`, `transition-*`) have no effect on the checkbox's parts; a development warning points to `animation` instead.

### Disable Animations

```tsx
{
  /* Disable all animations including the indicator and its check */
}
<Checkbox
  animation="disable-all"
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
/>;

{
  /* Disable only the press; the indicator still animates */
}
<Checkbox
  animation={false}
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
/>;

{
  /* Disable only the indicator and its check */
}
<Checkbox isSelected={isSelected} onSelectedChange={setIsSelected}>
  <Checkbox.Indicator animation={false} />
</Checkbox>;
```

### Combining with Your Own Animations

`style` on the checkbox and on the indicator is the raw override: it wins over className and over the checkbox's own motion. It accepts your own Reanimated CSS animations (keyframes) and `useAnimatedStyle` results.

- A `useAnimatedStyle` result takes over the properties it animates: the checkbox stops transitioning them, with no `animation` prop. Plain values in `style` keep the checkbox's timing.
- `transition*` keys in `style` replace the whole transition from `animation`, defaults included.
- The default check icon's stroke is not a style: to change how the check looks, pass your own children to `Checkbox.Indicator`.

## Example

```tsx
import {
  Checkbox,
  Description,
  ControlField,
  Label,
  Separator,
  Surface,
} from 'heroui-native';
import React from 'react';
import { View, Text } from 'react-native';

interface CheckboxFieldProps {
  isSelected: boolean;
  onSelectedChange: (value: boolean) => void;
  title: string;
  description: string;
}

const CheckboxField: React.FC<CheckboxFieldProps> = ({
  isSelected,
  onSelectedChange,
  title,
  description,
}) => {
  return (
    <ControlField isSelected={isSelected} onSelectedChange={onSelectedChange}>
      <ControlField.Indicator>
        <Checkbox variant="secondary" className="mt-0.5" />
      </ControlField.Indicator>
      <View className="flex-1">
        <Label className="text-lg">{title}</Label>
        <Description className="text-base">{description}</Description>
      </View>
    </ControlField>
  );
};

export default function BasicUsage() {
  const [fields, setFields] = React.useState({
    newsletter: true,
    marketing: false,
    terms: false,
  });

  const fieldConfigs: Record<
    keyof typeof fields,
    { title: string; description: string }
  > = {
    newsletter: {
      title: 'Subscribe to newsletter',
      description: 'Get weekly updates about new features and tips',
    },
    marketing: {
      title: 'Marketing communications',
      description: 'Receive promotional emails and special offers',
    },
    terms: {
      title: 'Accept terms and conditions',
      description: 'Agree to our Terms of Service and Privacy Policy',
    },
  };

  const handleFieldChange = (key: keyof typeof fields) => (value: boolean) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const fieldKeys = Object.keys(fields) as Array<keyof typeof fields>;

  return (
    <View className="flex-1 items-center justify-center px-5">
      <Surface className="py-5 w-full">
        {fieldKeys.map((key, index) => (
          <React.Fragment key={key}>
            {index > 0 && <Separator className="my-4" />}
            <CheckboxField
              isSelected={fields[key]}
              onSelectedChange={handleFieldChange(key)}
              title={fieldConfigs[key].title}
              description={fieldConfigs[key].description}
            />
          </React.Fragment>
        ))}
      </Surface>
    </View>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/checkbox.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

On `Checkbox`, `Checkbox.Indicator` and the default check icon:

| Attribute       | `true` when                                                                       |
| --------------- | --------------------------------------------------------------------------------- |
| `data-selected` | The checkbox is checked                                                           |
| `data-pressed`  | The checkbox, or the `ControlField` or `CheckboxGroup.Item` around it, is pressed |
| `data-disabled` | The checkbox is disabled                                                          |
| `data-invalid`  | The checkbox is invalid                                                           |

```tsx
<Checkbox
  isSelected={isSelected}
  onSelectedChange={setIsSelected}
  className="rounded-full data-[pressed=true]:scale-90"
>
  <Checkbox.Indicator className="rounded-full data-[selected=true]:bg-success data-[invalid=true]:bg-danger" />
</Checkbox>
```

### Default state styles

The indicator is hidden while unselected and slides in when selected: `opacity-0 rounded-[8px] -translate-x-1 scale-80` at rest, `opacity-100 rounded-none translate-x-0 scale-100` when selected. Override any of them on either state, e.g. `translate-x-0` turns the slide off. Keep the same transform functions in both states (`translate-x-*` and `scale-*`), or the change jumps instead of animating.

## API Reference

### Checkbox

| prop                | type                                                                   | default     | description                                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `React.ReactNode \| ((props: CheckboxRenderProps) => React.ReactNode)` | `undefined` | Child elements or render function to customize the checkbox                                                                                                                         |
| `isSelected`        | `boolean`                                                              | `undefined` | Whether the checkbox is currently selected                                                                                                                                          |
| `onSelectedChange`  | `(isSelected: boolean) => void`                                        | `undefined` | Callback fired when the checkbox selection state changes                                                                                                                            |
| `isDisabled`        | `boolean`                                                              | `false`     | Whether the checkbox is disabled and cannot be interacted with                                                                                                                      |
| `isInvalid`         | `boolean`                                                              | `false`     | Whether the checkbox is invalid (shows danger color)                                                                                                                                |
| `variant`           | `'primary' \| 'secondary'`                                             | `'primary'` | Variant style for the checkbox                                                                                                                                                      |
| `hitSlop`           | `number`                                                               | `6`         | Hit slop for the pressable area                                                                                                                                                     |
| `animation`         | `CheckboxRootAnimation`                                                | -           | How the checkbox moves between states                                                                                                                                               |
| `className`         | `string`                                                               | `undefined` | Additional CSS classes to apply                                                                                                                                                     |
| `background`        | `React.ReactNode`                                                      | -           | Background layer behind the checkbox content. `undefined` renders the theme-aware default for the `secondary` variant while not invalid; custom node replaces it; `null` removes it |
| `...PressableProps` | `PressableProps`                                                       | -           | All standard React Native Pressable props are supported (except disabled)                                                                                                           |

#### CheckboxRenderProps

| prop         | type      | description                                                     |
| ------------ | --------- | --------------------------------------------------------------- |
| `isSelected` | `boolean` | Whether the checkbox is selected                                |
| `isInvalid`  | `boolean` | Whether the checkbox is invalid                                 |
| `isDisabled` | `boolean` | Whether the checkbox is disabled                                |
| `isPressed`  | `boolean` | Whether the checkbox, or the ControlField around it, is pressed |

#### CheckboxRootAnimation

- `undefined`: default motion
- `false`: root changes apply instantly; the indicator still animates
- `"disable-all"`: no motion for the root and every part inside
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

Tuned timings:

| property    | animates    | default             |
| ----------- | ----------- | ------------------- |
| `transform` | Press scale | `{ duration: 150 }` |

### Checkbox.Background

Absolute-fill container rendered behind the checkbox content. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### Checkbox.Indicator

| prop           | type                                                                   | default     | description                                                 |
| -------------- | ---------------------------------------------------------------------- | ----------- | ----------------------------------------------------------- |
| `children`     | `React.ReactNode \| ((props: CheckboxRenderProps) => React.ReactNode)` | `undefined` | Content or render function for the checkbox indicator       |
| `className`    | `string`                                                               | `undefined` | Additional CSS classes for the indicator                    |
| `iconProps`    | `CheckboxIndicatorIconProps`                                           | `undefined` | Custom props for the default animated check icon            |
| `animation`    | `CheckboxIndicatorAnimation`                                           | -           | How the indicator moves between states                      |
| `...ViewProps` | `ViewProps`                                                            | -           | All standard React Native Animated View props are supported |

#### CheckboxIndicatorIconProps

Props for customizing the default animated check icon. Its timing is `check` in the indicator's `animation`.

| prop             | type     | description                                                                                                                                                   |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`           | `number` | Icon size                                                                                                                                                     |
| `strokeWidth`    | `number` | Icon stroke width                                                                                                                                             |
| `color`          | `string` | Icon color; wins over `colorClassName`                                                                                                                        |
| `colorClassName` | `string` | Classes for the icon's color: an `accent-*` class becomes its color. The icon carries the indicator's `data-*` attributes. Default `accent-accent-foreground` |
| `className`      | `string` | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins                                                                                 |

#### CheckboxIndicatorAnimation

- `undefined`: default motion
- `false`: the indicator and its check change at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings, plus `check` for the default icon's stroke (`Motion | false`). Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named.

Tuned timings:

| property       | animates                          | default                                             |
| -------------- | --------------------------------- | --------------------------------------------------- |
| `opacity`      | Fade in when selected             | `{ duration: 100 }`                                 |
| `borderRadius` | Corners squaring when selected    | `{ duration: 50 }`                                  |
| `transform`    | Slide and scale in when selected  | `{ duration: 100 }`                                 |
| `check`        | The default icon's stroke drawing | `{ duration: 150, easing: 'ease-out', delay: 100 }` |

## Hooks

### useCheckbox

Hook to access checkbox context values within custom components or compound components.

```tsx
import { useCheckbox } from 'heroui-native';

const CustomIndicator = () => {
  const { isSelected, isInvalid, isDisabled } = useCheckbox();
  // ... your implementation
};
```

**Returns:** `UseCheckboxReturn`

| property           | type                                           | description                                                    |
| ------------------ | ---------------------------------------------- | -------------------------------------------------------------- |
| `isSelected`       | `boolean \| undefined`                         | Whether the checkbox is currently selected                     |
| `onSelectedChange` | `((isSelected: boolean) => void) \| undefined` | Callback function to change the checkbox selection state       |
| `isDisabled`       | `boolean`                                      | Whether the checkbox is disabled and cannot be interacted with |
| `isInvalid`        | `boolean`                                      | Whether the checkbox is invalid (shows danger color)           |
| `nativeID`         | `string \| undefined`                          | Native ID for the checkbox element                             |

**Note:** This hook must be used within a `Checkbox` component. It will throw an error if called outside of the checkbox context.
