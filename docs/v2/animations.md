# Animations: className decides the look, `animation` decides the motion

In v2, `className` decides what each state of a component looks like, and the `animation` prop only decides how it moves between states. State changes and loops run as Reanimated CSS transitions and keyframes. Worklets stay only for motion that follows a finger, a scroll position or a timer.

## What changed

- **Every state is a data attribute.** Each part carries its runtime state (`data-selected`, `data-pressed`, `data-open`, `data-dragging`…), always `true` or `false`, including labels and icons inside it. The look of each state is a class: `data-[selected=true]:bg-success`. The full contract and the attributes of every part: [Data attributes](./data-attributes.md).
- **No property is reserved for animation.** `isAnimatedStyleActive` is removed from every part, and so are the "occupied by animations, cannot be set via className" notes. Where a library worklet still drives a property (a gesture, a measured position), it runs on an internal view, or the app's own worklet takes the property over.
- **One `animation` shape across the library.** A curve `{ duration, easing, delay }` or a spring `{ duration, bounce, delay }`; `false` turns a part's motion off; `'disable-all'` on a compound root turns it off for every part inside. Property keys retime one property (`{ transform: { duration: 222, bounce: -0.06 } }`), turn it off (`{ opacity: false }`) or opt a layout property in (`{ width: true }`).
- **Values left `animation`.** v1's `value`, `timingConfig`, `springConfig`, `{ type, config }`, `speed`, `state` and `'disabled'` are gone. Values are classes; timings are `Motion`.
- **Presence takes a timing per direction.** `entering` / `exiting` (and `layout` where a part has one) take a `Motion` (the part's default animation, moving that way) or a Reanimated preset that replaces it. Popup content and overlays take a timing only: their looks are `data-open` classes (see [Popups](./popups.md)).
- **Colors come from classes, not JavaScript.** Highlights, ripples, icon colors (`iconProps.colorClassName`) and gradients (`classNames.highlight`, `classNames.shadow`) are classes.
- **Gesture releases continue the finger's speed** (Dialog, Toast).
- **Development warnings** for classes and keys that do nothing (see [Development warnings](#development-warnings)).
- **Public motion helpers** for packages built on heroui-native (see [Building your own parts](#building-your-own-parts)).

## Why

- **The API was inconsistent.** Six config shapes for the same idea, three forms of `entering`, four ways to disable (`false`, `'disabled'`, `'disable-all'`, `{ state }`), about 115 settings in total.
- **className and animation fought.** An animated style always wins over className. Fourteen components documented "occupied" properties; 27 parts had `isAnimatedStyleActive`, which turned the animation off just so the part could be styled. State colors lived in the animation config or were computed in JavaScript from the theme.
- **Worklets ran where CSS fits.** About two thirds of the 37 `useAnimatedStyle` sites only reacted to React state or ran a loop, and paid worklet setup per render and work per frame. Some animated layout properties every frame (Switch thumb `start`, OTP caret `height`).

## The API

```ts
type Motion =
  | { duration?: number; easing?: CSSTimingFunction; delay?: number } // a curve
  | { duration?: number; bounce: number; delay?: number }; // a spring

// A part with state changes (CSS transitions)
animation?: false | (Motion & {
  [visualProperty]?: Motion | false;   // colors, opacity, transform, radii, shadow…
  [layoutProperty]?: Motion | boolean; // width, height, margins…: only when named
});

// A compound root adds 'disable-all'
animation?: false | 'disable-all' | (Motion & …);

// A part that mounts and unmounts
animation?: false | (Motion & {
  entering?: Motion | EntryOrExitLayoutType;
  exiting?: Motion | EntryOrExitLayoutType;
  layout?: Motion | LayoutAnimation; // where the part has one
});

// A loop (Spinner, Skeleton, OTP caret): the timing of one cycle
animation?: false | Motion;
```

- A spring is `duration` (its perceived period, SwiftUI's convention) plus `bounce` (`0` no overshoot, above `0` bouncy, below `0` sluggish; -1 to 1 exclusive). It compiles once into a CSS `linear()` curve, so it costs the same per frame as a curve.
- The top-level timing applies to every property the part animates. A property key changes one property and is merged with the top-level timing field by field.
- **Every visual property animates by default**, so a state class the app adds (`data-[selected=true]:border-success`) animates with no prop. The part's own properties keep tuned timings; the rest use `{ duration: 200, easing: 'ease-out' }`.
- **Layout properties animate only when named** (`{ width: true }` or a timing), because they re-lay out every frame.
- `false` on a part, a root's `'disable-all'`, the global setting and the OS Reduce Motion setting all turn motion off. Motion off sets `transitionProperty: 'none'`, so a `transition-*` class can't bring it back.
- Each part's types list only the keys that do something on it, and autocomplete documents the part's own keys (`Switch: the press squeeze`).

## Rules for styling with motion

1. **A key times a change; it doesn't make one.** `animation={{ borderColor: … }}` only times a border color that className (or the part) sets.
2. **Give a state's property a value in the base state too** (`border-transparent data-[selected=true]:border-success`). A color that appears from nothing animates from black. Transform and opacity are fine: they start from the identity.
3. **Keep the transform shape constant across states** (`scale-100` in the base). `transform` is one property: scale, rotation and translation on one view share one timing.
4. **Use Tailwind `scale-*` / `rotate-*` utilities**, not raw scale strings (Uniwind divides string scales by 100).
5. **Animate a corner from an explicit radius** (`rounded-[10px]`), not `rounded-full` (9999px), or the morph only shows in its last frame.
6. **No timing classes and no Uniwind state variants on animated parts.** `duration-*`, `ease-*`, `transition-*` do nothing (timing is `animation`); `active:`, `disabled:`, `focus:` don't apply (use `data-[pressed=true]:`, `data-[disabled=true]:`).
7. **The app's `style` wins over everything**, and a `useAnimatedStyle` in `style` takes over the properties it animates: the part stops animating them.

## How it works

| Kind of motion                                   | Engine                                                | Parts                                                                                                         |
| ------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| State change (selected, pressed, open, loaded)   | Reanimated CSS transition                             | Switch, Checkbox, Radio, Button, Tabs, indicators, Menu.Item, popup content and overlays (entrance and exit)… |
| Loop                                             | Reanimated CSS keyframes                              | Spinner, Skeleton, OTP caret                                                                                  |
| Presence (mount and unmount)                     | Reanimated layout animations (`entering` / `exiting`) | Description, FieldError, Accordion content, Spinner, Skeleton content                                         |
| Driven by a finger, a scroll position or a timer | Worklets                                              | Toast stack and swipe, Dialog swipe, Slider drag, ScrollShadow, BottomSheet, Ripple                           |

- **The bridge** (`createMotionComponent`): `withUniwind` resolves `className` (with `data-*` matching) before Reanimated sees the style, then layers the library's values in a fixed order: base, className, transition, the part's resolved values, the app's `style`. A part re-renders only when a value it shows changes (memoized, children through a slot, stable callbacks).
- **Library state rules** live in `@layer components` in `packages/react-native/src/styles/components/*.css`; app utilities sit in a later layer and always win.
- **Values that arrive after mount** (a measured size) don't animate their first placement: transitions stay off until the part is placed.
- **The first render carries no transition.** A view that just mounted has nothing to transition from, yet Reanimated processes its whole transition config anyway. So a part mounts with transitions off, and the render that first changes a value brings the transition with it: that change animates as usual. A part whose `style` has pseudo-selector values (`':active'`) keeps its transition from the start, because Reanimated registers those on mount. The checkbox's tick follows the same idea: it is a plain path until its first change.

  Mount time of 50 instances (iPhone 17 simulator, Release build, median, two runs averaged):

  | Component               | v1      | v2 before | v2 now  |
  | ----------------------- | ------- | --------- | ------- |
  | Button                  | 37.6 ms | 30.8 ms   | 23.1 ms |
  | Checkbox                | 41.7 ms | 42.4 ms   | 27.5 ms |
  | ControlField (checkbox) | 56.2 ms | 53.6 ms   | 39.8 ms |
  | Switch                  | 27.2 ms | 21.9 ms   | 17.9 ms |
  | Accordion               | 37.3 ms | 31.5 ms   | 28.8 ms |
  | RadioGroup              | 31.3 ms | 48.4 ms   | 38.5 ms |
  | TagGroup                | 6.9 ms  | 23.4 ms   | 16.9 ms |

  RadioGroup and TagGroup still mount slower than in v1. An animated part costs about 0.2 ms to mount, against 0.02 ms for a plain view with a className.

- **Gesture releases** use real physics springs with the finger's velocity.

## Default timings

v1's feel, in v2 terms. Durations are multiples of 5 ms. v1 timings without an easing used Reanimated's default curve, which v2 writes as `cubic-bezier(0.455, 0.03, 0.515, 0.955)`.

| Part                                                                   | Property / motion               | Default                                                                                                                                                              |
| ---------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Switch                                                                 | `backgroundColor` / `transform` | 175 ms `ease` / 150 ms                                                                                                                                               |
| Switch.Thumb                                                           | `transform` (travel) / color    | spring `{ 222, -0.06 }` / 175 ms `ease`                                                                                                                              |
| Checkbox                                                               | `transform` (press)             | 150 ms                                                                                                                                                               |
| Checkbox.Indicator                                                     | `opacity`, `transform` / radius | 100 ms / 50 ms                                                                                                                                                       |
|                                                                        | `check` (stroke)                | 150 ms `ease-out`, 100 ms delay                                                                                                                                      |
| Radio.IndicatorThumb                                                   | `transform` / `opacity`         | 250 ms `ease-out` / instant                                                                                                                                          |
| PressableFeedback scale / highlight                                    | `transform` / `opacity`         | 300 ms `ease-out` / 200 ms                                                                                                                                           |
| Ripple                                                                 | wave                            | 1000 ms, scaled by size                                                                                                                                              |
| Menu.Item                                                              | `backgroundColor`, `transform`  | 150 ms                                                                                                                                                               |
| Tabs.Indicator                                                         | `width`, `height`, `transform`  | spring `{ 180, -0.42 }`                                                                                                                                              |
| Tabs.Separator                                                         | `opacity`                       | 200 ms                                                                                                                                                               |
| Accordion.Indicator                                                    | `transform`                     | 300 ms `ease-out`                                                                                                                                                    |
| Accordion                                                              | `layout` / content in, out      | spring `{ 315, 0.125 }` / 200 ms                                                                                                                                     |
| Select, SubMenu trigger indicators                                     | `transform`                     | spring `{ 395, -0.1 }`                                                                                                                                               |
| SubMenu.Content (the card)                                             | entrance / exit                 | card `opacity` 60 ms `ease-out`, rows `opacity` 150 ms after 40 ms, `transform` spring `{ 300, 0.1 }` / `opacity` 100 ms after 100 ms, `transform` 150 ms `ease-out` |
| Avatar.Image / Fallback                                                | fade in                         | 200 ms `ease-in`                                                                                                                                                     |
| Slider.Thumb knob                                                      | `transform`                     | spring `{ 315, 0.25 }`                                                                                                                                               |
| Popover / Select / Menu content (popover presentation)                 | entrance / exit                 | `opacity` 150 ms `ease-out`, `transform` spring `{ 300, 0.1 }` / 150 ms `ease-out`                                                                                   |
| Popover / Menu triggers                                                | `transform` (the open look)     | spring `{ 300, 0.1 }`                                                                                                                                                |
| Dialog content, and the dialog presentation of Popover / Menu / Select | entrance / exit                 | 200 ms `ease-out` / 150 ms `ease-in`                                                                                                                                 |
| Popup overlays                                                         | fade in / out                   | 200 ms / 150 ms (`ease-in-out`)                                                                                                                                      |
| Spinner / Spinner.Indicator                                            | in, out / turn                  | 200 ms, 100 ms / 910 ms `linear`                                                                                                                                     |
| Skeleton                                                               | shimmer / pulse / content fade  | 1500 ms `linear` / 1000 ms / 300 ms                                                                                                                                  |
| InputOTP.SlotValue / SlotCaret                                         | flip in, out / blink            | 250 ms / 500 ms per half                                                                                                                                             |
| Description / FieldError                                               | in, out                         | 150 ms, 150 ms / 150 ms, 100 ms                                                                                                                                      |
| ScrollShadow                                                           | hide fade                       | 200 ms                                                                                                                                                               |
| Toast                                                                  | stack / wiggle / exit           | 300 ms / 125 ms / 150 ms                                                                                                                                             |

## Development warnings

In development the library warns once per case:

- a timing class (`duration-*`, `ease-*`, `delay-*`, `transition-*`) on an animated part;
- a Uniwind state variant (`active:`, `disabled:`, `focus:`) on an animated part, with the data attribute to use;
- an `animation` key for a property the part's style has no value for (`animation.borderColor has no effect on this part (className "…")`). Transform and opacity are exempt. The check runs after mount and only when the timing changes; in production it is a no-op.

## Building your own parts

`heroui-native/hooks`: `useMotionTransition`, `useMotionRootDisabled`, `useMotionPresence`, `useMotionLoop`, `usePressState`.
`heroui-native/utils`: `createMotionComponent`, `springToCurve`, the worklet helpers (`toWorkletMotion`, `animateTo`, `toSpringPhysics`, `toWorkletEasing`, `withLayoutMotion`, `scaleFadeLayoutAnimation`), `mergeMotion`, `pickMotion`, `isMotion`, `layerMotion`, `resolvePressableStyle`, `BASE_MOTION`, `EASE_IN_OUT_QUAD`, `VISUAL_PROPERTIES`, `LAYOUT_PROPERTIES`, and the motion types (`Motion`, `MotionAnimation`, `MotionDefaults`, `MotionLayer`, `WithDisableAll`…).
`heroui-native/contexts`: `AnimationSettingsProvider` and `useAnimationSettings`, unchanged.

```tsx
const MotionView = createMotionComponent(View);

const PILL_MOTION: MotionDefaults<'backgroundColor' | 'transform'> = {
  backgroundColor: { duration: 150 },
  transform: { duration: 315, bounce: 0.25 },
};

function Pill({
  isActive,
  animation,
}: {
  isActive: boolean;
  animation?: MotionAnimation;
}) {
  const transition = useMotionTransition({
    animation,
    defaults: PILL_MOTION,
    isAllAnimationsDisabled:
      useAnimationSettings()?.isAllAnimationsDisabled ?? false,
  });
  const motionLayer = useMemo(() => ({ transition }), [transition]);

  return (
    <MotionView
      className="bg-default scale-100 data-[active=true]:bg-accent data-[active=true]:scale-105"
      data-active={isActive}
      motionLayer={motionLayer}
    />
  );
}
```

## Known limitations

- **JS blocked in the tap's task.** When JavaScript is blocked inside the same task as the commit (a heavy synchronous effect or store update right after a tap), Reanimated holds its UI updates until React mounts that commit: the transition starts, freezes for the block, then jumps. Move heavy work out of the tap (`setTimeout`, `startTransition`, `InteractionManager`). A "commit first, call `onChange` in the next task" fix was prototyped and dropped: it made `onSelectedChange` asynchronous.
- **An interrupted CSS transition restarts at zero velocity.** Hard to notice at 150–300 ms.
- **Presence easings `linear(…)` / `steps(…)`** have no worklet form and fall back to the default curve, with a warning.
- **The bridge relies on `withUniwind` over Reanimated components**, which Uniwind doesn't document. A contract test runs the real `withUniwind` and store, so a breaking Uniwind update fails the tests. Untested under Uniwind Pro.

## Open

- A benchmark screen (100 instances, Release build): mount, re-render, UI and JS frame times, v1 against v2.
- Uniwind: test under Pro; ask the maintainers whether `withUniwind` over `Animated.createAnimatedComponent` is supported.
- Not checked yet: fast repeated toggles, re-render cost of `data-pressed` in long lists, CSS transitions on SVG.
- Gaps found by writing app examples against the API:
  - `InputOTP.Slot` carries its states (`data-active`, `data-filled`, `data-invalid`, `data-disabled`) but is not animated: its outline changes at once. (`Tabs.Trigger`, `Tabs.Label`, `Button.Label` and `RadioGroup.Item` are animated now, see [Data attributes](./data-attributes.md).)
  - No exit for `Avatar.Fallback`; ScrollShadow animates only hiding; the Slider thumb container and a tap on the track don't animate.
  - State transitions have no timing per direction (a `delay` applies both ways).
  - `useDialogAnimation().progress` moves only during a swipe; `useBottomSheetAnimation()` works only inside the sheet; BottomSheet `'disable-all'` doesn't reach `resize()` or native dismissals.
  - Popup content and overlays: the entrance and the exit are both CSS transitions between the `data-open` looks; `entering` / `exiting` take a timing for one direction, not a preset (see [Popups](./popups.md)).
  - `Avatar.Fallback` shows for a frame before a cached image (primitive status starts as `error`).
  - `InputOTP.SlotValue` adds a fixed wrapper fade; `Description` timings do nothing without `hideOnInvalid`; `SkeletonGroup`'s `'disable-all'` can be overridden by an item; Spinner `isLoading` doesn't run the root's presence.
  - Dialog `animation={false}` and Reduce Motion also turn off swipe-to-dismiss (Toast keeps its gesture).

## Decided against

| Idea                                                             | Why not                                                                |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Named presets (`'fast'`, `'bouncy'`)                             | A duration says it directly.                                           |
| Timing in className (`duration-300`, `transition-*`)             | Fights Uniwind; Uniwind Pro swaps components when it sees them.        |
| Narrowing `animation` keys to each part's own properties         | Would block retiming properties the app animates with its own classes. |
| Commit-first toggles (visual first, `onChange` in the next task) | Makes `onSelectedChange` async; flickers for parents that save async.  |
| Carrying over every v1 knob                                      | Values move to classes, timings fold into one shape, duplicates go.    |
