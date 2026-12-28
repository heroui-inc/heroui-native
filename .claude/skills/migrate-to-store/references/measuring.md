# Measuring a store migration

Numbers only count when old and new run the same interaction on the same
build type and device.

## Setup

1. Add a stress screen to the example app (do not commit it): N items (60
   for toggles, 500 for mount), shapes for inline children, memoized
   children and the `items` API, a controlled toggle, a remount button, and a
   timing readout (press → commit, via `Profiler` `onRender` or
   `performance.now()` around `requestAnimationFrame`).
2. Build **Release**. Android low-end phone first (worst case), then the iOS
   simulator.
   - Android: delete the generated JS assets, run
     `:app:createBundleReleaseJsAndAssets --rerun`, confirm the bundle has the
     new code, then install. A Xiaomi/Redmi phone asks for install approval
     on the device.
   - iOS: `pod install` after dependency changes.
3. Run each variant with React Compiler **off and on**
   (`apps/react-native/app.json` → `experiments.reactCompiler`), re-bundling each time.

## Record

- Toggle time (uncontrolled and controlled), median of ≥10 presses.
- Mount time (remount button).
- Profiling (slowest components, re-renders, JS and native CPU): follow
  Callstack's `react-native-best-practices` skill
  ([callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills),
  based on _The Ultimate Guide to React Native Optimization_). Use its React
  DevTools profiling flow for render work and its native guide (Xcode
  Instruments, Android Studio) for CPU, memory and frames. Measure the
  interaction you changed, not tree size. If the skill is not installed, say
  so and give the user the install source.
- Animation and scroll frames: read Margelo's
  [Discord New Architecture write-up](https://margelo.com/blog/margelo-discord-react-native-performance)
  (Hanno Gödecke) on how Reanimated commits through Fabric's shadow tree;
  it explains why many animated views cost per-frame work and what to look
  for in a trace.

Report a table: variant × Compiler off/on, before → after. The ≤16 ms per
toggle target is a goal, not a gate.

Accordion reference (60 items, low-end Android, Release):

| Toggle                     | Before   | After   |
| -------------------------- | -------- | ------- |
| Uncontrolled, Compiler off | 152.5 ms | 22.1 ms |
| Uncontrolled, Compiler on  | 58.8 ms  | 20.0 ms |
| Controlled, children       | 210.7 ms | 179 ms  |
| Controlled, `items`        | n/a      | 30.0 ms |
