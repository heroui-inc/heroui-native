# Animations in v2

**Status:** design agreed, in progress. Not released.
**Prototype:** `SwitchV2` in [`src/components/switch/v2/`](../../../src/components/switch/v2/), the shared helpers in [`src/helpers/internal/motion/`](../../../src/helpers/internal/motion/), and the example screen **Components → Switch v2 (className-first)**.
**Migration plan:** [migration-plan.md](./migration-plan.md).
**Platforms:** iOS and Android. Web is out of scope for this work.

In v2, `className` decides what each state of a component looks like, and the `animation` prop only decides how it moves between states. State changes and loops run on Reanimated CSS transitions and keyframes. Worklets stay only for motion that follows a finger or a scroll position.

## What changed

- **Every animated state is a data attribute.** A part that animates exposes the state it animates on, such as `data-selected`, `data-pressed` or `data-open`. The look of each state is a class, so you style it like anything else: `data-[selected=true]:bg-success`.
- **No property is reserved for animation any more.** The "occupied by animations and cannot be set via className" notes and `isAnimatedStyleActive` go away from every part that animates through CSS.
- **One `animation` shape across the library:** `{ duration, easing, delay }` for a curve, `{ duration, bounce, delay }` for a spring, `false` to turn motion off, and `'disable-all'` on a compound root to turn it off for every part inside. Every visual change animates without configuration; keys are style properties that retime one (`{ transform: { duration: 222, bounce: -0.06 } }`), turn one off (`{ opacity: false }`) or opt a layout property in (`{ width: true }`).
- **State changes and loops run natively.** Reanimated CSS transitions and keyframes replace `useAnimatedStyle` for everything that reacts to React state (selected, pressed, open, loaded) and for loops (Spinner, Skeleton, the OTP caret).
- **Springs become CSS.** A spring is `duration` plus `bounce`. It is compiled once into a CSS `linear()` curve, so it costs the same per frame as an ordinary curve.

## Why

v1 had three problems.

**The API was inconsistent.**

- Six config shapes for the same idea: `{ value, timingConfig }`, `{ value, springConfig }`, `{ type, config }`, flat `{ duration, speed, easing }`, `{ value, duration }`, and the ripple's own keys.
- Three forms of `entering`: `{ entering: { value } }`, `{ entering }`, and `{ wrapper: { entering } }`.
- Four ways to disable: `false`, `'disabled'`, `'disable-all'`, `{ state }`.
- Names that did not match the behavior (Switch's `left` animated `start`), and documented defaults that drifted from the code.

**Worklets ran where CSS fits better.**

- 37 `useAnimatedStyle` sites, and about two thirds of them only reacted to React state or ran a loop; the rest follow a gesture or a scroll position. A state trigger cannot start before the React commit anyway, and the worklet still costs setup on every render and work on every frame.
- Loops (Spinner, Skeleton, the OTP caret) ran on the UI thread through `withRepeat`.
- Layout properties animated on every frame: the Switch thumb's `start`, the OTP caret's `height`, SubMenu's height plus margins and padding.

**className and animation fought.**

- An animated style always wins over className. Fourteen components documented "occupied" properties. 27 parts exposed `isAnimatedStyleActive`, which turned the animation off entirely just so the part could be styled.
- State colors lived in the animation config (`animation.backgroundColor.value`) or were computed in JavaScript from the theme (Button, Menu, Skeleton), so they could not be changed with a class.

## How it works

### Five kinds of motion, one engine each

| Kind of motion                                                                                                                               | Examples                                                                                                         | Engine                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **State change**                                                                                                                             | selected, pressed, open, loaded                                                                                  | Reanimated CSS transition                             |
| **Loop**                                                                                                                                     | Spinner, Skeleton, OTP caret                                                                                     | Reanimated CSS keyframes                              |
| **Presence** (mount and unmount)                                                                                                             | FieldError, Description, Accordion content, overlays                                                             | Reanimated layout animations (`entering` / `exiting`) |
| **Continuous, driven by a finger, a scroll position or a frame clock**                                                                       | Toast swipe, Dialog swipe, Slider drag, ScrollShadow, BottomSheet, Ripple; carousels, wheel pickers, live charts | Worklets (`useSharedValue` + `useAnimatedStyle`)      |
| **Choreographed**: one progress value drives several elements, switches at a threshold mid-flight, or must report completion or be cancelled | a card flip whose faces swap at the midpoint, a hold-to-confirm button, a morph between measured sizes           | Worklets                                              |

The rule: a plain transition between two states that React state triggers is CSS. A motion that follows a finger, a scroll position or a clock, or that needs logic while it runs (thresholds, completion, cancellation), is a worklet. Real physics springs run only when a gesture is released, and they take the gesture's velocity.

### The bridge from className to Reanimated

Reanimated only sees the `style` prop of the animated component. A plain `<Animated.View className="…">` resolves `className` further down, inside the Uniwind-wrapped host view, so Reanimated never sees the value change and nothing transitions.

`createMotionComponent(Component)` ([source](../../../src/helpers/internal/motion/create-motion-component.tsx)) solves that:

1. `withUniwind` resolves `className` into `style` before Reanimated sees it. It matches `data-*` selectors against the component's own props.
2. The resolved style reaches `Animated.createAnimatedComponent(Component)`, which runs the transitions.
3. `className` is not forwarded further, so the style is resolved once.

```tsx
const MotionSwitchRoot = createMotionComponent(SwitchPrimitives.Root);

<MotionSwitchRoot
  className={rootClassName} // includes data-[selected=true]:… rules
  style={[transitionStyle, style]} // timing from the `animation` prop
  data-selected={isSelected}
  data-pressed={isPressed}
  data-disabled={isDisabled}
/>;
```

The library's default state rules live in `@layer components` ([switch-v2.css](../../../src/styles/components/switch-v2.css)). Uniwind ranks rules the way the CSS cascade does: layer first, then specificity, then order. User utilities sit in a later layer, so `data-[selected=true]:bg-success` always beats the library's `[data-selected='true']` rule.

### Transition timing

`useMotionTransition` ([source](../../../src/helpers/internal/motion/use-motion-transition.ts)) turns a part's `animation` prop and its library defaults into Reanimated's `transitionProperty`, `transitionDuration`, `transitionTimingFunction` and `transitionDelay`.

- It **always owns the transition props**. When motion is off it sets `transitionProperty: 'none'`, so a `transition-*` class in `className` can never bring motion back.
- It is memoized on primitive inputs, so Reanimated does not reconfigure the transition on renders that do not change it.
- Motion turns off when the part's `animation` is `false`, when a compound root sets `'disable-all'`, when the global provider disables animations, and when the OS asks to reduce motion.

Defaults per part are constants in the component's `*.constants.ts` (which properties transition, the duration, the easing). They are not classes.

### Springs: `duration` + `bounce`

A spring uses the same object as a curve. The `bounce` key makes it a spring:

```tsx
<Switch.Thumb animation={{ duration: 250, easing: 'ease-out' }} />  // a curve
<Switch.Thumb animation={{ duration: 250, bounce: 0.15 }} />        // a spring
```

- `duration` is the spring's perceived speed, its natural period (SwiftUI's convention). It is not a stopwatch: a spring keeps settling after it, and the transition runs for the real settle time.
- `bounce` is `0` for no overshoot, above `0` for bouncy, and below `0` for sluggish. Valid range: -1 to 1, exclusive.
- The spring is compiled once per config into a Reanimated `linear(...points)` curve plus its settle time, and cached. There is no JavaScript per frame.
- The solver is ported from Tamagui (MIT, `code/core/style-grammar/src/runtime/spring.ts`), with attribution.
- v1's spring configs convert to the same feel. The Switch thumb (stiffness 1600, damping 120, mass 2) becomes about `{ duration: 222, bounce: -0.06 }`.

The one thing CSS loses is velocity when a transition is interrupted mid-flight: the new transition starts from the current position at zero velocity. At 150 to 300 ms this is hard to notice.

### Loops

Spinner, Skeleton and the OTP caret use [Reanimated CSS animations](https://docs.swmansion.com/react-native-reanimated/docs/css-animations/overview/): keyframes in `animationName` on the part's `style`, with `animationIterationCount: 'infinite'` (and `animationDirection: 'alternate'` for the pulse). They run natively once started, and a change of duration or easing goes through `style` without restarting anything. Only transform and opacity animate: the caret blinks with `scaleY` instead of `height`.

The keyframes are defined inside each component. Users only set `animation={{ duration, easing }}`.

These are not Reanimated's `Keyframe` layout animations, which run once on mount or unmount and cannot loop.

### Presence

Mount and unmount animations stay on [Reanimated layout animations](https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/keyframe-animations/): predefined builders (`FadeIn`, `ZoomIn`…) or a custom `new Keyframe({…})` in `entering` / `exiting`. Exiting can only be done that way, because a CSS animation lives in the `style` of an element that is already gone. A layout animation is one native animation with no per-render cost. What changes is the shape: `entering` and `exiting` sit directly in the same `animation` object everywhere.

One exception: the entrance of popover-presented content (Popover, Select, Menu) is a CSS transition on `data-ready`, because the content can only appear once it has been measured and positioned. Its exit stays a layout animation.

### Disabling and Reduce Motion

- `animation={false}` turns off one part. `animation="disable-all"` on a compound root turns off the root and every part inside. Both are unchanged from v1.
- The global provider setting and the OS Reduce Motion setting turn off every animation, as in v1.
- Reanimated's `ReduceMotion` option has no effect on CSS transitions, so the motion helpers read the global setting and drop the transition themselves. Worklets follow the OS setting on their own.

## Public API

```ts
type MotionCurve = {
  duration?: number;          // ms
  easing?: CSSTimingFunction; // 'ease-out', cubicBezier(…), linear(…), steps(…)
  delay?: number;             // ms
};

type MotionSpring = {
  duration?: number;          // perceived period, ms
  bounce: number;             // -1 < bounce < 1
  delay?: number;             // ms
};

type Motion = MotionCurve | MotionSpring;

// A part. Every visual property animates: the part's channels on tuned
// timings, the rest on the base timing. Layout properties animate only when named.
type MotionProperties =
  & { [P in VisualProperty]?: Motion | false }    // retime, or false: instant
  & { [P in LayoutProperty]?: Motion | boolean }; // true: opt in on the base timing
animation?: false | (Motion & MotionProperties);

// A compound root adds 'disable-all'
animation?: false | 'disable-all' | (Motion & MotionProperties);

// A part that mounts and unmounts takes `entering` / `exiting`
// (and `layout` where the part has a layout transition), no property keys
animation?: false | (Motion & {
  entering?: EntryOrExitLayoutType;
  exiting?: EntryOrExitLayoutType;
  layout?: LayoutAnimation;
});
```

Each part takes only the keys that do something on it (`motion.types.ts`):

| Kind of motion                 | Parts                                           | Type                           | Accepts                                      |
| ------------------------------ | ----------------------------------------------- | ------------------------------ | -------------------------------------------- |
| State change (CSS transitions) | Switch, Checkbox, Tabs.Indicator…               | `MotionAnimation`              | `Motion` + property keys                     |
| Presence (layout animations)   | Description, Accordion.Content, Dialog.Content… | `MotionPresenceAnimation`      | `Motion` + `entering` / `exiting` / `layout` |
| Both                           | Popover / Select / Menu content                 | `MotionStatePresenceAnimation` | both sets                                    |
| Loop (CSS keyframes)           | Spinner.Indicator, Skeleton                     | `MotionLoopAnimation`          | `Motion`: one cycle                          |
| Worklets                       | Toast, Slider drag, Ripple                      | per part                       | `Motion` + the part's own keys               |
| Compound root                  | any of the above                                | `WithDisableAll<…>`            | adds `'disable-all'`                         |

A presence part refuses `opacity`: its fade is a layout animation, not a CSS transition, so the key would change nothing. The top-level timing retimes everything the part animates by default, including the default `entering` / `exiting`; a preset you pass keeps its own timing.

- **Every visual change animates.** Visual properties only repaint: colors, opacity, `transform`, `filter`, corner radii, outline, shadow and `boxShadow` (`VISUAL_PROPERTIES`). A part transitions all of them, so a state class the app adds (`data-[selected=true]:border-success`) animates with no prop. The part's channels, the properties its own states change, keep tuned timings; the rest use the base timing `{ duration: 200, easing: 'ease-out' }`. Reanimated only works on a listed property when its value changes, so the list costs nothing at rest; without an `animation` prop the transition style is built once per part type.
- **Layout properties are opt-in.** `width`, `height`, insets, margins, padding, gaps and border widths (`LAYOUT_PROPERTIES`) re-lay out every frame, so they change instantly unless named: `{ width: true }`. Discrete properties (`display`, `position`, `zIndex`) never transition. Not `transitionProperty: 'all'`, which would also animate measured layout values.
- The top-level timing applies to every animated property of the part.
- A property key overrides one property. `false` makes that change instant while the others still move.
- A state's property needs a value in the base state too (`border-transparent`): a value that appears from nothing has nothing to animate from.
- **A key times a change; it doesn't make one.** `animation={{ borderColor: … }}` only times a border color that className (or the part itself) sets. In development, a key for a property the part's style has no value for warns once, naming the part's className. Autocomplete shows what each part animates on its own (`Switch: the press squeeze`); every other key needs a class.
- **One place for timing.** Values come from className or `style`, timing only from `animation`. Timing classes (`duration-*`, `ease-*`, `delay-*`, `transition-*`) do nothing on a Motion component and warn in development. `transition*` keys in `style` still work as a raw override, but they replace the whole list, defaults included, so the docs never send people there.
- `transform` is one property. Scale, skew, rotation and translation on the same view share one timing; Uniwind merges them from separate classes (`scale-96` from the library, `skew-x-6` from the app) into one list. Where they need different timings, the component splits them across two views.
- Composite components that animate several views (Button: highlight, ripple) give each layer its own `animation` on its own part, rather than layer names next to property keys on the root.

The full mapping from every v1 setting, with what was dropped and why, is in the [audit](./migration-plan.md#v1--v2-audit).

Before and after, on Switch:

```tsx
// v1
<Switch
  animation={{
    backgroundColor: { value: ['#e5e5e5', '#16a34a'], timingConfig: { duration: 200 } },
    scale: { value: [1, 0.9] },
  }}
>
  <Switch.Thumb animation={{ left: { value: 4, springConfig: { damping: 120, stiffness: 1600, mass: 2 } } }} />
</Switch>

// v2
<Switch
  className="data-[selected=true]:bg-success data-[pressed=true]:scale-90"
  animation={{ duration: 200 }}
>
  <Switch.Thumb
    className="start-1"
    animation={{ duration: 175, transform: { duration: 222, bounce: -0.06 } }} // color on a curve, travel as a spring
  />
</Switch>
```

### Building your own parts

Packages built on heroui-native get the same helpers the library's parts use:

- **`heroui-native/hooks`:** `useMotionTransition` (a part's transition style from its defaults and `animation`), `useMotionRootDisabled` (motion off for a compound root: global setting, Reduce Motion, `'disable-all'`), `useMotionPresence`, `useMotionLoop`, `usePressState`.
- **`heroui-native/utils`:** `createMotionComponent` (the bridge), `springToCurve`, the worklet helpers (`toWorkletMotion`, `animateTo`, `toSpringPhysics`, `toWorkletEasing`, `withLayoutMotion`, `scaleFadeLayoutAnimation`), `mergeMotion`, `pickMotion`, `isMotion`, `layerMotion`, `resolvePressableStyle`, `BASE_MOTION`, `EASE_IN_OUT_QUAD`, `VISUAL_PROPERTIES`, `LAYOUT_PROPERTIES`, and the motion types (`Motion`, `MotionAnimation`, `MotionDefaults`, `MotionLayer`, `WithDisableAll`…).
- **`heroui-native/contexts`:** `AnimationSettingsProvider` and `useAnimationSettings`, unchanged, so a root's `'disable-all'` reaches your parts.

```tsx
import { useAnimationSettings } from 'heroui-native/contexts';
import { useMotionTransition } from 'heroui-native/hooks';
import {
  createMotionComponent,
  type MotionAnimation,
  type MotionDefaults,
} from 'heroui-native/utils';
import { useMemo } from 'react';
import { View } from 'react-native';

const MotionView = createMotionComponent(View);

// The properties this part's own states change, on tuned timings
const PILL_MOTION: MotionDefaults<'backgroundColor' | 'transform'> = {
  backgroundColor: { duration: 150 },
  transform: { duration: 315, bounce: 0.25 },
};

function Pill(props: { isActive: boolean; animation?: MotionAnimation }) {
  const transition = useMotionTransition({
    animation: props.animation,
    defaults: PILL_MOTION,
    isAllAnimationsDisabled:
      useAnimationSettings()?.isAllAnimationsDisabled ?? false,
  });
  const motionLayer = useMemo(() => ({ transition }), [transition]);

  return (
    <MotionView
      className="bg-default scale-100 data-[active=true]:bg-accent data-[active=true]:scale-105"
      data-active={props.isActive}
      motionLayer={motionLayer}
    />
  );
}
```

`motionLayer` is a module constant or memoized: the part re-renders whenever it is a new object. The rules below apply to these parts too.

## Rules for component code

1. **Look in className, motion in `animation`.** Values (colors, scale amounts, angles, offsets) are classes or CSS state rules. Timing is never a class, and never a `transition*` key in `style`.
2. **Only the data attributes an animation needs.** A part gets `data-*` only for the states it animates on. A library-wide state vocabulary (hover, focus, invalid on every part) is a separate task.
3. **Library values never go through `style`.** What a part computes (its transition, the Switch thumb's travel, the Tabs indicator's position) goes to the bridge as `motionLayer`. The bridge stacks `base` → className (resolved for the current state) → transition → resolved values → the app's `style`. Owned transforms go before the className transform, so classes still scale or rotate the part; values the part resolves are computed from the current state's style (`motionLayer.resolve`), and an ancestor can share values with its parts (`motionLayer.share`). The app's `style` overrides everything.
   - **A property the app animates with a worklet is the app's.** When `style` holds a `useAnimatedStyle` result, the bridge leaves the properties it animates out of the part's transition and keyframes. A worklet rotating a spinning part replaces the spin with no `animation={false}`; a worklet on `transform` replaces the press scale transition. Plain values in `style` are values, not motion: they keep the part's timing.
4. **Keep the transform shape constant across states.** The base state declares the same transform functions as the animated states (`scale-100` in the base), or Reanimated jumps instead of interpolating.
5. **Use Tailwind's `scale-*` utilities, never a raw scale string.** Uniwind divides string scale values by 100 (`'0.96'` becomes `0.0096`).
6. **Animate transform and opacity.** Animate a layout property (`width`, `height`, margins) only when nothing else gives the same result.
7. **No Uniwind state variants on Motion components.** `disabled:`, `active:` and `focus:` match native component state, which `withUniwind` never passes (Uniwind reads it from an internal argument). They warn in development and name the data attribute to use (`data-[pressed=true]:`, `data-[disabled=true]:`).
8. **No mount animation from late values.** When a target arrives after mount (a measured size), suspend the transition until it is settled (`isSuspended` in `useMotionTransition`).
9. **Gesture-driven parts own only what the gesture drives.** Everything else on them still comes from className.

## Performance expectations

- Less work per render: no worklet creation or mapper restarts for state changes.
- No per-frame JavaScript or worklet work for state changes and loops.
- A state change starts in the same commit that changes it, without waiting for an effect.

**Known limitation.** When JavaScript is blocked inside the same task as the commit (a heavy synchronous effect right after a tap), Reanimated pauses all of its UI-thread updates until React mounts that commit. That applies to CSS transitions and worklets alike. On the Switch prototype, v2 started at once, froze for the length of the block and then jumped to the end, while v1 started late and then animated. Move heavy work out of the tap (`setTimeout`, `startTransition`, `InteractionManager`) and the control animates at once; see [edge cases](./migration-plan.md#edge-cases).

Numbers will be recorded with the benchmark screen (100 instances, Release build, iOS and Android) before release.

## Decided against

| Idea                                                                    | Why not                                                                                                                                                                                                   |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Named motion presets (`'fast'`, `'snappy'`, `'bouncy'`)                 | Not wanted; a duration says it directly.                                                                                                                                                                  |
| Timing in className (`duration-300`, `transition-*`, `animate-*`)       | Would fight with Uniwind; Uniwind Pro swaps components when it sees animation classes.                                                                                                                    |
| UI-thread-first state (press or Tabs index driven by a gesture worklet) | Too complex, and it cannot drive className.                                                                                                                                                               |
| Cross-fading a state layer instead of interpolating colors              | Cosmetic.                                                                                                                                                                                                 |
| A softer Reduce Motion policy (fade instead of stop)                    | Cosmetic.                                                                                                                                                                                                 |
| Full `data-*` state vocabulary on every part                            | A separate task; this one adds only what animations need.                                                                                                                                                 |
| Carrying over every v1 knob                                             | v2 keeps a setting only when it can express it better: values move to classes, timings fold into one shape, and duplicates and internals are dropped (see the [audit](./migration-plan.md#v1--v2-audit)). |

## Prior art

We reviewed PanelUI, react-native-reusables, gluestack-ui, react-native-ui-lib, react-native-ai-animations, Tamagui, react-native-paper v6, beUI Native, ExpoKit, Delacour UI, react-native-soft-ui and BNA UI.

- No other library on Reanimated plus Tailwind-in-RN combines state colors from className with a native transition on free tooling. They either hardcode colors and interpolate them in worklets, or style state with classes that do not animate.
- From **Tamagui** we take springs as `duration` + `bounce` and the solver that compiles them to `linear()`.
- **react-native-paper v6** reached the same architecture (Reanimated CSS transitions for state, springs as `linear()`, one shared helper). We take its lessons on Reduce Motion with CSS transitions and on `PlatformColor`, which cannot be transitioned.
