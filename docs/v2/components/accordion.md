# Accordion on the signal store

In v2 the Accordion keeps its state in an internal signal store instead of React context. When one item opens or closes, only that item re-renders. Before, every item and every part re-rendered. The Accordion is the first component built on the store.

The public API stays the same: `value`, `defaultValue`, `onValueChange`, `selectionMode` and the compound parts work as before. v2 also adds a data-driven `items` API and a ref that can read and listen to the value.

API reference: [Accordion](../../../packages/react-native/src/components/accordion/accordion.md).

PR: https://github.com/heroui-inc/heroui-native/pull/565

## What changed

- The expanded value, a per-item "is this item expanded" flag and the root settings live in one store per Accordion. The store is created once and is never replaced, so the context that shares it never re-renders anything.
- Each `Accordion.Item` subscribes once, to its own expanded flag and to the root settings. `Accordion.Trigger`, `Accordion.Indicator` and `Accordion.Content` read their item, not the root.
- The root ref is the native view plus two methods: `getValue()` and `subscribe({ callback, signal? })`. The new `useAccordionSubscription(ref, { callback, signal? })` hook is the hook form of `subscribe`.
- New props `items`, `renderItem`, `keyExtractor` and `extraData` render items from data. `renderItem` returns the same compound structure (an `Accordion.Item`). Rows are memoized.
- Separators are drawn inside each item, below its content, instead of as animated views between items.
- Animations follow the [v2 animation API](../animations.md):
  - `Accordion.Indicator` carries `data-expanded` and `data-disabled`. The default chevron's turn is a class (`data-[expanded=true]:-rotate-180`); custom children turn only with a class of their own. `animation` times `transform` (300 ms, ease-out; a spring through `{ duration, bounce }`).
  - The root's `animation` is a timing plus `layout` (default spring `{ 315, 0.125 }`), or `'disable-all'`. v1's `layout.value` is flattened to `layout`.
  - `Accordion.Content`: `entering` / `exiting` take a timing per direction or a preset (default fade, 200 ms).
  - `isAnimatedStyleActive` is removed from every part.
- `Accordion.Item` carries `data-expanded` and `data-disabled`. `Accordion.Trigger` carries `data-expanded`, `data-disabled` and `data-pressed`. `data-disabled` is the effective state: the trigger's, the item's or the root's. `Accordion.Indicator` now also reads the root's `isDisabled` (it read only the item's before).
- The default chevron's color is a class: `iconProps.colorClassName` (default `accent-foreground`). `iconProps.color` still wins. The icon carries the indicator's data attributes.
- `forceMount` is removed from `Accordion.Content`. Collapsed content is always unmounted.
- `Accordion.Content` always has `role="region"`. In v1 it had `role="summary"` in multiple mode.
- `forwardRef` is gone from every part. `ref` is a regular prop.
- New exported types: `AccordionRootRef`, `AccordionValue`, `AccordionSubscribeOptions`, `AccordionRenderItemInfo` and `AccordionItemContextValue`. `AccordionContextValue` is deprecated and no longer used.
- `useAccordionItem()` also returns `variant`. Like every public hook, it returns plain values: the store behind the Accordion is internal and is not exposed.

## Why

In v1 the Root kept the value in React state and put it, together with the settings, into a context. That context got a new value on every change. That caused these problems:

- **Every toggle re-rendered the whole Accordion.** Each Item, Header, Trigger and Content read the root context, so opening one item re-rendered all of them. Only two items actually change (the one that opens and the one that closes). React Compiler does not prevent this, because every context consumer still re-renders.
- **A controlled toggle re-rendered the whole tree.** With `value` + `onValueChange`, the parent re-renders and `Children.map` rebuilt every item and separator.
- **Settings went through extra contexts.** The variant and the layout transition each had their own context next to the root context, so there were more providers and more consumers to update.
- **You could not read the value without re-rendering.** The only way to know which items were open was to control `value` with `useState`, which re-renders the screen that owns it on every toggle.

Before and after, when the user taps item "c" while "a" is open:

```
v1: Root state changes → new context value → every part of every item re-renders
    Item a ✓   Item b ✗   Item c ✓   Item d ✗   …   (✗ = wasted re-render)

v2: store.value 'a' → 'c' → only the flags of 'a' and 'c' change
    Item a ✓ (closes)   Item c ✓ (opens)   other items are not touched
```

## What improved

- **A toggle re-renders only the items that change.** That holds however many items there are, with or without React Compiler.
- **Long controlled lists stay fast with `items`.** Rows are memoized, so a new controlled `value` re-renders only the rows that open or close.
- **The value can be read and watched without re-rendering**, through `ref.current.getValue()`, `ref.current.subscribe()` or `useAccordionSubscription`. Use this for analytics, persistence or syncing with other state.
- **Several changes in the same tick are combined.** Each change is applied to the latest value, so two quick taps do not overwrite each other.
- **The indicator is cheaper.** The default CSS transition needs no shared value or worklet per indicator.

Measured on a low-end Android phone (Release build, 60 items) and on the iOS simulator:

| Toggle                           | v1       | v2      |
| -------------------------------- | -------- | ------- |
| Uncontrolled, React Compiler off | 152.5 ms | 22.1 ms |
| Uncontrolled, React Compiler on  | 58.8 ms  | 20.0 ms |
| Controlled, `children`           | 210.7 ms | 179 ms  |
| Controlled, `items`              | n/a      | 30.0 ms |
| iOS simulator                    | 36.6 ms  | 7.3 ms  |

The CSS transition on the indicator alone took the toggle from 27.8 ms to 17.8 ms and mounting from 368 ms to 300 ms.

These stay the same:

- `value`, `defaultValue`, `onValueChange`, `selectionMode`, `isCollapsible`, `isDisabled`, `variant` and `hideSeparator`.
- The compound structure and the `Accordion.Item` render function `({ isExpanded, value }) => …`.
- `useAccordion()` and `useAccordionItem()`. `useAccordion()` still re-renders on every change, so call it only where you need the whole root state.
- Reduce Motion is still respected through `HeroUINativeProvider`.

## How it affects your app

| Area                             | Impact                                                                                                                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Accordion.Content` `forceMount` | Removed. Collapsed content is not mounted. Keep state that must survive collapsing outside the content.                                                                                              |
| Indicator animation              | Rotates with a 300 ms ease-out CSS transition instead of a spring. `animation={{ transform: { duration: 395, bounce: -0.1 } }}` brings a spring back.                                                |
| Separators                       | Drawn inside each item, below its content. Item styles such as padding, borders or `overflow: hidden` now also apply around the separator. `classNames.separator` and `styles.separator` still work. |
| Accessibility                    | `Accordion.Content` is always `role="region"` (was `"summary"` in multiple mode).                                                                                                                    |
| Root ref                         | It is still the native view, with `getValue()` and `subscribe()` added. Type it as `AccordionRootRef`.                                                                                               |
| `AccordionContextValue`          | Deprecated and unused. It will be removed in the next major version.                                                                                                                                 |
| Long controlled lists            | Work as before, but are faster with `items` + `renderItem`.                                                                                                                                          |

## Migration

1. Remove `forceMount` from `Accordion.Content`. If content must keep its state while collapsed, move that state up, for example into the screen or a store:

   ```tsx
   // v1
   <Accordion.Content forceMount>
     <Form />
   </Accordion.Content>;

   // v2: the state lives outside the content
   const [draft, setDraft] = useState(initialDraft);

   <Accordion.Content>
     <Form value={draft} onChange={setDraft} />
   </Accordion.Content>;
   ```

2. To keep the v1 spring on the indicator (`{ damping: 140, stiffness: 1000, mass: 4 }`), pass it as a duration and a bounce. The turn's look is a class, so `rotation.value` becomes `data-[expanded=true]:rotate-*`:

   ```tsx
   <Accordion.Indicator
     animation={{ transform: { duration: 395, bounce: -0.1 } }}
   />
   ```

3. Check custom item styles around separators. If an item has padding, a border, a background or `overflow: hidden`, check that the separator still looks right. You can style it with `classNames={{ separator: '…' }}` or `styles={{ separator: … }}` on the Accordion.

4. If you only controlled `value` to know which items are open, switch to the ref and let the Accordion stay uncontrolled:

   ```tsx
   // v1: the whole screen re-renders on every toggle
   const [value, setValue] = useState<string | undefined>();

   useEffect(() => {
     analytics.track('faq', { value });
   }, [value]);

   <Accordion value={value} onValueChange={setValue}>
     …
   </Accordion>;

   // v2: nothing re-renders
   import { Accordion, useAccordionSubscription } from 'heroui-native';
   import type { AccordionRootRef } from 'heroui-native';

   const ref = useRef<AccordionRootRef>(null);

   useAccordionSubscription(ref, {
     callback: (value) => analytics.track('faq', { value }),
   });

   <Accordion ref={ref}>…</Accordion>;
   ```

5. For long or data-driven lists, especially controlled ones, render with `items`:

   ```tsx
   <Accordion
     items={faqs}
     keyExtractor={(faq) => faq.id}
     renderItem={({ item }) => (
       <Accordion.Item value={item.id}>
         <Accordion.Trigger>
           <Text>{item.title}</Text>
           <Accordion.Indicator />
         </Accordion.Trigger>
         <Accordion.Content>
           <Text>{item.answer}</Text>
         </Accordion.Content>
       </Accordion.Item>
     )}
   />
   ```

   `renderItem` can be an inline function, so it doesn't need `useCallback`. Keep the item objects stable: a new object re-renders its row. If `renderItem` reads state other than the item, pass that state as `extraData`. See [Rendering Items From Data](../../../packages/react-native/src/components/accordion/accordion.md#rendering-items-from-data).

6. Replace `AccordionContextValue` in your types. For the variant inside an item, use `useAccordionItem().variant`; for the root settings (`selectionMode`, `isDisabled`, `isCollapsible`), use `useAccordion()`.
