---
name: migrate-to-store
description: Move a HeroUI Native component's state from React context onto the internal signal store (src/helpers/internal/store), the way the Accordion was migrated. Use when refactoring a primitive or styled component to the store, adding controlled/uncontrolled state or ref subscription to a component, fixing re-renders of every item when one changes, or when the user says "migrate X to the store", "store refactor", "like the Accordion".
---

# Migrate a component to the signal store

The Accordion is the reference migration. Keep these open while working:

| File                                          | What to copy                             |
| --------------------------------------------- | ---------------------------------------- |
| `src/primitives/accordion/accordion.tsx`      | store, items, parts, ref                 |
| `src/primitives/accordion/accordion.utils.ts` | pure state helpers                       |
| `src/primitives/accordion/accordion.types.ts` | value, config, ref, props types          |
| `src/components/accordion/accordion.tsx`      | styled layer, `extra`, subscription hook |
| `src/components/accordion/accordion.list.tsx` | `items` / `renderItem` data API          |
| `src/primitives/accordion/__tests__/*`        | component and edge-case tests            |
| `src/components/accordion/__tests__/*`        | list tests, type tests                   |
| `src/helpers/internal/store/signal.md`        | engine API, design, metrics              |
| `src/helpers/internal/store/__tests__/*`      | engine and hook tests                    |

Result to beat (60 items, low-end Android, Release): uncontrolled toggle
152.5 → 22.1 ms (Compiler off) and 58.8 → 20.0 ms (Compiler on); controlled
toggle 210.7 → 30.0 ms with the `items` API.

Work order: fit check → agree the public API → primitive → styled →
types → tests (incl. accessibility and RTL) → docs → device check (incl.
RTL, accessibility tree, rotation) → measure. Commit with no
Co-Authored-By trailer.

---

## 1. Fit check

The store pays off when **many items derive state from one root value** and
today all of them re-render when it changes. `keyedComputed` then wakes only
the items whose derived value changed.

| Component                    | Today                                | Fit                                                      |
| ---------------------------- | ------------------------------------ | -------------------------------------------------------- |
| RadioGroup, Tabs             | value in context, every item renders | strong                                                   |
| TagGroup, Select items, Menu | selection set in context             | strong (`string[]` value, multiple mode)                 |
| Dialog, Popover open state   | one boolean                          | weak: only for controlled/ref consistency, no render win |
| Switch, Checkbox             | one boolean, no items                | none                                                     |

Tell the user the expected win before starting a weak fit. When they want
numbers, record the baseline first (section 10).

---

## 2. Store API bindings

Import everything from `src/helpers/internal/store` (one barrel:
`signal.ts` engine + `use-signal.ts` hooks). Pick the smallest tool:

### Engine (no React)

| API                                           | Use for                                                                     |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| `signal(initial)`                             | a writable value: `get()`, `set()`, `subscribe()`                           |
| `computed([sources], fn)`                     | a value derived from several signals, cached                                |
| `keyedComputed(source, select, changedKeys)`  | **per-item derived value** (`expanded.at(value)`), wakes only changed keys  |
| `keyedSelector(source, getKey)`               | "is key the selected one" for a single selected key                         |
| `keyedSignal(initial)`                        | independent per-key cells (per-item local state kept outside React)         |
| `batch(fn)`                                   | several writes, one notification round                                      |
| `effect([sources], fn)`                       | imperative reaction outside React                                           |
| `subscribeSelection(store, select, listener)` | listener for changes of a slice only (fires on changes, never on subscribe) |
| `bindAbortSignal(unsubscribe, signal?)`       | ties an unsubscribe to an `AbortSignal`; idempotent                         |
| `countSubscribers(source)`                    | tests only: leak checks                                                     |

`keyedComputed`'s `changedKeys(prev, next)` must return every key whose
value can differ (both sides; duplicates and supersets are fine, a missing
key is a missed update). Return `'all'` when unsure.

### React hooks

| Hook                                                                    | Use for                                                                    |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `useControllableSignal({ prop, defaultProp, onChange, optimistic? })`   | the Root's value: controlled + uncontrolled (section 3)                    |
| `useSignals([a, b.at(key)], select?)`                                   | **one subscription for several sources** (an item reads its flag + config) |
| `useSignal(store, selector?, isEqual?)`                                 | one source, optionally a slice                                             |
| `useKeyedComputed(keyed, key)` / `useKeyedSelection` / `useKeyedSignal` | one key of a keyed store                                                   |
| `useSignalEffect(store, selector, listener)`                            | internal side effect on change without re-render (scroll to value)         |
| `useSubscription(subscribe, callback, deps)`                            | hook form of a public ref `subscribe` (section 4)                          |

Rules: sources passed to `useSignals` must have stable identity (`at(key)`
views are cached; memoize the array per item). Index access, not tuple
destructuring of hook state, in hot paths (Hermes runs the iterator).

---

## 3. Controlled and uncontrolled state

```tsx
const { store: value, setValue } = useControllableSignal<XValue>({
  prop: valueProp, // undefined = uncontrolled
  defaultProp: defaultValue,
  onChange: onValueChange,
});
```

What it guarantees (do not re-implement any of it):

- **Uncontrolled:** `setValue` writes the store and calls `onChange`.
- **Controlled:** `setValue` only calls `onChange`; the store follows the
  prop, written in `useLayoutEffect` before paint. A request the parent
  rejects (does not pass back) never shows and is not the base of the next
  update.
- **Updaters compose:** `setValue((latest) => next)` receives the latest
  _requested_ value, so two writes in one tick build on each other before
  the parent re-renders.
- **No-op writes** (`Object.is` equal to latest) call nothing.
- **Mode switches:** controlled → uncontrolled resets to `undefined`;
  a prop appearing later is followed; `defaultProp` changes after mount are
  ignored.
- **Latest `onChange`** is always called (latest-ref), so an inline
  handler does not re-subscribe anything.
- `optimistic: true` (controlled only): writes the request at once and
  reverts after commit if rejected. Use it only for values a native view
  already shows (TextInput text, IME).

Component-level rules:

- Triggers write with an **updater** built from a pure helper:
  `setValue((latest) => getNextValue(latest, value, mode, collapsible))`.
  `getNextValue` returns `current` itself for a no-op.
- Normalize on the way out: `normalizeValue(value, mode)` (`[]` for an
  empty multiple value) for `getValue`, `subscribe` and the public hook.
- Settings (`selectionMode`, `isDisabled`, ...) are not part of the value:
  they go in the `config` signal (section 5).

---

## 4. Custom subscription (public)

Two public ways to listen, both built on the same plain function.

**Ref methods** (Root ref = native view + methods):

```tsx
useImperativeHandle(ref, () => {
  const methods: RootMethods = {
    getValue: () => normalizeValue(value.get(), store.getSelectionMode()),
    subscribe: ({ callback, signal }: XSubscribeOptions) =>
      bindAbortSignal(
        subscribeSelection(
          value,
          (next) => normalizeValue(next, store.getSelectionMode()),
          callback
        ),
        signal
      ),
  };
  const node = viewRef.current;
  return (node ? Object.assign(node, methods) : methods) as RootRef;
}, [store, value]);
```

- `Object.assign` onto the node, never a spread copy: `measure`, `focus`
  and Reanimated need the real view.
- `callback(next, previous)` fires on **accepted** changes only, never on
  subscribe, never for rejected controlled requests.
- `subscribe` returns an idempotent unsubscribe; `signal` (AbortSignal)
  also unsubscribes, and an already-aborted signal never calls back.
- Types: `XSubscribeOptions = { callback: (value, previous) => void; signal?: AbortSignal }`,
  `RootMethods = { getValue(): XValue; subscribe(o): () => void }`,
  `RootRef = ViewRef & RootMethods`.

**Hook form** in the styled component, cleaned up automatically:

```tsx
function useXSubscription(
  ref: RefObject<XRootRef | null>,
  options: XSubscribeOptions
) {
  useSubscription(
    (callback: XSubscribeOptions['callback']) =>
      ref.current?.subscribe({ callback, signal: options.signal }),
    options.callback, // latest-ref: inline callbacks are fine
    [ref, options.signal] // resubscribe only when these change
  );
}
```

**Public read hook** (`useX()`): keep it, backed by
`useSignals([store.value, store.config], select)`. It re-renders on every
value change by design; parts never call it.

**Internal reactions** (scroll a list to the selected item): use
`useSignalEffect`, not a ref subscription and not `useEffect` on a value.

---

## 5. Primitive structure

### Store, once per Root

```tsx
type XStore = {
  value: ReadonlySignal<XValue>;
  selected: KeyedComputed<string, boolean>;
  config: Signal<XConfig>; // { ...settings, extra: unknown }
  setValue: (next: XValue | ((latest: XValue) => XValue)) => void;
  getSelectionMode: () => SelectionMode;
};

const config = useMemo(
  () => ({ selectionMode, isDisabled, extra }),
  [selectionMode, isDisabled, extra]
);
const store = useState<XStore>(() => {
  const configSignal = signal(config);
  return {
    value,
    selected: keyedComputed(value, isItemSelected, changedItems),
    config: configSignal,
    setValue,
    getSelectionMode: () => configSignal.get().selectionMode,
  };
})[0];
useLayoutEffect(() => {
  store.config.set(config);
}, [store, config]);
```

- The context value is the store and **never changes**.
- One `config` signal holds every setting plus the styled layer's `extra`;
  no chain of `useMemo` contexts.
- Export `useRootStore()` (internal, used by parts and tests).

### Items: one subscription each

```tsx
function useItemState(value: string, isDisabled?: boolean): ItemContextValue {
  const store = useRootStore();
  const nativeID = useId();
  const sources = useMemo(
    () => [store.selected.at(value), store.config] as const,
    [store, value]
  );
  const [isSelected, config] = useSignals(sources);
  return useMemo(
    () => ({ value, isDisabled, nativeID, isSelected, config }),
    [value, isDisabled, nativeID, isSelected, config]
  );
}
```

- Export `useItemState` and an `ItemView` (item-context provider + view
  taking `state`), so the styled Item subscribes once and shares it.
- Parts (Trigger, Indicator, Content) read the item context only. Triggers
  read `setValue` from the store (no subscription).
- Unselected/collapsed content returns `null` (no `forceMount`).
- Accessibility: Trigger `role="button"` with `accessibilityState`,
  Content `role="region"` + `aria-labelledby={nativeID}`.

### Pure helpers in `<name>.utils.ts`

`isItemSelected(value, key)`, `changedItems(prev, next)`,
`getNextValue(current, key, mode, ...)` (returns `current` for a no-op),
`normalizeValue(value, mode)`. They are unit-tested directly (section 8.1).

---

## 6. Styled layer

- `function Root<T = unknown>({ ref, ...props }: XRootProps<T>)`; build
  `styleConfig` with one `useMemo` and pass it as `extra`. Items read it
  from `state.config.extra`. Delete the styled contexts it replaces; mark
  their public types `@deprecated`.
- Styled Item: `Primitive.useItemState` + `Primitive.ItemView`.
- Optional data API (`items`, `renderItem`, `keyExtractor`, `extraData`):
  copy `accordion.list.tsx` (memoized generic rows, `renderItem` read
  through a ref, `extraData` invalidates rows, position context for
  first/last). Keep that module React-only so Jest can load it.
- Animation: see section 6a.
- `index.ts` exports `useXSubscription`, `XRootRef`, `XValue`,
  `XSubscribeOptions` (and `XRenderItemInfo` with the data API).
- `CompoundX = Object.assign(Root, { Item, Trigger, ... })` keeps the
  generic without a cast.

---

## 6a. Animation performance (Reanimated 4)

Before touching animations, load Software Mansion's
`react-native-best-practices` skill and read its animation guides:
`references/animations/animations.md` (CSS transitions vs shared values),
`animations-performance.md` (limits, fast-path properties, closures,
reduced motion) and `layout-animations.md`. If it is not installed, say so
and continue with the rules below.

Decide per animated part, smallest tool first:

| Need                                               | Use                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Visual follows item state (rotate, opacity, color) | **CSS transition** on the style: `transitionProperty`, `transitionDuration`, `transitionTimingFunction` |
| Physics feel requested by the user                 | `useSharedValue` + `withSpring`, **opt-in** via an `animation` prop (`springConfig`)                    |
| Item mounts/unmounts                               | `entering` / `exiting` layout animations                                                                |
| Siblings move when an item grows                   | `LinearTransition` on the root/items (`layout`), not per-frame height animation                         |
| Gesture-driven or scroll-driven                    | shared values + `useAnimatedStyle` (worklets), never React state                                        |

Rules:

- **No `useEffect` that starts an animation from React state.** State
  already re-renders the item once; a CSS transition reacts to the new
  style with no extra effect, closure or shared value. (The Accordion
  indicator: effect + `withSpring` 27.8 ms toggle / 368 ms mount → CSS
  transition 17.8 ms / 300 ms on the low-end phone; a store-driven shared
  value was no better at 28.3 ms.)
- Animate fast-path properties (`transform`, `opacity`, `backgroundColor`).
  Animating `height`/`width`/`top` lays out every frame: the Accordion's
  measured-height prototype was worse (p95 frame 33 ms) than
  `LinearTransition`, so it was dropped.
- Never read `sv.value` in render, handlers or effects (UI → JS sync);
  derive with `useDerivedValue`, consume in `useAnimatedStyle`.
- Keep worklet closures small: pull primitives out of theme/config objects
  before the worklet.
- Budget: about 100 simultaneously animated components on low-end Android
  (~500 on iOS). Lists that animate every row need the `items` API and few
  animated nodes per row.
- Constants live in `<name>.constants.ts` (duration, easing); defaults in
  the animation hook (`use<Name>IndicatorSettings`) so `animation={false}`
  and `"disable-all"` short-circuit before any animated style is built.
- **Reduced motion is already global**: `HeroUINativeProvider` mounts
  `src/providers/animation-settings/provider.tsx`, which calls
  `useReducedMotion` once. Components combine it with their `animation`
  prop through `useCombinedAnimationDisabledState(animation)` (see
  `accordion.animation.ts`); never call `useReducedMotion` per component.
- App-level knobs (iOS `CADisableMinimumFrameDurationOnPhone`, Reanimated
  feature flags such as `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`) belong to
  the app, not the library: mention them in docs only.
- Profile animations in **Release** only, with Callstack's profiling flow;
  Margelo's Discord write-up explains the per-frame cost
  (references/measuring.md).

---

## 7. Types

- No `forwardRef`: React 19 `ref` is a prop: `({ ref, ...props }: Props)`.
- Declare `ref` exactly once per props type. When the base type already has
  one: `Omit<Base, 'ref'> & { ref?: Ref<X> }`. Never stack
  `& { ref?: Ref<ViewRef> }` on a type that has a `ref`.
- No `any` in public props; cast inside the implementation only where the
  primitive's generic `onValueChange` needs it.
- Value types: `XValue = string | string[] | undefined`; per-mode props use
  a discriminated union on `selectionMode` when the old API had one.
- Keep removed public types as `@deprecated` aliases until the next major.

---

## 8. Tests

Process: write tests with the code, run `yarn test` per step, and before a
commit run `yarn test && yarn typecheck && yarn lint && yarn prepare`.
Tests live in `__tests__/` next to the code (excluded from the build and
the package). Helpers come from `test-utils` (repo root):
`renderStrict`, `renderModes`, `pressByTestId`, `createRenderCounter`,
`createCommitCounter`, `Committed`, `countSubscribers`.
`@testing-library/react-native` 14 is async: `await render`,
`await fireEvent.press`, `await act(...)`.

Full case matrix: [references/testing.md](references/testing.md).

### 8.1 Unit tests (pure functions)

In `<name>.test.tsx`, first block. No rendering.

```ts
describe('X primitive utils', () => {
  it('reports every item selected before or after as changed', () => {
    expect(changedItems(['a'], ['b'])).toEqual(
      expect.arrayContaining(['a', 'b'])
    );
  });
  it('returns the same value when a press changes nothing', () => {
    const current = ['a'];
    expect(getNextValue(current, 'a', 'multiple', false)).toBe(current);
  });
});
```

Cover: `changedItems` both directions and multiple mode, `getNextValue`
per mode (select, deselect, collapsible off, no-op identity),
`normalizeValue` (`undefined` → `[]` in multiple mode).

If the migration changes the engine itself, add cases to
`src/helpers/internal/store/__tests__/signal.edge-cases.test.ts` (errors in
listeners/computeds, equality, limits) and
`use-signal.edge-cases.test.tsx` (hooks under StrictMode).

### 8.2 Component tests (primitive)

Test the primitive with plain `Text`/`Pressable` children; Jest cannot load
the styled layer (Reanimated, uniwind, Gesture Handler).

Fixture: items with a probe that counts renders and shows state, each
wrapped in `<Committed id counter>` inside a `memo` list so only the store
can wake them:

```tsx
const commits = createCommitCounter();
const renders = createRenderCounter();
beforeEach(() => {
  commits.clear();
  renders.clear();
});

function ItemProbe() {
  const { value, isSelected } = useItemContext();
  renders.count(value);
  return <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>;
}
```

Blocks, in this order:

1. **Uncontrolled:** default value, press toggles, only changed items
   commit (`expect(commits.ids()).toEqual(['a', 'b'])`), disabled root and
   item ignore presses, mode-specific rules.
2. **Controlled:** follows the accepted value; a rejected change stays out;
   external changes apply.
3. **Settings:** a root setting reaches every item; equal settings on a
   re-render commit nothing.
4. **Ref:** `getValue` without rendering; `[]` for empty multiple;
   `typeof ref.current.measure === 'function'`; `subscribe` reports
   `(next, previous)` for changes only; abort unsubscribes; rejected
   controlled requests are not reported.
5. **Public hook** `useX()`: re-renders on value change, sets the value.
6. **StrictMode:** `describe.each(renderModes)` over toggle commits,
   one `onValueChange` per press, controlled flow, one ref callback per
   change, one subscription per item (`countSubscribers(store.selected.at(v)) === 1`).
7. **Leaks** (`renderModes`): after unmount every `countSubscribers` is 0;
   a removed item releases its key; a hook consumer and a ref subscription
   release on unmount/unsubscribe/abort.

Get the store in tests with a probe:

```tsx
function StoreProbe({ onStore }: { onStore: (s: Store) => void }) {
  onStore(useRootStore());
  return null;
}
```

Host-only tree: composite `onPress` is not reachable, so to test two
writes in one tick call `store.setValue` twice inside one `act`.

**Edge cases** go in `<name>.edge-cases.test.tsx` (mode switches, values
changing at runtime, `''` as a value, shared values, late items, equal
controlled arrays, re-entrant and throwing subscribers, pre-aborted
signals); see the matrix.

**Styled data API**, if added: `<name>.list.test.tsx` on the React-only
module (memoized rows, stale `renderItem` with and without `extraData`,
key fallbacks, first/last).

### 8.3 Type tests

`src/components/<name>/__tests__/<name>.types.test.ts` with `expect-type`.
Type-only imports, so Jest never loads the styled module; `yarn typecheck`
checks the assertions (at runtime they are no-ops).

```ts
import { expectTypeOf } from 'expect-type';
import type {
  XRootProps,
  XRootRef,
  XSubscribeOptions,
  XValue,
} from '../x.types';
type XComponent = (typeof import('../x'))['default'];

/** Never called: only type-checked. */
function typeOnly(X: XComponent, rows: Row[]) {
  X({
    items: rows,
    renderItem: ({ item }) => {
      expectTypeOf(item).toEqualTypeOf<Row>();
      return null;
    },
  });
  // @ts-expect-error keyExtractor must return a string
  X({ items: rows, keyExtractor: (item) => item });
}

describe('X types', () => {
  it('types the ref methods', () => {
    expectTypeOf<XRootRef['getValue']>().returns.toEqualTypeOf<XValue>();
    expectTypeOf<XRootRef['subscribe']>()
      .parameter(0)
      .toEqualTypeOf<XSubscribeOptions>();
    expectTypeOf(typeOnly).toBeFunction();
  });
});
```

Cover: ref type and methods, `items`/`renderItem`/`keyExtractor`
inference from `T`, value type per selection mode, each part's `ref` prop,
`@ts-expect-error` for misuse. Guard public hook results and value types
with `expectTypeOf<X>().not.toBeAny()`: an `any` type-checks every
consumer while checking nothing.

### 8.4 Accessibility tests

`<name>.accessibility.test.tsx` next to the primitive tests. Query the
way assistive technology reads the screen, not by implementation:

- **Interactive parts** (trigger, tab, radio): `getByRole(role, { name,
selected | expanded | checked | disabled })`. The name comes from the
  part's text content.
- **Containers** (list, tablist, heading, region, tabpanel) carry a `role`
  but must **not** be `accessible` (that merges their children into one
  focus stop), so `getByRole` cannot find them. Assert their `role` prop
  instead; collect them with `queryAllByTestId(/^panel-/)`, which skips
  hidden elements by default.
- **States**: React Native folds `aria-selected` / `aria-expanded` /
  `aria-disabled` into `accessibilityState`; assert that, not the
  `aria-*` prop.
- **Hidden content**: collapsed, unselected or `<Activity>`-hidden parts
  are out of the tree (`isHiddenFromAccessibility(node)`, or absent from
  default queries); decorative parts (`role="presentation"`,
  `aria-hidden`) too.
- **Links and ids**: each content part is `aria-labelledby` its trigger's
  `nativeID`; ids stay unique across items and across two instances of
  the component.
- **State changes**: the accessible state moves with a press, a disabled
  part is announced and ignores activation, a controlled value set from
  outside updates it.
- Run the hide/show cases under `renderModes` (StrictMode).

Reference: `src/primitives/accordion/__tests__/accordion.accessibility.test.tsx`,
`src/primitives/tabs/__tests__/tabs.accessibility.test.tsx`.

### 8.5 RTL tests

Decide by where direction matters. The test renderer does **no layout**,
and a `direction: 'rtl'` wrapper or a mocked `I18nManager` reaches no code
that does not read them, so replaying behaviour tests "under RTL" proves
nothing. Instead:

- **Component with direction-dependent code** (an indicator offset, a
  mirrored transform, scroll offsets): move the math into a React-free
  helper (`<name>.utils.ts`) and table-test it for LTR, **soft RTL**
  (`HeroUINativeProvider` `config.isRTL` / a `direction` style: layout
  flips, `left`/`right` do not swap) and **app-wide RTL**
  (`I18nManager.forceRTL` + `doLeftAndRightSwapInRTL`: `left`/`right`
  swap). Example: `src/components/tabs/__tests__/tabs.rtl.test.ts`.
- **Component without direction code**: guard what makes RTL work, logical
  styles only. Read the component's CSS, styles and component sources and
  fail on physical `left`/`right` (CSS properties, RN style keys, `ml-`/`pr-`
  classes), with a self-check that the patterns catch each syntax. Example:
  `src/components/accordion/__tests__/accordion.rtl.test.ts`.
- **Third-party layout** (e.g. a virtualized list) may follow only
  `I18nManager`: pass the library's RTL flag from `useIsRTL()` and test the
  coordinate conversion with a small fake of the library's state.
- Always check RTL on a device (section 10): it is where layout happens.

### 8.6 Test quality

- One behaviour per test, sentence-style names, no snapshots. Assert
  render or commit counts only when the count is the feature, next to a
  visible outcome.
- Keep one copy of each case: a behaviour tested in the main file is not
  repeated in the Activity, accessibility or RTL files.
- **Mutation check**: break the code each new test protects (drop a
  guard, an unsubscribe, a clamp) and see the test fail before keeping it;
  restore the code.
- Native views and third-party state are tiny controllable fakes (a node
  whose `measureLayout` reports a frame, a list state with `emit` /
  `move`), not deep mocks.
- Link a regression test to its issue when there is one.

---

## 9. Docs

Update `src/components/<name>/<name>.md`: controlled and uncontrolled
examples, "Listening to changes" (ref table + `useXSubscription`), the data
API and when `extraData` is needed (inline `renderItem` is fine), breaking
changes (removed props, changed defaults), reduced motion.

## 10. Verify on device and measure

- iOS and Android in the example app, Debug first, then Release. Android
  Release builds compile all four ABIs: pass
  `-PreactNativeArchitectures=arm64-v8a` to Gradle (debug `expo run:android`
  already builds only the device ABI).
- Walk the example screens that use the component like a user: every
  part, the controls inside its content, state across switches, both
  variants, showcases that use it.
- **RTL pass**: soft RTL (the example's Settings → Arabic/Hebrew sets the
  provider's `isRTL`) and, where the component has direction code,
  app-wide RTL (`I18nManager.forceRTL`, needs an app restart). Check
  mirrored layout and that anything positioned (indicators, scroll
  targets) lands on the right element.
- **Accessibility pass**: read the device accessibility tree (`describe`):
  roles, names, `selected` / `expanded` states move with presses, hidden
  content is absent.
- **Rotation** when the component measures layout: the example is locked
  to portrait; unlock it only in a test copy (iOS: the installed app's
  `Info.plist` `UISupportedInterfaceOrientations` + ad-hoc re-sign; Android:
  drop `screenOrientation` from the gitignored manifest, rebuild, rotate
  with `adb shell settings put system user_rotation 1`) and restore it.
- Measure per [references/measuring.md](references/measuring.md): same
  interaction old vs new, Release, React Compiler off and on, low-end
  Android first. Keep the stress screen out of commits.

## 11. Gotchas from the Accordion migration

- Gradle reuses a stale JS bundle (`UP-TO-DATE`): delete generated assets,
  run `:app:createBundleReleaseJsAndAssets --rerun`, confirm the new code is
  in the bundle before measuring.
- A render counter in a child passes even when a parent re-renders the
  subtree; count commits with `<Profiler>` (`createCommitCounter`).
- `''` is a valid item value; items may share a value; a controlled array
  re-passed with equal entries must commit nothing.
- A throwing ref subscriber must not stop other subscribers or items; the
  engine rethrows the first error to the writer after the round.
