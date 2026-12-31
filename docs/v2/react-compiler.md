# The library ships compiled by React Compiler

In v2, the published package is already compiled by [React Compiler](https://react.dev/learn/react-compiler). Components skip work when their props did not change, in every app, whether or not the app uses the compiler itself.

## Why

Apps can't do this themselves. When you turn on React Compiler in an Expo app, it compiles your code and skips `node_modules`, so a library published uncompiled stays uncompiled.

## What got better

Updates that start in a parent component. Before, a parent that re-rendered took the library parts below it along, even when nothing changed for them.

Release build, iPhone 17 simulator (iOS 26.5), lists of 50 items, median time per update. The app code around the components was not compiled:

| Update                             | Before   | Compiled   |
| ---------------------------------- | -------- | ---------- |
| `RadioGroup`, controlled selection | 15–17 ms | 2–3 ms     |
| `Checkbox` list, one toggle        | 14.6 ms  | 7.6–7.9 ms |
| `ControlField` list, one toggle    | 24 ms    | 16.7 ms    |
| Provider's parent re-renders       | 12.5 ms  | 0.4 ms     |

What does not change:

- **Mount time.** The first render has nothing to skip.
- **Updates that already reach only the items that change**, like a `Slider` drag or an uncontrolled selection.

The price is size: the benchmark app's Hermes bytecode grew by 140 KB (5.35 MB to 5.49 MB).

## What it means for your app

Nothing to install or configure. The compiled code uses `react/compiler-runtime`, which is part of React 19, already the lowest version the library supports.

Turning on React Compiler in your own app still helps. If your component re-renders and creates new children or callbacks inline, the library parts get new props and have to render. The compiler keeps those the same between renders.

## Working on the library

[`packages/react-native/scripts/react-compiler.js`](../../packages/react-native/scripts/react-compiler.js) holds the setup. The build, the unit tests and the example app share it, so all three run the code that is published.

- **Code the compiler can't handle is published as written.** It reports no error. Reading a ref during render, `??=` and a disabled React ESLint rule are the usual reasons.
- **Render components in tests.** A compiled component uses a hook, so a test can't call it as a plain function.
- **Worklets have to survive.** The app's Worklets plugin runs on the compiled code. `src/__tests__/react-compiler.test.ts` fails if a worklet gets lost.
- **To leave one function out**, start its body with `'use no memo'` and say why in a comment.
