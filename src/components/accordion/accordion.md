# Accordion

A collapsible content panel for organizing information in a compact space.

## Import

```tsx
import { Accordion } from 'heroui-native';
```

## Anatomy

```tsx
<Accordion>
  <Accordion.Item>
    <Accordion.Trigger>
      ...
      <Accordion.Indicator>...</Accordion.Indicator>
    </Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

- **Accordion**: Main container that manages the accordion state and behavior. Controls expansion/collapse of items, supports single or multiple selection modes, and provides variant styling (default or surface).
- **Accordion.Item**: Container for individual accordion items. Wraps the trigger and content, managing the expanded state for each item.
- **Accordion.Trigger**: Interactive element that toggles item expansion. Built on Header and Trigger primitives.
- **Accordion.Indicator**: Optional visual indicator showing expansion state. Defaults to an animated chevron icon that rotates based on item state.
- **Accordion.Content**: Container for expandable content. Animated with layout transitions for smooth expand/collapse effects.

## Usage

### Basic Usage

The Accordion component uses compound parts to create expandable content sections.

```tsx
<Accordion selectionMode="single">
  <Accordion.Item value="1">
    <Accordion.Trigger>
      ...
      <Accordion.Indicator />
    </Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Single Selection Mode

Allow only one item to be expanded at a time.

```tsx
<Accordion selectionMode="single" defaultValue="2">
  <Accordion.Item value="1">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
  <Accordion.Item value="2">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Multiple Selection Mode

Allow multiple items to be expanded simultaneously.

```tsx
<Accordion selectionMode="multiple" defaultValue={['1', '3']}>
  <Accordion.Item value="1">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
  <Accordion.Item value="2">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
  <Accordion.Item value="3">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Surface Variant

Apply a surface container style to the accordion.

```tsx
<Accordion selectionMode="single" variant="surface">
  <Accordion.Item value="1">
    <Accordion.Trigger>
      ...
      <Accordion.Indicator />
    </Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Custom Indicator

Replace the default chevron indicator with custom content. Custom content does not rotate; add a class for it if you want it to, e.g. `data-[expanded=true]:rotate-45` on `Accordion.Indicator`.

```tsx
<Accordion selectionMode="single">
  <Accordion.Item value="1">
    <Accordion.Trigger>
      ...
      <Accordion.Indicator>
        <CustomIndicator />
      </Accordion.Indicator>
    </Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Without Separators

Hide the separators between accordion items.

```tsx
<Accordion selectionMode="single" hideSeparator>
  <Accordion.Item value="1">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
  <Accordion.Item value="2">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Rendering Items From Data

Pass `items` and `renderItem` instead of children. `renderItem` returns the same compound structure. Rows are memoized: when the parent re-renders, for example with a controlled `value`, only the rows whose item changed render again.

```tsx
const faqs = [
  { id: 'shipping', title: 'Shipping', answer: '...' },
  { id: 'returns', title: 'Returns', answer: '...' },
];

<Accordion
  items={faqs}
  keyExtractor={(faq) => faq.id}
  renderItem={({ item }) => (
    <Accordion.Item value={item.id}>
      <Accordion.Trigger>
        <Text>{item.title}</Text>
        <Accordion.Indicator />
      </Accordion.Trigger>
      <Accordion.Content>
        <Text>{item.answer}</Text>
      </Accordion.Content>
    </Accordion.Item>
  )}
/>;
```

#### Performance with `items`

- **No `useCallback` needed.** `renderItem` and `keyExtractor` can be inline functions. Rows are memoized on their item, index, position and `extraData`; `renderItem` is read through a ref and is not part of that comparison, so wrapping it in `useCallback` changes nothing, with or without dependencies.
- **Keep item objects stable.** A row renders again when its item object changes identity. Creating new objects on every render (for example `items={data.map((d) => ({ ...d }))}` inline) re-renders every row; memoize derived arrays with `useMemo`, or pass the stored objects as they are.
- **Pass outside state as `extraData`.** A row that is skipped keeps everything from its last render: its output and the callbacks created in `renderItem` (for example an `onPress` that reads parent state). When the rows depend on state other than the item, pass that state as `extraData`, so the rows render again and get fresh values and callbacks. Use a primitive or a memoized object: a new object on every render re-renders every row. Alternatively, read frequently changing values in handlers through a ref.
- **Prefer `items` for long controlled lists.** With children, a controlled parent re-renders every item element on each change; with `items`, only the rows that changed render. On a low-end Android phone, a controlled toggle in a 60-item Accordion took about 179 ms with children and about 30 ms with `items`.

### Listening to Changes

Read or listen to the expanded item(s) through the ref without re-rendering the component that owns it.

```tsx
import { useRef } from 'react';
import { Accordion, useAccordionSubscription } from 'heroui-native';
import type { AccordionRootRef } from 'heroui-native';

const ref = useRef<AccordionRootRef>(null);

useAccordionSubscription(ref, {
  callback: (value, previousValue) => analytics.track('faq', { value }),
});

<Accordion ref={ref}>{/* items */}</Accordion>;

// Elsewhere, e.g. in an event handler
const expanded = ref.current?.getValue();
```

### Custom Styling

Apply custom styles using className, classNames, or styles props.

```tsx
<Accordion
  className="rounded-lg"
  classNames={{
    container: 'bg-surface',
    separator: 'bg-separator/50',
  }}
  styles={{
    container: { padding: 16 },
    separator: { height: 2 },
  }}
>
  <Accordion.Item value="1">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

### Customizing Motion

Each part takes its own `animation`:

- **Accordion**: the layout transition that moves the items below an item that opens or closes. A spring `{ duration: 315, bounce: 0.125 }` by default.
- **Accordion.Indicator**: the chevron's rotation, a CSS transition `{ duration: 300, easing: 'ease-out' }` by default. Every other visual change you style on it (a color on `data-expanded`) animates too.
- **Accordion.Content**: how the content appears and disappears, a 200 ms fade by default.

Every part takes the same timing shape:

- `{ duration, easing, delay }`: a curve. `easing` is a CSS timing function: a keyword such as `'ease-out'`, or `cubicBezier(…)`, `linear(…)`, `steps(…)` from `react-native-reanimated`.
- `{ duration, bounce, delay }`: a spring. `duration` is how fast it feels; `bounce` is `0` for no overshoot, above `0` for bouncy, below `0` for sluggish (between -1 and 1).

```tsx
<Accordion animation={{ duration: 400, bounce: 0.2 }}>
  <Accordion.Item value="1">
    <Accordion.Trigger>
      ...
      <Accordion.Indicator animation={{ duration: 360, bounce: 0.4 }} />
    </Accordion.Trigger>
    <Accordion.Content animation={{ duration: 300 }}>...</Accordion.Content>
  </Accordion.Item>
</Accordion>
```

To use your own presets, pass them by name: `layout` on the accordion, `entering` / `exiting` on the content. A preset keeps its own timing.

```tsx
import { FadeInDown, LinearTransition, ZoomOut } from 'react-native-reanimated';

<Accordion animation={{ layout: LinearTransition.springify() }}>
  <Accordion.Item value="1">
    <Accordion.Trigger>...</Accordion.Trigger>
    <Accordion.Content
      animation={{ entering: FadeInDown.duration(250), exiting: ZoomOut }}
    >
      ...
    </Accordion.Content>
  </Accordion.Item>
</Accordion>;
```

### Disable Animations

```tsx
{
  /* Disable all animations: items, indicators and content */
}
<Accordion animation="disable-all">...</Accordion>;

{
  /* Items move at once; indicators and content still animate */
}
<Accordion animation={false}>...</Accordion>;

{
  /* Disable one part */
}
<Accordion.Indicator animation={false} />;
<Accordion.Content animation={false}>...</Accordion.Content>;
```

With Reduce Motion on, every part changes at once, as with `animation="disable-all"`.

### With PressableFeedback

Use `Accordion.Trigger` with `asChild` prop and wrap content with `PressableFeedback` to add custom press feedback animations.

```tsx
import { Accordion, PressableFeedback } from 'heroui-native';
import { View } from 'react-native';

<Accordion>
  <Accordion.Item value="1">
    <Accordion.Trigger asChild>
      <PressableFeedback animation={false}>
        <PressableFeedback.Scale className="flex-row items-center flex-1 gap-3">
          <Text>Item Title</Text>
        </PressableFeedback.Scale>
        <Accordion.Indicator />
        <PressableFeedback.Highlight className="data-[pressed=true]:opacity-50" />
      </PressableFeedback>
    </Accordion.Trigger>
    <Accordion.Content>...</Accordion.Content>
  </Accordion.Item>
</Accordion>;
```

## Example

```tsx
import { Accordion, useThemeColor } from 'heroui-native';
import { Ionicons } from '@expo/vector-icons';
import { View, Text } from 'react-native';

export default function AccordionExample() {
  const themeColorMuted = useThemeColor('muted');

  const accordionData = [
    {
      id: '1',
      title: 'How do I place an order?',
      icon: <Ionicons name="bag-outline" size={16} color={themeColorMuted} />,
      content:
        'Lorem ipsum dolor sit amet consectetur. Netus nunc mauris risus consequat. Libero placerat dignissim consectetur nisl.',
    },
    {
      id: '2',
      title: 'What payment methods do you accept?',
      icon: <Ionicons name="card-outline" size={16} color={themeColorMuted} />,
      content:
        'Lorem ipsum dolor sit amet consectetur. Netus nunc mauris risus consequat. Libero placerat dignissim consectetur nisl.',
    },
    {
      id: '3',
      title: 'How much does shipping cost?',
      icon: <Ionicons name="cube-outline" size={16} color={themeColorMuted} />,
      content:
        'Lorem ipsum dolor sit amet consectetur. Netus nunc mauris risus consequat. Libero placerat dignissim consectetur nisl.',
    },
  ];

  return (
    <Accordion selectionMode="single" variant="surface" defaultValue="2">
      {accordionData.map((item) => (
        <Accordion.Item key={item.id} value={item.id}>
          <Accordion.Trigger>
            <View className="flex-row items-center flex-1 gap-3">
              {item.icon}
              <Text className="text-foreground text-base flex-1">
                {item.title}
              </Text>
            </View>
            <Accordion.Indicator />
          </Accordion.Trigger>
          <Accordion.Content>
            <Text className="text-muted text-base/relaxed px-[25px]">
              {item.content}
            </Text>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/example/src/app/(home)/components/accordion.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../docs/v2/data-attributes.md) for the rules.

| Attribute       | `true` when                                                                | Parts                                                                         |
| --------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `data-expanded` | The item is expanded                                                       | `Accordion.Item`, `Accordion.Trigger`, `Accordion.Indicator`, default chevron |
| `data-disabled` | The item or the root is disabled (on the trigger, also the trigger itself) | `Accordion.Item`, `Accordion.Trigger`, `Accordion.Indicator`, default chevron |
| `data-pressed`  | The trigger is pressed                                                     | `Accordion.Trigger`                                                           |

```tsx
<Accordion.Trigger className="data-[expanded=true]:bg-surface-secondary">
  ...
  <Accordion.Indicator
    className="data-[expanded=true]:rotate-90"
    iconProps={{
      colorClassName: 'accent-foreground data-[expanded=true]:accent-accent',
    }}
  />
</Accordion.Trigger>
```

### Default state styles

The default chevron is `rotate-0` while collapsed and `-rotate-180` while expanded. A `rotate-*` class on either state replaces it, as in the example above.

## API Reference

### Accordion

| prop                    | type                                                         | default                                    | description                                                            |
| ----------------------- | ------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------- |
| `children`              | `React.ReactNode`                                            | -                                          | Children elements to be rendered inside the accordion                  |
| `items`                 | `readonly T[]`                                               | -                                          | Data rendered by `renderItem` instead of `children`; rows are memoized |
| `renderItem`            | `(info: { item: T; index: number }) => ReactElement \| null` | -                                          | Renders one item of `items`; return an `Accordion.Item`                |
| `keyExtractor`          | `(item: T, index: number) => string`                         | `item.key`, then `item.id`, then the index | Key of an item in `items`                                              |
| `extraData`             | `unknown`                                                    | -                                          | Re-renders every row of `items` when it changes                        |
| `selectionMode`         | `'single' \| 'multiple'`                                     | -                                          | Whether the accordion allows single or multiple expanded items         |
| `variant`               | `'default' \| 'surface'`                                     | `'default'`                                | Visual variant of the accordion                                        |
| `hideSeparator`         | `boolean`                                                    | `false`                                    | Whether to hide the separator between accordion items                  |
| `defaultValue`          | `string \| string[] \| undefined`                            | -                                          | Default expanded item(s) in uncontrolled mode                          |
| `value`                 | `string \| string[] \| undefined`                            | -                                          | Controlled expanded item(s)                                            |
| `isDisabled`            | `boolean`                                                    | -                                          | Whether all accordion items are disabled                               |
| `isCollapsible`         | `boolean`                                                    | `true`                                     | Whether expanded items can be collapsed                                |
| `animation`             | `AccordionRootAnimation`                                     | -                                          | How the accordion moves its items                                      |
| `className`             | `string`                                                     | -                                          | Additional CSS classes for the container                               |
| `classNames`            | `ElementSlots<RootSlots>`                                    | -                                          | Additional CSS classes for the slots                                   |
| `styles`                | `Partial<Record<RootSlots, ViewStyle>>`                      | -                                          | Styles for different parts of the accordion root                       |
| `onValueChange`         | `(value: string \| string[] \| undefined) => void`           | -                                          | Callback when expanded items change                                    |
| `...Animated.ViewProps` | `Animated.ViewProps`                                         | -                                          | All Reanimated Animated.View props are supported                       |

#### Ref

The ref is the native view with two methods added:

| method      | type                                                                                          | description                                                                               |
| ----------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `getValue`  | `() => string \| string[] \| undefined`                                                       | The expanded item(s), read without re-rendering                                           |
| `subscribe` | `(options: { callback: (value, previousValue) => void; signal?: AbortSignal }) => () => void` | Calls `callback` on each change (not at subscribe time); returns the unsubscribe function |

In controlled mode, `subscribe` reports the accepted `value` prop, not the requests sent through `onValueChange`.

#### `ElementSlots<RootSlots>`

| prop        | type     | description                                       |
| ----------- | -------- | ------------------------------------------------- |
| `container` | `string` | Custom class name for the accordion container     |
| `separator` | `string` | Custom class name for the separator between items |

#### `styles`

| prop        | type        | description                            |
| ----------- | ----------- | -------------------------------------- |
| `container` | `ViewStyle` | Styles for the accordion container     |
| `separator` | `ViewStyle` | Styles for the separator between items |

#### AccordionRootAnimation

- `undefined`: default motion
- `false`: items move at once; the indicators and content still animate
- `"disable-all"`: no motion for the accordion and every part inside
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the default layout transition, or `layout` for your own

| prop     | type                         | default                                   | description                                                                                  |
| -------- | ---------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `layout` | `LayoutTransition \| Motion` | spring `{ duration: 315, bounce: 0.125 }` | A timing for the default layout transition, or your own transition (it keeps its own timing) |

### Accordion.Item

| prop                    | type                                                                        | default | description                                                                         |
| ----------------------- | --------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `children`              | `React.ReactNode \| ((props: AccordionItemRenderProps) => React.ReactNode)` | -       | Children elements to be rendered inside the accordion item, or a render function    |
| `value`                 | `string`                                                                    | -       | Unique value to identify this item                                                  |
| `isDisabled`            | `boolean`                                                                   | -       | Whether this specific item is disabled                                              |
| `className`             | `string`                                                                    | -       | Classes for the item; states are data attributes (`data-expanded`, `data-disabled`) |
| `...Animated.ViewProps` | `Animated.ViewProps`                                                        | -       | All Reanimated Animated.View props are supported                                    |

#### AccordionItemRenderProps

| prop         | type      | description                                      |
| ------------ | --------- | ------------------------------------------------ |
| `isExpanded` | `boolean` | Whether the accordion item is currently expanded |
| `value`      | `string`  | Unique value identifier for this accordion item  |

### Accordion.Trigger

| prop                | type              | default | description                                                                                            |
| ------------------- | ----------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`          | `React.ReactNode` | -       | Children elements to be rendered inside the trigger                                                    |
| `className`         | `string`          | -       | Classes for the trigger; states are data attributes (`data-expanded`, `data-disabled`, `data-pressed`) |
| `isDisabled`        | `boolean`         | -       | Whether the trigger is disabled                                                                        |
| `...PressableProps` | `PressableProps`  | -       | All standard React Native Pressable props are supported                                                |

### Accordion.Indicator

| prop           | type                          | default | description                                                                              |
| -------------- | ----------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`             | -       | Custom indicator content; defaults to a chevron that turns over when expanded            |
| `className`    | `string`                      | -       | Classes for the indicator; states are data attributes (`data-expanded`, `data-disabled`) |
| `style`        | `MotionStyle`                 | -       | Raw override: wins over className and the indicator's own motion                         |
| `iconProps`    | `AccordionIndicatorIconProps` | -       | Icon configuration                                                                       |
| `animation`    | `AccordionIndicatorAnimation` | -       | How the indicator moves between states                                                   |
| `...ViewProps` | `ViewProps`                   | -       | All standard View props are supported                                                    |

#### AccordionIndicatorIconProps

| prop             | type     | default               | description                                                                             |
| ---------------- | -------- | --------------------- | --------------------------------------------------------------------------------------- |
| `size`           | `number` | `16`                  | Size of the icon                                                                        |
| `color`          | `string` | -                     | Color of the icon; wins over `colorClassName`                                           |
| `colorClassName` | `string` | `'accent-foreground'` | Classes for the icon's color (`accent-*`); state classes work (`data-[expanded=true]:`) |
| `className`      | `string` | -                     | Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it; `size` wins           |

#### AccordionIndicatorAnimation

- `undefined`: default motion
- `false`: the indicator changes at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`, plus per-property timings. Every other visual property animates on `{ duration: 200, easing: 'ease-out' }`; layout properties only when named (`width: true`).

Tuned timings:

| property    | animates               | default                                 |
| ----------- | ---------------------- | --------------------------------------- |
| `transform` | The chevron's rotation | `{ duration: 300, easing: 'ease-out' }` |

### Accordion.Content

| prop           | type                        | default | description                                         |
| -------------- | --------------------------- | ------- | --------------------------------------------------- |
| `children`     | `React.ReactNode`           | -       | Children elements to be rendered inside the content |
| `className`    | `string`                    | -       | Additional CSS classes                              |
| `animation`    | `AccordionContentAnimation` | -       | How the content appears and disappears              |
| `...ViewProps` | `ViewProps`                 | -       | All standard React Native View props are supported  |

#### AccordionContentAnimation

- `undefined`: default motion
- `false`: the content appears and disappears at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for the default fades, or your own presets

| prop       | type                              | default                                           | description                                                                          |
| ---------- | --------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `entering` | `EntryOrExitLayoutType \| Motion` | `FadeIn`, `{ duration: 200, easing: 'ease-out' }` | A timing for the default entrance only, or your own preset (it keeps its own timing) |
| `exiting`  | `EntryOrExitLayoutType \| Motion` | `FadeOut`, `{ duration: 200, easing: 'ease-in' }` | A timing for the default exit only, or your own preset (it keeps its own timing)     |

## Hooks

### useAccordion

Hook to access the accordion root context. Must be used within an `Accordion` component.

```tsx
import { useAccordion } from 'heroui-native';

const { value, onValueChange, selectionMode, isCollapsible, isDisabled } =
  useAccordion();
```

#### Returns

| property        | type                                                                  | description                                                                  |
| --------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `selectionMode` | `'single' \| 'multiple' \| undefined`                                 | Whether the accordion allows single or multiple expanded items               |
| `value`         | `(string \| undefined) \| string[]`                                   | Currently expanded item(s) - string for single mode, array for multiple mode |
| `onValueChange` | `(value: string \| undefined) => void \| ((value: string[]) => void)` | Callback function to update expanded items                                   |
| `isCollapsible` | `boolean`                                                             | Whether expanded items can be collapsed                                      |
| `isDisabled`    | `boolean \| undefined`                                                | Whether all accordion items are disabled                                     |

### useAccordionItem

Hook to access the accordion item context. Must be used within an `Accordion.Item` component.

```tsx
import { useAccordionItem } from 'heroui-native';

const { value, isExpanded, isDisabled, nativeID, variant } = useAccordionItem();
```

#### Returns

`AccordionItemContextValue`

| property     | type                     | description                                          |
| ------------ | ------------------------ | ---------------------------------------------------- |
| `value`      | `string`                 | Unique value identifier for this accordion item      |
| `isExpanded` | `boolean`                | Whether the accordion item is currently expanded     |
| `isDisabled` | `boolean \| undefined`   | Whether this specific item is disabled               |
| `nativeID`   | `string`                 | Native ID used for accessibility and ARIA attributes |
| `variant`    | `'default' \| 'surface'` | Visual variant of the enclosing Accordion            |

### useAccordionSubscription

Listens to the expanded item(s) of an Accordion through its ref, without re-rendering the calling component. Subscribes after mount and unsubscribes on unmount; an inline `callback` does not resubscribe.

```tsx
import { useAccordionSubscription } from 'heroui-native';

useAccordionSubscription(ref, {
  callback: (value, previousValue) => {},
  signal, // optional AbortSignal
});
```

## Special Notes

When using the Accordion component alongside other components in the same view, you should import and apply `AccordionLayoutTransition` to those components to ensure smooth and consistent layout animations across the entire screen.

```jsx
import { Accordion, AccordionLayoutTransition } from 'heroui-native';
import Animated from 'react-native-reanimated';

<Animated.ScrollView layout={AccordionLayoutTransition}>
  <Animated.View layout={AccordionLayoutTransition}>
    {/* Other content */}
  </Animated.View>

  <Accordion>{/* Accordion items */}</Accordion>
</Animated.ScrollView>;
```

This ensures that when the accordion expands or collapses, all components on the screen animate with the same timing and easing, creating a cohesive user experience.
