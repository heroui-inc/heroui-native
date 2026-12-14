# Tests for a store migration

Templates: `src/primitives/accordion/__tests__/accordion.test.tsx`
and `accordion.edge-cases.test.tsx`. Helpers come from `test-utils`
(repo root): `renderStrict`, `renderModes`, `pressByTestId`,
`createRenderCounter`, `createCommitCounter`, `Committed`.
Import `countSubscribers` from `@heroui-native/store-core/testing` and
check `store.selected.at(key)` or `store.expanded.at(key)`.
Tests live in `__tests__/` next to the code (excluded
from the build).

## Main file: `<name>.test.tsx`

| Block                        | Cases                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| utils                        | normalization, next value per mode, no-op returns the same value                                                                                                                              |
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

## Accessibility: `<name>.accessibility.test.tsx`

| Block           | Cases                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| roles and names | one interactive part per item named by its content (`getByRole`); container roles by `role` prop; decorative part hidden       |
| states          | selected/expanded moves with a press; multiple mode; disabled item and root announced and inert; controlled value from outside |
| links and ids   | content `aria-labelledby` its trigger `nativeID`; ids unique across items and two instances                                    |
| hidden content  | (`renderModes`) collapsed / unselected / Activity-hidden content out of the tree, back when shown                              |

## RTL: `<name>.rtl.test.ts`

- With direction code: the pure helper table-tested for LTR, soft RTL and
  app-wide RTL (mirrored anchor, re-based offsets, waiting for a size).
- Without direction code: the logical-styles guard over the component's
  CSS, styles and sources, plus its pattern self-check.
- Never replay behaviour tests under a `direction` wrapper or a mocked
  `I18nManager`: no layout happens in the test renderer.

## Types: `__tests__/<name>.types.test.ts`

`expect-type` assertions on the public props (`ref` type, generic `items` /
`renderItem` inference, value type per selection mode), `.not.toBeAny()`
on hook results and value types. Type-only imports; `yarn typecheck`
checks them.

## Styled list logic

If the component gets an `items` API, test the React-only list module
(`accordion.list.test.tsx` pattern): memoized rows skip unchanged items,
stale `renderItem` closures with and without `extraData`, key extraction
fallbacks, first/last position.
