# Tests for a store migration

Templates: `src/primitives/accordion/__tests__/accordion.test.tsx` (42 tests)
and `accordion.edge-cases.test.tsx` (17). Helpers come from `test-utils`
(repo root): `renderStrict`, `renderModes`, `pressByTestId`,
`createRenderCounter`, `createCommitCounter`, `Committed`,
`countSubscribers`. Tests live in `__tests__/` next to the code (excluded
from the build).

## Main file: `<name>.test.tsx`

| Block                        | Cases                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| utils                        | changed keys before/after, next value per mode, no-op returns the same value                                                                                                                  |
| uncontrolled                 | default value, toggle, only changed items commit, `useItemState` wakes only affected items, multiple mode, not collapsible, root disabled, item disabled                                      |
| controlled                   | follows accepted value, rejected change stays out, external value changes apply                                                                                                               |
| settings                     | a root setting change reaches every item; equal settings on re-render wake nothing                                                                                                            |
| ref                          | `getValue` without rendering, empty multiple value is `[]`, native view methods kept, `subscribe` reports changes only, abort unsubscribes, reports accepted (not rejected) controlled values |
| public hook                  | re-renders on every value change, sets the value                                                                                                                                              |
| `describe.each(renderModes)` | toggle commits, `onValueChange` once per press, controlled, ref subscriber once per change, one subscription per item                                                                         |
| leaks (`renderModes`)        | unmount releases all, removed item releases its key, hook consumer releases, ref unsubscribe/abort releases                                                                                   |

Count commits with `createCommitCounter` + `<Committed id counter>` around
items inside a `memo` wrapper, so only the store can wake them.

## Edge cases: `<name>.edge-cases.test.tsx`

- controlled → uncontrolled (value removed) and uncontrolled → controlled
- `defaultValue` changes after mount are ignored
- an item changes its value: moves state, old key has 0 subscribers
- selection mode switches at runtime
- disabling after mount; the latest `onValueChange` is called
- `''` as a value; two items sharing a value; a value no item has, then an
  item added later
- a controlled array re-passed with equal entries commits nothing
- two updates in one tick compose (call `store.setValue` twice in one `act`)
- ref subscriber unsubscribes itself and subscribes another during a change
- a throwing subscriber: others still run, items still update, error reaches
  the writer
- an already-aborted signal never calls back

## Types: `__tests__/<name>.types.test.ts`

`expect-type` assertions on the public props (`ref` type, generic `items` /
`renderItem` inference, value type per selection mode). Type-only imports;
`yarn typecheck` checks them.

## Styled list logic

If the component gets an `items` API, test the React-only list module
(`accordion.list.test.tsx` pattern): memoized rows skip unchanged items,
stale `renderItem` closures with and without `extraData`, key extraction
fallbacks, first/last position.
