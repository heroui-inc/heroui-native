# Tabs on the signal store

In v2 the Tabs keep their state in an internal signal store shared through React context. Switching tabs updates the previous and next triggers and panels, the indicator and any separators whose visibility changes. Before, every trigger and every panel re-rendered, and measuring the triggers on mount re-rendered the whole Tabs once per trigger.

The controlled API stays the same: `value`, `onValueChange` and the compound parts work as before. v2 adds an uncontrolled mode (`defaultValue`) and a ref that can read and listen to the selected tab.

API reference: [Tabs](../../../packages/react-native/src/components/tabs/tabs.md).

## What changed

- The selected value, a per-tab "is this tab selected" flag and the root settings live in one store per Tabs. The store is created once and is never replaced, so the context that shares it never re-renders anything.
- Each `Tabs.Trigger` subscribes once, to its own selected flag and to the root settings. `Tabs.Label` reads its trigger, not the root. Each `Tabs.Content` subscribes to its own selected flag only.
- Trigger measurements, the list width and the scroll mode live in signals instead of React state on the root. A trigger's layout wakes only the indicator (when that trigger is selected), not the whole Tabs.
- `Tabs.ScrollView` is built on Legend List (`@legendapp/list`, a new **optional peer dependency**): triggers are virtualized and recycled, the indicator follows the selected tab from the list's own layout, and `scrollToKey` aligns the selected tab against the list's viewport (it used to use the window width, so centering was off in padded layouts). The selected tab stays aligned on rotation.
- Triggers of a fixed `Tabs.List` are measured against the list synchronously before the first paint (`measureLayout` in a layout effect), then only on native layout changes (rotation, font loading). Wrapped triggers are measured correctly.
- The indicator tracks the selected tab's measurements and uses a CSS transition to move between measured tabs.
- `Tabs.ScrollView` takes a `gap` prop; a `gap-*` class on its content container no longer spaces the triggers.
- The `Tabs.ScrollView` ref adds `scrollToTab(value, { align?, animated? })`, which scrolls to a tab without selecting it. `align` takes `'nearest'` to scroll only when the tab is cut off. A far tab lands exactly where asked, also before it has been measured. New types: `TabsScrollViewRef` and `TabsScrollToTabOptions`.
- `Tabs.Separator` re-renders only when its own visibility flips.
- `value` and `onValueChange` are optional. Without `value`, the Tabs are uncontrolled and start at `defaultValue`.
- Pressing the selected tab no longer calls `onValueChange`.
- `Tabs.Content` uses React's `<Activity>`: a panel mounts on its first selection, and when its tab is deselected it stays mounted but hidden, so its state survives. Its effects are cleaned up while hidden. `disableActivity` on a panel unmounts it instead.
- `forceMount` is removed from `Tabs.Content`. Activity replaces it.
- The root ref is the native view plus two methods: `getValue()` and `subscribe({ callback, signal? })`. The new `useTabsSubscription(ref, { callback, signal? })` hook is the hook form of `subscribe`.
- `forwardRef` is gone from every part. `ref` is a regular prop.
- `Tabs.Trigger` calls an `onLayout` passed to it. In v1 the prop replaced the internal one and broke the indicator.
- New exported types: `TabsRootRef`, `TabsValue`, `TabsSubscribeOptions`, `TabsVariant`, `TabsContextValue` and `TabsTriggerContextValue`.
- `useTabsTrigger()` also returns `isDisabled` and `variant`. Like every public hook, it returns plain values: the store behind the Tabs is internal and is not exposed.
- `useTabsMeasurements()` is deprecated. It still works, but re-renders on every trigger measurement.

## Why

In v1 the parent owned the value, and the Root put it into a context together with `onValueChange`. That context got a new value on every change, and the measurements lived in React state on the root:

- **Every tab change re-rendered every trigger and panel.** Each Trigger and Content read the root context to compare its own value with the selected one, so selecting one tab re-rendered all of them. Only two tabs actually change.
- **Mounting re-rendered the whole Tabs once per trigger.** Each trigger's `onLayout` wrote its measurements into root state, so N triggers caused N re-renders of the whole tree right after mount.
- **The scroll view and every separator re-rendered on each change**, even when nothing about them changed.
- **There was no uncontrolled mode.** The value always went through the parent, which re-renders the screen that owns it on every tab change.

Before and after, when the user taps tab "c" while "a" is selected:

```
v1: parent state changes → new context value → every trigger, label and panel re-renders
    Trigger a ✓   Trigger b ✗   Trigger c ✓   Trigger d ✗   …   (✗ = wasted re-render)

v2: store.value 'a' → 'c' → only the flags of 'a' and 'c' change
    Trigger a ✓ (deselected)   Trigger c ✓ (selected)   Indicator ✓   others untouched
```

## What improved

- **A tab change re-renders only what changes**, however many tabs there are.
- **Mounting no longer re-renders the Tabs per trigger.** Measurements land in the store; only the indicator follows the selected trigger.
- **The selected tab can be read and watched without re-rendering**, through `ref.current.getValue()`, `ref.current.subscribe()` or `useTabsSubscription`.
- **The Tabs can be uncontrolled**, so switching tabs does not re-render the screen.

These measurements predate the migration to `signals` and `react-store`. They compare v1 with the original v2 signal implementation on a low-end Android phone (Redmi 25128RN17Y, Unisoc UMS9230E, Android 16) and the iOS simulator (iPhone 18 Pro). Release builds, 60 tabs in a `Tabs.ScrollView`, median of 12 tab switches, press → commit.

| Tab switch                    | React Compiler | Android v1              | Android v2              | iOS sim v1 | iOS sim v2 |
| ----------------------------- | -------------- | ----------------------- | ----------------------- | ---------- | ---------- |
| Controlled, memoized children | off            | 45.9 ms (60 re-renders) | 23.0 ms (2 re-renders)  | 20.4 ms    | 10.1 ms    |
| Controlled, inline children   | off            | 46.2 ms (60 re-renders) | 58.6 ms (62 re-renders) | 19.4 ms    | 24.8 ms    |
| Uncontrolled (`defaultValue`) | off            | n/a                     | 22.5 ms (2 re-renders)  | n/a        | 10.2 ms    |
| Controlled, memoized children | on             | 31.2 ms                 | 23.3 ms                 | 10.9 ms    | 9.6 ms     |
| Controlled, inline children   | on             | 29.3 ms                 | 23.1 ms                 | 12.3 ms    | 11.2 ms    |
| Uncontrolled (`defaultValue`) | on             | n/a                     | 21.0 ms                 | n/a        | 10.6 ms    |

| Mount, React Compiler off          | Android v1                | Android v2 | iOS sim v1 | iOS sim v2 |
| ---------------------------------- | ------------------------- | ---------- | ---------- | ---------- |
| Trigger renders until settled      | 120 (60 + layout cascade) | 60         | 120        | 60         |
| Time until the last trigger render | 133–138 ms                | 46 ms      | 35–62 ms   | 9 ms       |

With React Compiler on, mount is the same in v1 and v2 (about 71 ms commit on Android).

`<Activity>` on panels (low-end Android, Release, three panels of 300 rows each, median of 12 switches): switching back to a panel already visited takes **111 ms** with Activity (the panel is shown again) and **345 ms** with `disableActivity` (the panel mounts again). The first visit costs the same either way (about 310–460 ms), since panels mount lazily. The price is memory: a visited panel keeps its native views while hidden.

With inline children and no React Compiler, the parent's re-render re-creates every trigger and panel, so they all re-render either way, and each store-backed part costs a little more than a context read. Keep `Tabs` uncontrolled, memoize the children, or enable React Compiler to get the faster path.

These stay the same:

- `value`, `onValueChange` and `variant`.
- The compound structure, the `Tabs.Trigger` render function `({ isSelected, value, isDisabled }) => …` and `Tabs.ScrollView`'s `scrollAlign`.
- `useTabs()` and `useTabsTrigger()`. `useTabs()` still re-renders on every change, so call it only where you need the selected value during render.

## How it affects your app

| Area                        | Impact                                                                                                                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tabs.ScrollView`           | Needs `@legendapp/list` (>= 3.7.0) installed; throws a clear error without it. Use `gap` instead of a `gap-*` content class. `maintainVisibleContentPosition` is not accepted.                        |
| `Tabs.Content` `forceMount` | Removed. Panels keep their state through `<Activity>` once they have been shown.                                                                                                                      |
| Hidden panels               | Stay mounted after their first selection. Their effects stop while hidden and run again when shown; `entering` animations run only on the first mount. Use `disableActivity` for v1-style unmounting. |
| Pressing the selected tab   | No longer calls `onValueChange`. Code that relied on it (for example "scroll to top on re-press") needs `onPress` on the trigger.                                                                     |
| Root ref                    | It is still the native view, with `getValue()` and `subscribe()` added. Type it as `TabsRootRef`.                                                                                                     |
| `useTabsMeasurements`       | Deprecated. It re-renders on every measurement. It will be removed in the next major version.                                                                                                         |
| `useTabs().value`           | Typed `string \| undefined`: uncontrolled Tabs without `defaultValue` select nothing.                                                                                                                 |

### Optional native pager

For horizontal gestures on Android and iOS, wrap the panels in a bounded
`Tabs.Pager` and install `react-native-pager-view`. The trigger strip can
still use Legend List. Unlike standalone Activity panels, visited pages
keep running effects while offscreen. See the [pager example](../../../packages/react-native/src/components/tabs/tabs.md#swipeable-pages-android-and-ios).

Keep `value`, `defaultValue`, `onValueChange` and the ref on `Tabs` when
adding a pager. The pager follows the root's accepted selection. Subscribe
once at the root to observe both presses and swipes. A controlled parent
can reject a request without publishing it to subscribers.

In both modes, put a vertical `ScrollView`, `FlatList` or `LegendList`
directly inside each `Tabs.Content`. Give the panel a bounded height.
`Tabs.ScrollView` scrolls the horizontal trigger strip. See the
[vertical list example](../../../packages/react-native/src/components/tabs/tabs.md#vertical-lists-inside-panels).

## Migration

1. If you use `Tabs.ScrollView`, install Legend List and move spacing to `gap`:

   ```bash
   npm install @legendapp/list
   ```

   ```tsx
   // v1
   <Tabs.ScrollView contentContainerClassName="gap-1">…</Tabs.ScrollView>

   // v2
   <Tabs.ScrollView gap={4}>…</Tabs.ScrollView>
   ```

2. Remove `forceMount` from `Tabs.Content`. Panels keep their state on their own now:

   ```tsx
   // v1
   <Tabs.Content value="profile" forceMount>
     <ProfileForm />
   </Tabs.Content>;

   // v2: ProfileForm keeps its state while another tab is selected
   <Tabs.Content value="profile">
     <ProfileForm />
   </Tabs.Content>;
   ```

   If a panel relied on unmounting (an effect that must restart, a camera or video that must be released, a form that must reset), pass `disableActivity`:

   ```tsx
   <Tabs.Content value="scanner" disableActivity>
     <Camera />
   </Tabs.Content>
   ```

3. If you handled a press on the already selected tab in `onValueChange`, move it to the trigger's `onPress`:

   ```tsx
   <Tabs.Trigger value="feed" onPress={() => feedRef.current?.scrollToTop()}>
     <Tabs.Label>Feed</Tabs.Label>
   </Tabs.Trigger>
   ```

4. If you only controlled `value` to know which tab is selected, switch to the ref and let the Tabs stay uncontrolled:

   ```tsx
   // v1: the whole screen re-renders on every tab change
   const [tab, setTab] = useState('general');

   useEffect(() => {
     analytics.track('settings-tab', { tab });
   }, [tab]);

   <Tabs value={tab} onValueChange={setTab}>
     …
   </Tabs>;

   // v2: nothing outside the Tabs re-renders
   import { Tabs, useTabsSubscription } from 'heroui-native';
   import type { TabsRootRef } from 'heroui-native';

   const ref = useRef<TabsRootRef>(null);

   useTabsSubscription(ref, {
     callback: (tab) => analytics.track('settings-tab', { tab }),
   });

   <Tabs ref={ref} defaultValue="general">
     …
   </Tabs>;
   ```

5. Replace `useTabsMeasurements()` in custom parts. For the selected tab use `useTabs()`; for a custom indicator, keep `Tabs.Indicator` and style it with `className` or children.

## Indicator and separator animations

See the shared [animation rules](../animations.md).

- `Tabs.Indicator`: its size and offset still come from the measurement of the selected tab; every other look is a class. `animation` is one `Motion` (default spring `{ 180, -0.42 }`) with keys `width`, `height` (layout, `Motion | boolean`) and `transform`.
- `Tabs.Separator` carries `data-visible`; its hidden look is a class. `animation` times `opacity` (default 200 ms).
- The Tabs root takes `'disable-all'`.
- A tab selected before it was measured, or a list whose width drops to 0, places the indicator without animating.
- Removed: `isAnimatedStyleActive` on the indicator and the separator.
- `Tabs.Trigger` and `Tabs.Label` carry `data-selected`, `data-pressed`, `data-disabled` and are animated (`animation` prop): the label's selected color now fades instead of switching at once. The `tabs__label--is-selected` classes and the trigger's `disabled:` class are gone; both looks are `data-*` rules. `Tabs.Indicator` carries `data-ready` (the selected tab is measured), `Tabs.Content` carries `data-selected`. Trigger render props hold `isPressed`.

### Migrating animation props

| v1                                                                   | v2                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Indicator `width` / `height` / `translateX`: `{ type, config }` each | `animation={{ duration, bounce }}` with `width` / `height` / `transform` keys |
| Separator `opacity.value` / `.timingConfig`                          | classes on `data-[visible=…]` / `animation={{ duration }}`                    |
| `isAnimatedStyleActive={false}`                                      | Remove                                                                        |

```tsx
// v1
<Tabs.Indicator animation={{ width: { type: 'spring', config: { damping: 30 } }, translateX: { type: 'timing', config: { duration: 200 } } }} />

// v2
<Tabs.Indicator animation={{ duration: 220, bounce: 0.1, width: { duration: 200, easing: 'ease-out' } }} />
```
