# Tabs

Organize content into tabbed views with animated transitions and indicators.

## Import

```tsx
import { Tabs } from 'heroui-native';
```

## Anatomy

```tsx
<Tabs>
  <Tabs.List>
    <Tabs.ScrollView>
      <Tabs.Indicator />
      <Tabs.Trigger>
        <Tabs.Label>...</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Separator />
      <Tabs.Trigger>
        <Tabs.Label>...</Tabs.Label>
      </Tabs.Trigger>
    </Tabs.ScrollView>
  </Tabs.List>
  <Tabs.Content>...</Tabs.Content>
</Tabs>
```

- **Tabs**: Main container that manages tab state and selection. Controls active tab, handles value changes, and provides context to child components.
- **Tabs.List**: Container for tab triggers. Groups triggers together with optional styling variants (primary or secondary).
- **Tabs.ListBackground**: Optional theme-aware background container rendered behind the list surface. Mounted automatically for the `primary` variant when the active theme registers default background content (e.g. `glass`). Replace or remove it via the `background` prop on `Tabs.List`.
- **Tabs.ScrollView**: Optional scrollable wrapper for tab triggers. Enables horizontal scrolling when tabs overflow with automatic centering of active tab.
- **Tabs.Trigger**: Interactive button for each tab. Handles press events to change active tab and measures its position for indicator animation.
- **Tabs.Label**: Text content for tab triggers. Displays the tab title with appropriate styling.
- **Tabs.Indicator**: Animated visual indicator for active tab. Smoothly transitions between tabs using spring or timing animations.
- **Tabs.Separator**: Visual separator between tabs. Shows when the current tab value is not in the `betweenValues` array, with animated opacity transitions.
- **Tabs.Pager** wraps direct content panels for [native swiping](#swipeable-pages-android-and-ios).
- **Tabs.Content**: Container for tab panel content. Shows content when its value matches the active tab.

## Usage

### Basic Usage

The Tabs component uses compound parts to create navigable content sections.

```tsx
<Tabs value="tab1" onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="tab1">
      <Tabs.Label>Tab 1</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="tab2">
      <Tabs.Label>Tab 2</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="tab1">...</Tabs.Content>
  <Tabs.Content value="tab2">...</Tabs.Content>
</Tabs>
```

### Uncontrolled

Pass `defaultValue` and let the Tabs keep the selected tab itself. Nothing outside the Tabs re-renders when the user switches tabs.

```tsx
<Tabs defaultValue="tab1">
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="tab1">
      <Tabs.Label>Tab 1</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="tab2">
      <Tabs.Label>Tab 2</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="tab1">...</Tabs.Content>
  <Tabs.Content value="tab2">...</Tabs.Content>
</Tabs>
```

Use `value` + `onValueChange` (controlled) when the selected tab must also change from outside the Tabs. Use the ref or `useTabsSubscription` when you only need to know which tab is selected (see [Listening to changes](#listening-to-changes)).

### Primary Variant

Default rounded primary style for tab triggers.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab} variant="primary">
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="settings">
      <Tabs.Label>Settings</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="profile">
      <Tabs.Label>Profile</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="settings">...</Tabs.Content>
  <Tabs.Content value="profile">...</Tabs.Content>
</Tabs>
```

### Secondary Variant

Underline style indicator for a more minimal appearance.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab} variant="secondary">
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="overview">
      <Tabs.Label>Overview</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="analytics">
      <Tabs.Label>Analytics</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="overview">...</Tabs.Content>
  <Tabs.Content value="analytics">...</Tabs.Content>
</Tabs>
```

### Scrollable Tabs

Handle many tabs with horizontal scrolling. `Tabs.ScrollView` is built on [Legend List](https://legendapp.com/open-source/list/), an optional peer dependency: install it to use scrollable tabs.

```bash
npm install @legendapp/list
```

The triggers are virtualized and recycled: only the ones near the viewport are mounted, and the indicator follows the selected tab from the list's own layout, without measuring the triggers. Space the triggers with `gap` (a `gap-*` class on the content container does not apply to list items).

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.ScrollView scrollAlign="center" gap={4}>
      <Tabs.Indicator />
      <Tabs.Trigger value="tab1">
        <Tabs.Label>First Tab</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Trigger value="tab2">
        <Tabs.Label>Second Tab</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Trigger value="tab3">
        <Tabs.Label>Third Tab</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Trigger value="tab4">
        <Tabs.Label>Fourth Tab</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Trigger value="tab5">
        <Tabs.Label>Fifth Tab</Tabs.Label>
      </Tabs.Trigger>
    </Tabs.ScrollView>
  </Tabs.List>
  <Tabs.Content value="tab1">...</Tabs.Content>
  <Tabs.Content value="tab2">...</Tabs.Content>
  <Tabs.Content value="tab3">...</Tabs.Content>
  <Tabs.Content value="tab4">...</Tabs.Content>
  <Tabs.Content value="tab5">...</Tabs.Content>
</Tabs>
```

#### Scrolling to a tab

The selected tab scrolls into view on its own: on a press, when a controlled `value` changes, on mount and after a rotation. `scrollAlign` decides where it lands (`'center'` by default; `'none'` turns it off).

To scroll to a tab without selecting it, call `scrollToTab` on the scroll view's ref. The ref is still the native scroll view, so its own methods (`scrollTo`, ...) keep working.

```tsx
import { Tabs, type TabsScrollViewRef } from 'heroui-native';

const scrollRef = useRef<TabsScrollViewRef>(null);

// Bring a tab into view, e.g. from a "jump to" button
scrollRef.current?.scrollToTab('settings');

// Scroll only if the tab is cut off, and only as far as needed
await scrollRef.current?.scrollToTab('settings', { align: 'nearest' });

<Tabs.ScrollView ref={scrollRef}>...</Tabs.ScrollView>;
```

`align` is `'start'`, `'center'`, `'end'` or `'nearest'`, and defaults to the scroll view's `scrollAlign`. It follows the layout direction: in RTL, `'start'` is the right edge. The returned promise resolves when the scroll ends. A tab far from the viewport is aimed at from estimated sizes first, then corrected once it is measured, so it lands exactly where asked.

### Disabled Tabs

Disable specific tabs to prevent interaction.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="active">
      <Tabs.Label>Active</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="disabled" isDisabled>
      <Tabs.Label>Disabled</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="another">
      <Tabs.Label>Another</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="active">...</Tabs.Content>
  <Tabs.Content value="another">...</Tabs.Content>
</Tabs>
```

### With Icons

Combine icons with labels for enhanced visual context.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="home">
      <Icon name="home" size={16} />
      <Tabs.Label>Home</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="search">
      <Icon name="search" size={16} />
      <Tabs.Label>Search</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="home">...</Tabs.Content>
  <Tabs.Content value="search">...</Tabs.Content>
</Tabs>
```

### With Render Function

Use a render function on `Tabs.Trigger` to access state and customize content based on selection.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="settings">
      {({ isSelected, value, isDisabled }) => (
        <Tabs.Label
          className={isSelected ? 'text-accent font-medium' : 'text-foreground'}
        >
          Settings
        </Tabs.Label>
      )}
    </Tabs.Trigger>
    <Tabs.Trigger value="profile">
      {({ isSelected }) => (
        <>
          <Icon name="user" size={16} />
          <Tabs.Label className={isSelected ? 'text-accent' : 'text-muted'}>
            Profile
          </Tabs.Label>
        </>
      )}
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="settings">...</Tabs.Content>
  <Tabs.Content value="profile">...</Tabs.Content>
</Tabs>
```

### With Separators

Add visual separators between tabs that show when the active tab is not between specified values.

```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <Tabs.List>
    <Tabs.ScrollView>
      <Tabs.Indicator />
      <Tabs.Trigger value="general">
        <Tabs.Label>General</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Separator betweenValues={['general', 'notifications']} />
      <Tabs.Trigger value="notifications">
        <Tabs.Label>Notifications</Tabs.Label>
      </Tabs.Trigger>
      <Tabs.Separator betweenValues={['notifications', 'profile']} />
      <Tabs.Trigger value="profile">
        <Tabs.Label>Profile</Tabs.Label>
      </Tabs.Trigger>
    </Tabs.ScrollView>
  </Tabs.List>
  <Tabs.Content value="general">...</Tabs.Content>
  <Tabs.Content value="notifications">...</Tabs.Content>
  <Tabs.Content value="profile">...</Tabs.Content>
</Tabs>
```

### Indicator and Separator Motion

The indicator moves and resizes to the selected tab with a 180 ms spring; its first placement is instant. A separator fades as the selection moves next to it; it carries `data-visible`, so its hidden look is a class. `animation` times either:

```tsx
<Tabs.Indicator animation={{ duration: 300, bounce: 0.2 }} />
<Tabs.Indicator animation={{ width: false, height: false }} />

<Tabs.Separator
  betweenValues={['general', 'notifications']}
  className="data-[visible=false]:opacity-30"
  animation={{ duration: 300 }}
/>
```

### Swipeable pages (Android and iOS)

Install `react-native-pager-view` version 9.0.7 or a compatible 9.x release
and rebuild the native app. Give `Tabs.Pager` a bounded height and use direct
`Tabs.Content` children with unique values in swipe order.

```tsx
<Tabs defaultValue="photos">
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="photos">
      <Tabs.Label>Photos</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="saved">
      <Tabs.Label>Saved</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Pager style={{ height: 320 }}>
    <Tabs.Content value="photos">
      <Photos />
    </Tabs.Content>
    <Tabs.Content value="saved">
      <Saved />
    </Tabs.Content>
  </Tabs.Pager>
</Tabs>
```

The root owns selection for both taps and swipes. With `defaultValue`, a
settled swipe updates the store directly. With `value`, a swipe requests a
change through `onValueChange`. If the parent keeps the previous value,
the pager returns to that page.

To observe accepted changes without rendering the parent, attach a ref to
`Tabs` and call [`useTabsSubscription`](#listening-to-changes). The callback
runs once per accepted change, including external updates to `value`.
Dragging, cancellation, disabled destinations and rejected requests do
not emit a selection.

Pages mount lazily. A drag prepares neighboring pages. Set `preloadDistance={1}`
to prepare them before dragging, or `isLazy={false}` to mount all pages.
`renderPlaceholder(value)` fills unloaded pages. Set `isSwipeEnabled={false}`
to allow only programmatic and trigger navigation.

Visited pages stay mounted with active effects so the native pager can show
two pages during a swipe. `disableActivity` discards a page when it leaves
the loaded range. For automatic height or paused effects, use standalone
`Tabs.Content` without the native peer.

### Vertical lists inside panels

Use React Native's `ScrollView` or `FlatList`, or import `LegendList` from
`@legendapp/list/react-native`. Each list owns its vertical scrolling and
keeps its usual props, ref and event handlers. `Tabs.ScrollView` is for the
horizontal trigger strip.

Give the lists a bounded viewport. For example, inside a full-height screen,
let the root and panels fill the available space with `flex-1`.

```tsx
<Tabs defaultValue="about" className="flex-1">
  <Tabs.List>
    <Tabs.Indicator />
    <Tabs.Trigger value="about">
      <Tabs.Label>About</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="posts">
      <Tabs.Label>Posts</Tabs.Label>
    </Tabs.Trigger>
    <Tabs.Trigger value="saved">
      <Tabs.Label>Saved</Tabs.Label>
    </Tabs.Trigger>
  </Tabs.List>
  <Tabs.Content value="about" className="flex-1">
    <ScrollView>
      <Biography />
    </ScrollView>
  </Tabs.Content>
  <Tabs.Content value="posts" className="flex-1">
    <FlatList data={posts} renderItem={renderPost} />
  </Tabs.Content>
  <Tabs.Content value="saved" className="flex-1">
    <LegendList data={saved} renderItem={renderPost} />
  </Tabs.Content>
</Tabs>
```

To add horizontal swiping, wrap the three `Tabs.Content` panels together in
`<Tabs.Pager className="flex-1">`. Keep each list directly inside its panel
so it can measure the viewport and handle vertical gestures.

## Example

```tsx
import {
  Button,
  Checkbox,
  Description,
  ControlField,
  Label,
  Tabs,
  TextField,
} from 'heroui-native';
import { useState } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';

const AnimatedContentContainer = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <Animated.View
    entering={FadeIn.duration(200)}
    exiting={FadeOut.duration(200)}
    className="gap-6"
  >
    {children}
  </Animated.View>
);

export default function TabsExample() {
  const [activeTab, setActiveTab] = useState('general');

  const [showSidebar, setShowSidebar] = useState(true);
  const [accountActivity, setAccountActivity] = useState(true);
  const [name, setName] = useState('');

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} variant="primary">
      <Tabs.List>
        <Tabs.ScrollView>
          <Tabs.Indicator />
          <Tabs.Trigger value="general">
            <Tabs.Label>General</Tabs.Label>
          </Tabs.Trigger>
          <Tabs.Trigger value="notifications">
            <Tabs.Label>Notifications</Tabs.Label>
          </Tabs.Trigger>
          <Tabs.Trigger value="profile">
            <Tabs.Label>Profile</Tabs.Label>
          </Tabs.Trigger>
        </Tabs.ScrollView>
      </Tabs.List>

      <Animated.View
        layout={LinearTransition.duration(200)}
        className="px-4 py-6 border border-border rounded-xl"
      >
        <Tabs.Content value="general">
          <AnimatedContentContainer>
            <ControlField
              isSelected={showSidebar}
              onSelectedChange={setShowSidebar}
            >
              <ControlField.Indicator variant="checkbox" />
              <View className="flex-1">
                <Label>Show sidebar</Label>
                <Description>Display the sidebar navigation panel</Description>
              </View>
            </ControlField>
          </AnimatedContentContainer>
        </Tabs.Content>

        <Tabs.Content value="notifications">
          <AnimatedContentContainer>
            <ControlField
              isSelected={accountActivity}
              onSelectedChange={setAccountActivity}
            >
              <ControlField.Indicator variant="checkbox" />
              <View className="flex-1">
                <Label>Account activity</Label>
                <Description>
                  Notifications about your account activity
                </Description>
              </View>
            </ControlField>
          </AnimatedContentContainer>
        </Tabs.Content>

        <Tabs.Content value="profile">
          <AnimatedContentContainer>
            <TextField isRequired>
              <Label>Name</Label>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
              />
            </TextField>
            <Button size="sm" className="self-start">
              <Button.Label>Update profile</Button.Label>
            </Button>
          </AnimatedContentContainer>
        </Tabs.Content>
      </Animated.View>
    </Tabs>
  );
}
```

You can find more examples in the [GitHub repository](<https://github.com/heroui-inc/heroui-native/blob/main/apps/react-native/src/app/(home)/components/tabs.tsx>).

## Data attributes

Each part carries its state as `data-*` attributes, always `"true"` or `"false"`, so you style a state with a `data-[name=true]:` class. On animated parts the change animates. See [Data attributes](../../../../../docs/v2/data-attributes.md) for the rules.

| Attribute       | `true` when                                                             | Parts                                        |
| --------------- | ----------------------------------------------------------------------- | -------------------------------------------- |
| `data-selected` | The tab is selected                                                     | `Tabs.Trigger`, `Tabs.Label`, `Tabs.Content` |
| `data-pressed`  | The tab is pressed                                                      | `Tabs.Trigger`, `Tabs.Label`                 |
| `data-disabled` | The tab is disabled                                                     | `Tabs.Trigger`, `Tabs.Label`                 |
| `data-ready`    | The selected tab is measured                                            | `Tabs.Indicator`                             |
| `data-visible`  | The selected tab is not in `betweenValues`, or `isAlwaysVisible` is set | `Tabs.Separator`                             |

```tsx
<Tabs.Trigger
  value="inbox"
  className="rounded-full data-[selected=true]:bg-accent-soft"
>
  <Tabs.Label className="data-[pressed=true]:opacity-70">Inbox</Tabs.Label>
</Tabs.Trigger>
```

`Tabs.Trigger` and `Tabs.Label` are animated: the label's selected color fades, and a state class you add transitions, timed by their `animation` prop.

## API Reference

### Tabs

| prop            | type                         | default     | description                                                                               |
| --------------- | ---------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `children`      | `React.ReactNode`            | -           | Children elements to be rendered inside tabs                                              |
| `value`         | `string`                     | -           | Selected tab (controlled)                                                                 |
| `defaultValue`  | `string`                     | -           | Selected tab on mount (uncontrolled)                                                      |
| `ref`           | `Ref<TabsRootRef>`           | -           | The native view, plus `getValue()` and `subscribe()`                                      |
| `variant`       | `'primary' \| 'secondary'`   | `'primary'` | Visual variant of the tabs                                                                |
| `className`     | `string`                     | -           | Additional CSS classes for the container                                                  |
| `animation`     | `"disable-all" \| undefined` | `undefined` | Animation configuration. Use `"disable-all"` to disable all animations including children |
| `onValueChange` | `(value: string) => void`    | -           | Requests a different tab on press or when a swipe settles                                 |
| `...ViewProps`  | `ViewProps`                  | -           | All standard React Native View props are supported                                        |

### Tabs.List

| prop           | type              | default | description                                                                                                                                                 |
| -------------- | ----------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Children elements to be rendered inside the list                                                                                                            |
| `className`    | `string`          | -       | Additional CSS classes                                                                                                                                      |
| `background`   | `React.ReactNode` | -       | Background layer behind the list surface. `undefined` renders the theme-aware default for the `primary` variant; custom node replaces it; `null` removes it |
| `...ViewProps` | `ViewProps`       | -       | All standard React Native View props are supported                                                                                                          |

### Tabs.ListBackground

Absolute-fill container rendered behind the primary variant's list surface. With no children, the active library theme decides the default content (e.g. a glass blur layer); pass children to host custom content with the same positioning and clipping.

| prop           | type              | default | description                                    |
| -------------- | ----------------- | ------- | ---------------------------------------------- |
| `children`     | `React.ReactNode` | -       | Custom content inside the background container |
| `className`    | `string`          | -       | Additional CSS classes                         |
| `...ViewProps` | `ViewProps`       | -       | All standard View props are supported          |

### Tabs.ScrollView

| prop                        | type                                     | default    | description                                                                                         |
| --------------------------- | ---------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| `children`                  | `React.ReactNode`                        | -          | Children elements to be rendered inside the scroll view                                             |
| `scrollAlign`               | `'start' \| 'center' \| 'end' \| 'none'` | `'center'` | Where the selected trigger is scrolled to; kept on rotation                                         |
| `gap`                       | `number`                                 | `0`        | Space between the triggers, in points                                                               |
| `ref`                       | `Ref<TabsScrollViewRef>`                 | -          | The native scroll view, plus `scrollToTab(value, { align?, animated? })`                            |
| `className`                 | `string`                                 | -          | Additional CSS classes for the scroll view                                                          |
| `contentContainerClassName` | `string`                                 | -          | Additional CSS classes for the content container                                                    |
| `...ScrollViewProps`        | `ScrollViewProps`                        | -          | Standard ScrollView props, except `maintainVisibleContentPosition` (a tab strip needs no anchoring) |

### Tabs.Trigger

| prop                | type                                                                      | default | description                                                                                            |
| ------------------- | ------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`          | `React.ReactNode \| ((props: TabsTriggerRenderProps) => React.ReactNode)` | -       | Children elements to be rendered inside the trigger, or a render function                              |
| `value`             | `string`                                                                  | -       | The unique value identifying this tab                                                                  |
| `isDisabled`        | `boolean`                                                                 | `false` | Whether the trigger is disabled                                                                        |
| `className`         | `string`                                                                  | -       | Classes for the trigger; states are data attributes (`data-selected`, `data-pressed`, `data-disabled`) |
| `style`             | `MotionPressableStyle`                                                    | -       | Raw override; accepts a function of the pressed state                                                  |
| `animation`         | `TabsTriggerAnimation`                                                    | -       | How the trigger moves between states                                                                   |
| `...PressableProps` | `PressableProps`                                                          | -       | All standard React Native Pressable props are supported                                                |

#### TabsTriggerRenderProps

When using a render function for `children`, the following props are provided:

| property     | type      | description                                |
| ------------ | --------- | ------------------------------------------ |
| `isSelected` | `boolean` | Whether this trigger is currently selected |
| `isDisabled` | `boolean` | Whether this trigger is disabled           |
| `value`      | `string`  | The value of the trigger                   |
| `isDisabled` | `boolean` | Whether the trigger is disabled            |
| `isPressed`  | `boolean` | Whether the trigger is pressed             |

### Tabs.Label

| prop           | type                   | default | description                                                   |
| -------------- | ---------------------- | ------- | ------------------------------------------------------------- |
| `children`     | `React.ReactNode`      | -       | Text content to be rendered as label                          |
| `className`    | `string`               | -       | Classes for the label; carries its trigger's data attributes  |
| `animation`    | `TabsTriggerAnimation` | -       | How the label moves between states (its selected color fades) |
| `...TextProps` | `TextProps`            | -       | All standard React Native Text props are supported            |

### Tabs.Indicator

| prop           | type                     | default | description                                                                             |
| -------------- | ------------------------ | ------- | --------------------------------------------------------------------------------------- |
| `children`     | `React.ReactNode`        | -       | Custom indicator content                                                                |
| `className`    | `string`                 | -       | Classes for the indicator. Its size and offset come from the selected tab's measurement |
| `style`        | `ViewStyle`              | -       | Raw override: wins over className and the indicator's own motion                        |
| `animation`    | `TabsIndicatorAnimation` | -       | How the indicator moves to the selected tab                                             |
| `...ViewProps` | `ViewProps`              | -       | All standard React Native View props are supported                                      |

#### TabsIndicatorAnimation

- `undefined`: default motion
- `false`: the indicator jumps to the selected tab
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property    | animates                       | default                            |
| ----------- | ------------------------------ | ---------------------------------- |
| `width`     | The resize to the tab's width  | `{ duration: 180, bounce: -0.42 }` |
| `height`    | The resize to the tab's height | `{ duration: 180, bounce: -0.42 }` |
| `transform` | The move to the tab            | `{ duration: 180, bounce: -0.42 }` |

The first placement, and any while the selected tab is not measured yet, is instant.

### Tabs.Separator

| prop              | type                     | default | description                                                                                                                            |
| ----------------- | ------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `betweenValues`   | `string[]`               | -       | Array of tab values between which the separator should be visible. The separator shows when the current tab value is NOT in this array |
| `isAlwaysVisible` | `boolean`                | `false` | If true, the separator is always visible regardless of the current tab value                                                           |
| `className`       | `string`                 | -       | Classes for the separator. It carries `data-visible`; the hidden look is `opacity: 0`                                                  |
| `style`           | `ViewStyle`              | -       | Raw override: wins over className and the separator's own motion                                                                       |
| `animation`       | `TabsSeparatorAnimation` | -       | How the separator fades                                                                                                                |
| `children`        | `React.ReactNode`        | -       | Custom separator content                                                                                                               |
| `...ViewProps`    | `ViewProps`              | -       | All standard React Native View props are supported                                                                                     |

#### TabsSeparatorAnimation

- `undefined`: default motion
- `false`: the separator shows and hides at once
- `object`: a curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }` for every animated property, plus per-property timings

| property  | animates | default             |
| --------- | -------- | ------------------- |
| `opacity` | The fade | `{ duration: 200 }` |

### Tabs.Pager

| Prop                           | Type                                 | Default  | Description                                                                  |
| ------------------------------ | ------------------------------------ | -------- | ---------------------------------------------------------------------------- |
| `children`                     | `React.ReactNode`                    | Required | Direct `Tabs.Content` children in swipe order, each with a unique value.     |
| `isLazy`                       | `boolean`                            | `true`   | Mount pages when selected or within the preload range.                       |
| `preloadDistance`              | `number`                             | `0`      | Number of neighboring pages to prepare on each side before a gesture starts. |
| `isSwipeEnabled`               | `boolean`                            | `true`   | Allow horizontal gestures. Trigger presses still work when disabled.         |
| `renderPlaceholder`            | `(value: string) => React.ReactNode` | —        | Render an unloaded page.                                                     |
| `className`, `style`, `testID` | Corresponding view props             | —        | Configure the outer viewport.                                                |

Set `defaultValue` or `value` on `Tabs` to a page value. When no page matches, the pager renders nothing. A completed swipe requests a selection once. If the destination trigger is disabled or the controlled parent declines the request, the pager returns to the accepted page.

### Tabs.Content

| prop              | type              | default | description                                                                                 |
| ----------------- | ----------------- | ------- | ------------------------------------------------------------------------------------------- |
| `children`        | `React.ReactNode` | -       | Children elements to be rendered inside the content                                         |
| `value`           | `string`          | -       | The value of the tab this content belongs to                                                |
| `disableActivity` | `boolean`         | `false` | Unmount the panel when its tab is deselected instead of hiding it with React's `<Activity>` |
| `className`       | `string`          | -       | Additional CSS classes                                                                      |
| `...ViewProps`    | `ViewProps`       | -       | All standard React Native View props are supported                                          |

## Listening to changes

The Tabs root ref is the native view plus two methods. Neither re-renders anything.

| method                            | description                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getValue()`                      | The selected tab (`string \| undefined`)                                                                                                                        |
| `subscribe({ callback, signal })` | Calls `callback(value, previousValue)` on every accepted change, never at subscribe time. Returns the unsubscribe function; aborting `signal` also unsubscribes |

In controlled mode, `subscribe` reports the accepted `value` prop, not requests that the parent rejected.

`useTabsSubscription(ref, { callback, signal })` is the hook form: it subscribes after mount and unsubscribes on unmount. An inline `callback` does not resubscribe.

```tsx
import { Tabs, useTabsSubscription, type TabsRootRef } from 'heroui-native';

const ref = useRef<TabsRootRef>(null);

useTabsSubscription(ref, {
  callback: (value) => analytics.track('settings-tab', { value }),
});

<Tabs ref={ref} defaultValue="general">
  …
</Tabs>;
```

## Performance

Each Tabs keeps its state in one internal store. Every trigger subscribes to its own "is selected" flag, so switching tabs re-renders only the previous and the next trigger and panel, plus the indicator, however many tabs there are. Trigger measurements are stored outside React too, so measuring triggers on mount does not re-render the whole Tabs.

`Tabs.Content` panels mount on their first selection and are wrapped in React's [`<Activity>`](https://react.dev/reference/react/Activity). When their tab is deselected they stay mounted but hidden (`display: none`): their state (inputs, scroll position, local `useState`) survives, their effects are cleaned up while hidden, and updates inside them run at low priority. Pass `disableActivity` to a panel to unmount it instead, for example for a heavy panel that should free memory, or one whose effects must restart from scratch.

```tsx
<Tabs.Content value="feed">…</Tabs.Content> {/* hidden, state kept */}
<Tabs.Content value="camera" disableActivity>…</Tabs.Content> {/* unmounted */}
```

Entering animations (`entering` on a child) run when a panel first mounts, not each time it is shown again.

## Hooks

### useTabs

Hook to access tabs root context values within custom components or compound components.

```tsx
import { useTabs } from 'heroui-native';

const CustomComponent = () => {
  const { value, onValueChange, nativeID } = useTabs();
  // ... your implementation
};
```

**Returns:** `UseTabsReturn`

| property        | type                      | description                                |
| --------------- | ------------------------- | ------------------------------------------ |
| `value`         | `string \| undefined`     | Currently active tab value                 |
| `onValueChange` | `(value: string) => void` | Callback function to change the active tab |
| `nativeID`      | `string`                  | Unique identifier for the tabs instance    |

`useTabs()` re-renders on every tab change. Call it only where you need the selected value during render; to react to changes without re-rendering, use [`useTabsSubscription`](#listening-to-changes).

**Note:** This hook must be used within a `Tabs` component. It will throw an error if called outside of the tabs context.

### useTabsMeasurements

> **Deprecated.** Re-renders on every trigger measurement. Tabs parts no longer use it. It will be removed in the next major version.

Hook to access tab measurements for managing tab trigger positions and dimensions.

```tsx
import { useTabsMeasurements } from 'heroui-native';

const CustomIndicator = () => {
  const { measurements, variant } = useTabsMeasurements();
  // ... your implementation
};
```

**Returns:** `UseTabsMeasurementsReturn`

| property          | type                                                    | description                                       |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------- |
| `measurements`    | `Record<string, ItemMeasurements>`                      | Record of measurements for each tab trigger       |
| `setMeasurements` | `(key: string, measurements: ItemMeasurements) => void` | Function to update measurements for a tab trigger |
| `variant`         | `'primary' \| 'secondary'`                              | Visual variant of the tabs                        |

#### ItemMeasurements

| property | type     | description                         |
| -------- | -------- | ----------------------------------- |
| `width`  | `number` | Width of the tab trigger in pixels  |
| `height` | `number` | Height of the tab trigger in pixels |
| `x`      | `number` | X position of the tab trigger       |

**Note:** This hook must be used within a `Tabs` component. It will throw an error if called outside of the tabs context.

### useTabsTrigger

Hook to access tab trigger context values within custom components or compound components.

```tsx
import { useTabsTrigger } from 'heroui-native';

const CustomLabel = () => {
  const { value, isSelected, nativeID } = useTabsTrigger();
  // ... your implementation
};
```

**Returns:** `TabsTriggerContextValue`

| property     | type                       | description                                |
| ------------ | -------------------------- | ------------------------------------------ |
| `value`      | `string`                   | The value of this trigger                  |
| `nativeID`   | `string`                   | Unique identifier for this trigger         |
| `isSelected` | `boolean`                  | Whether this trigger is currently selected |
| `isDisabled` | `boolean`                  | Whether this trigger is disabled           |
| `variant`    | `'primary' \| 'secondary'` | Visual variant of the enclosing Tabs       |

**Note:** This hook must be used within a `Tabs.Trigger` component. It will throw an error if called outside of the trigger context.
