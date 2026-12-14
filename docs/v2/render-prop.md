# The `render` prop replaces `asChild`

> Work in progress

In v2, every part that took `asChild` takes `render` instead: an element or a function that replaces the element the part renders. The part's children stay on the part.

```tsx
// v1
<Dialog.Trigger asChild>
  <Button variant="secondary">Open</Button>
</Dialog.Trigger>

// v2
<Dialog.Trigger render={<Button variant="secondary" />}>Open</Dialog.Trigger>
```

## What changed

- `asChild` is removed from every part. `render` is on the same parts, and on the parts that could not take `asChild` before: `Button`, `Alert.Title`, `Alert.Description`, `Dialog.Overlay`, `Dialog.Content`, `Popover.Overlay`, `Menu.Group`, `RadioGroup`, `TagGroup`, `TagGroup.Item`, `TagGroup.ItemRemoveButton`.
- `render` takes an element or a function.
- The children are written on the part, not inside the element given to `render`.
- A part keeps its own layers. `Surface` and `Select.Trigger` keep their background layer, `Button` keeps its background, highlight and ripple, and `Avatar.Image` keeps `data-loaded` and its fade with an image of your own.
- `mergeProps` and the types `RenderProp`, `RenderFunction` and `RenderState` are exported from `heroui-native`.

## Why

With `asChild`, the child was both the element to render and the content. A part could not add anything of its own next to that content, so `Surface` and `Select.Trigger` dropped their background layer, `Button` could not support `asChild` at all, and a custom `Avatar.Image` lost its fade. A wrong child (text, a fragment, two elements) rendered nothing, and nothing in the types said what the child had to accept.

`render` separates the two: the element comes through `render`, the content stays in `children`, and the part passes both on. HeroUI for the web uses the same prop.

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

The second argument of a render function is the part's state. It is read from the part's [data attributes](./data-attributes.md), so the names match: `data-open` is `isOpen`, `data-sub-menu-open` is `isSubMenuOpen`. A flag the part does not carry is `undefined`; the [table of attributes by component](./data-attributes.md#attributes-by-component) lists what each part has.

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
4. **Classes go on the part.** An animated part (`Button`, `PressableFeedback`, `Switch.Thumb`, `TagGroup.Item`…) resolves its classes into `style` before it renders, so they win over a `className` on the element. Write `<Button className="w-24" render={<Link />} />`, not `<Button render={<Link className="w-24" />} />`. A `style` on the element still wins.
5. **A new function renders the part again.** An inline render function is created on every render, so a memoized animated part renders with its parent. Wrap it in `useCallback` if that shows up in a profile.

## Images

`Avatar.Image` takes `render` for an image component of your own. The ref is typed for React Native's `Image`, so the element form is the simplest with expo-image:

```tsx
<Avatar.Image source={{ uri }} render={<ExpoImage contentFit="cover" />} />
```

## Migration

| v1                                                              | v2                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `<X asChild><Y a="1">content</Y></X>`                           | `<X render={<Y a="1" />}>content</X>`                              |
| `<Avatar.Image source={s} asChild><Image … /></Avatar.Image>`   | `<Avatar.Image source={s} render={<Image … />} />`                 |
| `<PressableFeedback asChild>` around a child, to get a `Button` | `<Button render={…} />` works; `PressableFeedback render` too      |
| `<Surface asChild>` with `Surface.Background` inside the child  | `<Surface render={…}>`: the `background` layer is rendered for you |
| A child that read the part's state from a hook                  | Still works; a render function also gets the state                 |
| `asChild` with a child that sets its own `disabled` or `role`   | Unchanged: the element's value wins                                |

Every `asChild` in the example app was moved with one mechanical step: the child's opening tag becomes the `render` element, and the child's children become the part's.
