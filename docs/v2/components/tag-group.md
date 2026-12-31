# TagGroup on the signal store

Each tag reads its selected and disabled state by value. A selection change updates only the affected tags when children are stable. A parent that recreates the children can still rerender every tag.

## Migration

| Before                                   | v2                                                                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `TagGroup.Item id`                       | Pass a unique string `value`. Convert numeric IDs to strings consistently.                                                         |
| `selectedKeys` and `defaultSelectedKeys` | Use `value` and `defaultValue`. Pass a string for single selection or a string array for multiple selection.                       |
| `onSelectionChange(keys)`                | Use `onValueChange(value)`. Clearing single selection gives `undefined`. Clearing multiple selection gives `[]`.                   |
| `disabledKeys`                           | Pass a string array to `disabledValues`.                                                                                           |
| `onRemove(keys)`                         | Handle one string value. Remove the tag from your data and update any controlled selection.                                        |
| `useTagGroup()`                          | Read `value`, `disabledValues` and `onValueChange` alongside the selection mode and form flags. Pass removal handlers to the root. |
| `useTagGroupItem().id`                   | Read `useTagGroupItem().value`.                                                                                                    |

```tsx
const [selected, setSelected] = useState<string[]>(['news']);

<TagGroup
  selectionMode="multiple"
  value={selected}
  onValueChange={setSelected}
  disabledValues={['travel']}
>
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
  </TagGroup.List>
</TagGroup>;
```

`TagGroup.Item` now accepts text and elements as children. Move logic that used function children into a child component and read `isSelected` and `isDisabled` with `useTagGroupItem()`. Remove imports of `TagRenderProps`. For styling, use `data-[selected=true]`, `data-[disabled=true]` and `data-[pressed=true]` on the tag or its parts. The `render` prop still replaces the native element.

For uncontrolled selection, use `defaultValue` at mount. A defined `value` puts the parent in control. Removing the controlled value clears selection and returns the group to uncontrolled mode. In single mode a second press on the same tag clears it. In multiple mode each press toggles one tag. The default mode, `none`, disables selection and still allows presses and removal.

When an uncontrolled group switches to multiple mode, the selected value becomes a one-element array. Switching to single mode retains the first tag. Switching to `none` clears selection.

## Reading and observing selection

The native view ref retains its methods and adds `getValue()` and `subscribe({ callback, signal })`. For analytics, use `useTagGroupSubscription` to observe accepted changes without rerendering the listener. Rejected requests never reach subscribers.

```tsx
const ref = useRef<TagGroupRootRef>(null);
useTagGroupSubscription(ref, {
  callback: (value, previous) => trackSelection(value, previous),
});

<TagGroup ref={ref} selectionMode="single" defaultValue="news">
  <TagGroup.List>
    <TagGroup.Item value="news">News</TagGroup.Item>
    <TagGroup.Item value="travel">Travel</TagGroup.Item>
  </TagGroup.List>
</TagGroup>;
```

For data-driven groups, `TagGroup.List` memoizes rows rendered with `items` and `renderItem`. Provide `extraData` for external state that affects the rows. See the [TagGroup reference](../../../packages/react-native/src/components/tag-group/tag-group.md#rendering-tags-from-data) for an example.
