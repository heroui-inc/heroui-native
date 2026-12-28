# Tests for a store migration

Templates: `packages/react-native/src/primitives/accordion/__tests__/accordion.test.tsx`
and `accordion.edge-cases.test.tsx`. Helpers come from `test-utils`
(repo root): `renderStrict`, `renderModes`, `pressByTestId`,
`createRenderCounter`, `createCommitCounter`, `Committed`.
Import `countSubscribers` from `@heroui-native/signals/testing` and
check `store.selected.at(key)` or `store.expanded.at(key)`.
Tests live in `__tests__/` next to the code (excluded
from the build).

## Dedicated suites

Put pure selection rules in `<name>.utils.test.ts`
and meaningful variant interactions and overrides in `<name>.styles.test.ts`.
Keep integration tests in the main suite; don't repeat them for file coverage.

## Hook tests

Require a separate suite in each migrated layer that defines hooks. Mount
the production hook under its real provider. Choose cases that could catch
a regression in that hook, following these examples:

- `packages/react-native/src/primitives/accordion/__tests__/accordion.hooks.test.tsx`: check that
  unrelated renders preserve snapshots and only affected items commit.
  For recycled rows, switch keys with equal results, then change each key
  to prove the hook follows the new key and releases the old one.
- `packages/react-native/src/components/accordion/__tests__/accordion.hooks.test.tsx`: check that
  public hooks expose plain values and follow accepted changes. For
  subscriptions, replace the callback without resubscribing, abort and
  replace the signal, then verify unmount stops notifications.

Run the applicable files with `bun run test --runInBand --runTestsByPath`
followed by their paths. Don't create empty suites for layers without hooks.

## Component style tests

Compare `<name>.styles.ts`, its component call sites and CSS with
`packages/react-native/src/components/<name>/__tests__/<name>.styles.test.ts`. Test the actual
class builders, not a copy of their logic:

- Check omitted defaults, each variant and both sides of state modifiers.
  Assert exact class tokens: `--is-selected` also prefixes `--is-selected-false`.
- Cover compound rules where they apply and where they must not apply
  (e.g. primary vs secondary indicators inside and outside a scroll view).
- Check affected slots together, including slot isolation and caller
  overrides. Conflicting utilities should resolve in the documented order
  without removing unrelated variant or state classes.
- Skip snapshots of entire strings and trivial assertions for static base
  classes. Test prop forwarding and changing `data-*` state in rendered
  component tests. Verify actual CSS, theme, RTL and layout on device;
  class strings alone cannot prove the visual result.

## Main file: `<name>.test.tsx`

| Block                        | Cases                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| uncontrolled                 | default value, toggle, only changed items commit, `useItemState` wakes only affected items, multiple mode, not collapsible, root disabled, item disabled                                      |
| controlled                   | follows accepted value, rejected change stays out, external value changes apply                                                                                                               |
| settings                     | a root setting change reaches every item; equal settings on re-render wake nothing                                                                                                            |
| ref                          | `getValue` without rendering, empty multiple value is `[]`, native view methods kept, `subscribe` reports changes only, abort unsubscribes, reports accepted (not rejected) controlled values |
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
  CSS, styles and sources including extracted hooks, plus its pattern self-check.
- Never replay behaviour tests under a `direction` wrapper or a mocked
  `I18nManager`: no layout happens in the test renderer.

## Types: `__tests__/<name>.types.test.ts`

`expect-type` assertions on the public props (`ref` type, generic `items` /
`renderItem` inference, value type per selection mode), `.not.toBeAny()`
on hook results and value types. Type-only imports; `bun run typecheck`
checks them.

## Styled list logic

If the component gets an `items` API, test the React-only list module
(`accordion.list.test.tsx` pattern): memoized rows skip unchanged items,
stale `renderItem` closures with and without `extraData`, key extraction
fallbacks, first/last position.

## Argent device matrix

1. Read the example route's variant registry, including custom examples.
   Record every variant as a row with four columns: LTR portrait, LTR
   landscape, RTL portrait, RTL landscape. Repeat on each requested target.
2. Use Argent `list-devices`, confirm the device, app and build, then
   `open-url` the example. Verify the current implementation is loaded.
   Record initial locale, orientation, rotation lock and active variant.
3. Use the example's English and Arabic or Hebrew locales. Confirm the
   actual layout mirrors (labels, leading/trailing icons, indicators).
   This is provider RTL, not OS-wide RTL. If native RTL changes the code
   path, test that separately on an authorized target or report it untested.
4. Use `rotate` with state already changed. Confirm width and height actually
   swap and state survives; check again after rotating back. The example
   may be portrait-locked. Prefer a temporary route-level orientation option
   on a debug build. Do not count a successful rotate command as proof.
5. For every cell, navigate to the variant and verify its identity. Refresh
   `describe` after layout changes. Use `gesture-tap` or `run-sequence`
   on real controls, then verify the expected visible content, accessibility
   state and unchanged siblings. For example, switch single selection and
   toggle one of several open items. Debugger inspection can corroborate
   state; invoking a handler directly does not test touch delivery.
6. Inspect settled screenshots for clipping, overlap with headers, safe areas
   and pagination, unreachable controls, and stale indicator positions.
   Check runtime errors. Keep evidence for failures, including variant,
   direction, viewport, action, expected and actual result.
7. Restore locale, route overrides and device settings even on failure.
   Report tested/total cells, failed interactions, layout defects and
   blocked checks separately. Re-run affected cells after fixes. Unit tests
   cannot substitute for a native layout check.
