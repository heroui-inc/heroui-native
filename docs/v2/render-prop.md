# The `render` prop replaces `asChild`

In v2, `asChild` is gone. The parts whose element you might replace take `render` instead: an element or a function that replaces the element the part renders. The part's children stay on the part.

```tsx
// v1
<Dialog.Trigger asChild>
  <Button variant="secondary">Open</Button>
</Dialog.Trigger>

// v2
<Dialog.Trigger render={<Button variant="secondary" />}>Open</Dialog.Trigger>
```

## What changed

- `asChild` is removed from every part.
- `render` is on pressables, containers and `Avatar.Image` (see [Which parts take `render`](#which-parts-take-render)). That includes parts that could not take `asChild` before: `Button`, `Chip`, `ListGroup.Item`, `Dialog.Content`, `Menu.Group`, `RadioGroup`, `TagGroup`, `TagGroup.Item`, `TagGroup.ItemRemoveButton`.
- Text parts and decoration no longer take either prop: they always render their own element.
- `render` takes an element or a function.
- The children are written on the part, not inside the element given to `render`.
- A part keeps its own layers. `Surface` keeps its background layer, `Select.Trigger` keeps a `background` you give it (with `render` it has no form field look and so no default layer), `Button` keeps its background, highlight and ripple, and `Avatar.Image` keeps `data-loaded` and its fade with an image of your own.
- `mergeProps` and the types `RenderProp`, `RenderFunction` and `RenderState` are exported from `heroui-native`.

## Why

With `asChild`, the child was both the element to render and the content. A part could not add anything of its own next to that content, so `Surface` and `Select.Trigger` dropped their background layer, `Button` could not support `asChild` at all, and a custom `Avatar.Image` lost its fade. A wrong child (text, a fragment, two elements) rendered nothing, and nothing in the types said what the child had to accept.

`render` separates the two: the element comes through `render`, the content stays in `children`, and the part passes both on. HeroUI for the web uses the same prop.

## Which parts take `render`

A part takes `render` when you would replace the element itself, not just restyle it or change its content: pressables, the containers that had `asChild`, and `Avatar.Image`.

| Component           | Parts that take `render`                                                                |
| ------------------- | --------------------------------------------------------------------------------------- |
| `Accordion`         | root, `Content`, `Item`, `Trigger`                                                      |
| `Alert`             | root, `Content`                                                                         |
| `Avatar`            | root, `Fallback`, `Image`                                                               |
| `BottomSheet`       | `Close`                                                                                 |
| `Button`            | root                                                                                    |
| `Card`              | root                                                                                    |
| `Checkbox`          | root                                                                                    |
| `CheckboxGroup`     | root, `Item`                                                                            |
| `Chip`              | root                                                                                    |
| `CloseButton`       | root                                                                                    |
| `Dialog`            | root, `Close`, `Content`, `Trigger`                                                     |
| `InputOTP`          | `Group`, `Slot`                                                                         |
| `Label`             | root                                                                                    |
| `LinkButton`        | root                                                                                    |
| `ListGroup`         | `Item`                                                                                  |
| `Menu`              | root, `Close`, `Content` (popover and dialog presentations), `Group`, `Item`, `Trigger` |
| `Popover`           | root, `Close`, `Content` (popover and dialog presentations), `Trigger`                  |
| `PressableFeedback` | root                                                                                    |
| `Radio`             | root                                                                                    |
| `RadioGroup`        | root, `Item`                                                                            |
| `SearchField`       | `ClearButton`                                                                           |
| `Select`            | root, `Close`, `Content` (popover and dialog presentations), `Item`, `Trigger`          |
| `Slider`            | root                                                                                    |
| `SubMenu`           | root, `Content`, `Trigger`                                                              |
| `Surface`           | root                                                                                    |
| `Switch`            | root                                                                                    |
| `Tabs`              | root, `Content`, `List`, `Trigger`                                                      |
| `TagGroup`          | root, `Item`, `ItemRemoveButton`                                                        |
| `Toast`             | root, `Action`, `Close`                                                                 |

What does not take it, and what to use instead:

- **Text** (`Alert.Title`, `Alert.Description`, `Label.Text`, `Tabs.Label`, `Select.Value`, `Toast.Title`, `Toast.Description` and every other title, label and description): `className`, `style` and `children`.
- **Decoration** (indicators, `Switch.Thumb`, `Tabs.Indicator`, `Slider.Track` / `Fill` / `Thumb` / `Output`, `InputOTP.Separator`): `className`, `children` and `animation`.
- **Layers, inputs and portals** (`*.Background`, `PressableFeedback.Highlight` / `Ripple`, text inputs): their own props.

Each part in the table is rendered with `render` in the library's tests (`src/__tests__/render-parts.test.tsx`).

## The two forms

### An element

The part's props are merged into the element's:

| Prop                   | Result                               |
| ---------------------- | ------------------------------------ |
| Event handlers (`on*`) | Both run, the element's first        |
| `className`            | Joined, the part's first             |
| `style`                | Both apply, the element's values win |
| `ref`                  | Both are connected                   |
| Anything else          | The element's value wins             |

```tsx
<Popover.Trigger render={<Button variant="secondary" className="w-24" />}>
  Open
</Popover.Trigger>
```

### A function

The function gets the props the part would give its own element (the ref included) and the part's state, and returns the element. Spread the props on it.

```tsx
<Dialog.Trigger
  render={(props, { isOpen }) => (
    <Button {...props} variant={isOpen ? 'primary' : 'secondary'} />
  )}
>
  Open
</Dialog.Trigger>
```

Nothing is merged for you in this form: a prop written after `{...props}` replaces the part's. To keep both, use `mergeProps` (the same rules as the element form):

```tsx
import { mergeProps } from 'heroui-native';

<PressableFeedback
  render={(props) => (
    <Pressable {...mergeProps(props, { onPress: track, style: styles.card })} />
  )}
/>;
```

## State

The second argument of a render function is the part's state. It is read from the part's [data attributes](./data-attributes.md), so the names match: `data-open` is `isOpen`, `data-nested-open` is `isNestedOpen`. A flag the part does not carry is `undefined`; the [table of attributes by component](./data-attributes.md#attributes-by-component) lists what each part has.

```tsx
<Tabs.Trigger
  value="inbox"
  render={(props, { isSelected }) => (
    <Pressable {...props} hitSlop={isSelected ? 0 : 8} />
  )}
/>
```

## Rules for the rendered element

1. **It must pass the ref to a native view.** Triggers measure themselves through it, and animated parts animate through it. In development the library warns once when the ref was never connected.
2. **It must pass the props on.** In the element form this is the component's job: it has to spread the props it does not use on its native view.
3. **One element.** A fragment has nowhere to put the props.
4. **Classes go on the part.** An animated part (`Button`, `PressableFeedback`, `Switch`, `TagGroup.Item`…) resolves its classes into `style` before it renders, so they win over a `className` on the element. Write `<Button className="w-24" render={<Link />} />`, not `<Button render={<Link className="w-24" />} />`. A `style` on the element still wins.
5. **A new function renders the part again.** An inline render function is created on every render, so a memoized animated part renders with its parent. Wrap it in `useCallback` if that shows up in a profile.

## Images

`Avatar.Image` takes `render` for an image component of your own. The ref is typed for React Native's `Image`, so the element form is the simplest with expo-image:

```tsx
<Avatar.Image source={{ uri }} render={<ExpoImage contentFit="cover" />} />
```

## Migration

| v1                                                                       | v2                                                                         |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `<X asChild><Y a="1">content</Y></X>`                                    | `<X render={<Y a="1" />}>content</X>`                                      |
| `<Avatar.Image source={s} asChild><Image … /></Avatar.Image>`            | `<Avatar.Image source={s} render={<Image … />} />`                         |
| `<PressableFeedback asChild>` around a child, to get a `Button`          | `<Button render={…} />` works; `PressableFeedback render` too              |
| `<Surface asChild>` with `Surface.Background` inside the child           | `<Surface render={…}>`: the `background` layer is rendered for you         |
| `asChild` on a text part or an indicator (`Tabs.Label`, `Switch.Thumb`…) | Remove it: style the part with `className`, put your content in `children` |
| A child that read the part's state from a hook                           | Still works; a render function also gets the state                         |
| `asChild` with a child that sets its own `disabled` or `role`            | Unchanged: the element's value wins                                        |

Every `asChild` in the example app was moved with one mechanical step: the child's opening tag becomes the `render` element, and the child's children become the part's.
