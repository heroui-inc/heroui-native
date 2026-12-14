# Data attributes: every state is a class

In v2, each part carries its runtime state as `data-*` attributes, so the look of each state is a class. The library writes its own state looks the same way, in `src/styles/components/*.css`. On animated parts the change between states runs as a CSS transition (see [Animations](./animations.md)).

```tsx
<Tabs.Trigger className="rounded-full data-[selected=true]:bg-accent-soft">
  <Tabs.Label className="data-[pressed=true]:opacity-70">Inbox</Tabs.Label>
</Tabs.Trigger>
```

## The rules

1. **Attributes are state, not props.** A part exposes what changes at runtime or what the library decides: interaction (`pressed`, `focused`, `dragging`), selection and validity (`selected`, `open`, `expanded`, `disabled`, `invalid`, `readonly`, `required`, `loading`), input content (`filled`, `active`, `placeholder`) and lifecycle (`ready`, `loaded`). Look props you pass yourself (`variant`, `size`, `color`, `status`, `placement`) stay plain classes: you already know them where you render the part.
2. **The value is always `true` or `false`.** An attribute is never missing, so `data-[x=false]:` matches as reliably as `data-[x=true]:`.
3. **The value is the effective state.** A part reports what it actually is: an item disabled by its group, a trigger disabled by its root, a tag disabled through `disabledKeys` all carry `data-disabled="true"`.
4. **Every part that can style on a state carries it.** React Native has no `group-*` or descendant selectors (Uniwind supports only `[data-x]` and `[data-x="v"]` on the element itself), so the root's state is repeated on its labels, icons and indicators: `Button.Label` carries the button's `data-pressed`, a tag's remove icon carries the tag's `data-selected`.
5. **Names follow the render props.** `isSelected` in a render function is `data-selected` on the part. The state a [`render` function](./render-prop.md#state) gets is read from these attributes.
6. **The library's attributes win over the app's.** A `data-selected` prop you pass is overwritten, so the attribute always matches the state.

## Writing state classes

- `data-[selected=true]:bg-success` and the short form `data-selected:bg-success` are the same.
- Give the property a value in the base state too (`border-transparent data-[invalid=true]:border-danger`), or the change animates from black.
- Icons take a color class through `iconProps.colorClassName` (`accent-*`), and carry their part's attributes: `iconProps={{ colorClassName: 'accent-muted data-[pressed=true]:accent-foreground' }}`.
- Uniwind's `active:`, `focus:` and `disabled:` variants are not used by the library. Use `data-[pressed=true]:`, `data-[focused=true]:`, `data-[disabled=true]:`.
- Platform and state combine: `ios:data-[focused=true]:outline-accent`.
- A plain conditional class (`isSelected && 'bg-success'`) still works, but it changes at once: the data attribute is what lets the change animate.

## Cost

A className that contains a `data-*` class is resolved again on every render of its part (Uniwind can't cache it, because the result depends on the props). Animated parts re-render only when a value they show changes, so this costs nothing until the state changes. On parts rendered many times in a long list, prefer state classes on the row over every text inside it.

## Building your own parts

`toDataAttributes` from `heroui-native/utils` turns a state object into the props:

```tsx
import { toDataAttributes } from 'heroui-native/utils';

<MotionView
  className="bg-default data-[active=true]:bg-accent"
  {...toDataAttributes({ active: isActive, disabled: isDisabled })}
/>;
// → data-active={true|false} data-disabled={true|false}
```

Keys are camelCase (`subMenuOpen` becomes `data-sub-menu-open`); a string value passes through (`toDataAttributes({ side: 'top' })` → `data-side="top"`).

## Attributes by component

| Component                                                                                          | Part                                                                                                                | Attributes                                                                   |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Accordion](../../src/components/accordion/accordion.md#data-attributes)                           | `Accordion.Item`                                                                                                    | `data-expanded`, `data-disabled` (item or root)                              |
| [Accordion](../../src/components/accordion/accordion.md#data-attributes)                           | `Accordion.Trigger`                                                                                                 | `data-expanded`, `data-disabled` (trigger, item or root), `data-pressed`     |
| [Accordion](../../src/components/accordion/accordion.md#data-attributes)                           | `Accordion.Indicator`                                                                                               | `data-expanded`, `data-disabled` (item or root); the default icon too        |
| [Avatar](../../src/components/avatar/avatar.md#data-attributes)                                    | `Avatar.Image`                                                                                                      | `data-loaded`                                                                |
| [Button](../../src/components/button/button.md#data-attributes)                                    | `Button`, `Button.Label`                                                                                            | `data-pressed`, `data-disabled`                                              |
| [Checkbox](../../src/components/checkbox/checkbox.md#data-attributes)                              | `Checkbox`, `Checkbox.Indicator`, default check icon                                                                | `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`             |
| [Chip](../../src/components/chip/chip.md#data-attributes)                                          | `Chip`, `Chip.Label`                                                                                                | `data-pressed`, `data-disabled` (`disabled`)                                 |
| [CloseButton](../../src/components/close-button/close-button.md#data-attributes)                   | `CloseButton`, default icon                                                                                         | `data-pressed`, `data-disabled`                                              |
| [ControlField](../../src/components/control-field/control-field.md#data-attributes)                | `ControlField`, `ControlField.Indicator`                                                                            | `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`             |
| [Description](../../src/components/description/description.md#data-attributes)                     | `Description`                                                                                                       | `data-invalid`, `data-disabled`                                              |
| [Dialog](../../src/components/dialog/dialog.md#data-attributes)                                    | `Dialog.Trigger`                                                                                                    | `data-open`, `data-disabled`                                                 |
| [InputGroup](../../src/components/input-group/input-group.md#data-attributes)                      | `InputGroup.Prefix`, `InputGroup.Suffix`                                                                            | `data-disabled`                                                              |
| [InputGroup](../../src/components/input-group/input-group.md#data-attributes)                      | `InputGroup.Input`                                                                                                  | `data-focused`, `data-invalid`, `data-disabled`, `data-readonly`             |
| [InputOTP](../../src/components/input-otp/input-otp.md#data-attributes)                            | `InputOTP`                                                                                                          | `data-focused`, `data-disabled`, `data-invalid`, `data-complete`             |
| [InputOTP](../../src/components/input-otp/input-otp.md#data-attributes)                            | `InputOTP.Slot`, `InputOTP.SlotBackground`, `InputOTP.SlotPlaceholder`, `InputOTP.SlotValue`, `InputOTP.SlotCaret`  | `data-active`, `data-filled`, `data-invalid`, `data-disabled`                |
| [Input](../../src/components/input/input.md#data-attributes)                                       | Text input, container (when there is a background layer), `Input.Background`                                        | `data-focused`, `data-invalid`, `data-disabled`, `data-readonly`             |
| [Label](../../src/components/label/label.md#data-attributes)                                       | `Label`, `Label.Text`, the asterisk                                                                                 | `data-disabled`, `data-invalid`, `data-required`                             |
| [LinkButton](../../src/components/link-button/link-button.md#data-attributes)                      | `LinkButton`, `LinkButton.Label`                                                                                    | `data-pressed`, `data-disabled`                                              |
| [ListGroup](../../src/components/list-group/list-group.md#data-attributes)                         | `ListGroup.Item`, `ListGroup.ItemTitle`, `ListGroup.ItemDescription`, `ListGroup.ItemSuffix` (and its default icon) | `data-pressed`, `data-disabled` (`disabled`)                                 |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `Menu.Trigger`                                                                                                      | `data-open`, `data-disabled`                                                 |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `Menu.Content` (popover)                                                                                            | `data-ready` (measured and placed)                                           |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `Menu.Content` (popover)                                                                                            | `data-sub-menu-open`                                                         |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `Menu.Item`, `Menu.ItemTitle`, `Menu.ItemDescription`, `Menu.ItemIndicator`, default icon                           | `data-pressed`, `data-selected`, `data-disabled`                             |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `SubMenu`                                                                                                           | `data-open`                                                                  |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `SubMenu.Trigger`, `SubMenu.TriggerIndicator`, default chevron                                                      | `data-open`, `data-pressed`, `data-disabled`                                 |
| [Menu](../../src/components/menu/menu.md#data-attributes)                                          | `SubMenu.Content`                                                                                                   | `data-open`                                                                  |
| [Popover](../../src/components/popover/popover.md#data-attributes)                                 | `Popover.Trigger`                                                                                                   | `data-open`, `data-disabled`                                                 |
| [Popover](../../src/components/popover/popover.md#data-attributes)                                 | `Popover.Content` (popover presentation)                                                                            | `data-ready` (measured and placed)                                           |
| [PressableFeedback](../../src/components/pressable-feedback/pressable-feedback.md#data-attributes) | `PressableFeedback`, `PressableFeedback.Scale`, `PressableFeedback.Highlight`                                       | `data-pressed`, `data-disabled`                                              |
| [RadioGroup](../../src/components/radio-group/radio-group.md#data-attributes)                      | `RadioGroup.Item`                                                                                                   | `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`             |
| [Radio](../../src/components/radio/radio.md#data-attributes)                                       | `Radio`, `Radio.Indicator`, `Radio.IndicatorThumb`                                                                  | `data-selected`, `data-pressed`, `data-disabled`, `data-invalid`             |
| [SearchField](../../src/components/search-field/search-field.md#data-attributes)                   | `SearchField`, `SearchField.SearchIcon`, search icon                                                                | `data-disabled`, `data-invalid`, `data-required`                             |
| [SearchField](../../src/components/search-field/search-field.md#data-attributes)                   | `SearchField.Input`                                                                                                 | `data-focused`, `data-invalid`, `data-disabled`, `data-readonly`             |
| [SearchField](../../src/components/search-field/search-field.md#data-attributes)                   | `SearchField.ClearButton`, clear icon                                                                               | `data-pressed`, `data-disabled` (the Button's)                               |
| [Select](../../src/components/select/select.md#data-attributes)                                    | `Select.Trigger`                                                                                                    | `data-open`, `data-disabled`, `data-pressed`                                 |
| [Select](../../src/components/select/select.md#data-attributes)                                    | `Select.Value`                                                                                                      | `data-placeholder` (no value is selected)                                    |
| [Select](../../src/components/select/select.md#data-attributes)                                    | `Select.TriggerIndicator`, default chevron icon                                                                     | `data-open`                                                                  |
| [Select](../../src/components/select/select.md#data-attributes)                                    | `Select.Content` (popover presentation)                                                                             | `data-ready` (measured and placed)                                           |
| [Select](../../src/components/select/select.md#data-attributes)                                    | `Select.Item`, `Select.ItemLabel`, `Select.ItemDescription`, `Select.ItemIndicator`, default check icon             | `data-selected`, `data-pressed`, `data-disabled`                             |
| [Slider](../../src/components/slider/slider.md#data-attributes)                                    | `Slider`                                                                                                            | `data-disabled`                                                              |
| [Slider](../../src/components/slider/slider.md#data-attributes)                                    | `Slider.Track`, `Slider.Fill`, `Slider.Output` (and its default text)                                               | `data-dragging` (any thumb), `data-disabled`                                 |
| [Slider](../../src/components/slider/slider.md#data-attributes)                                    | `Slider.Thumb`, default knob                                                                                        | `data-dragging` (this thumb), `data-disabled`                                |
| [Spinner](../../src/components/spinner/spinner.md#data-attributes)                                 | `Spinner`                                                                                                           | `data-loading`                                                               |
| [Switch](../../src/components/switch/switch.md#data-attributes)                                    | `Switch`, `Switch.Thumb`, `Switch.StartContent`, `Switch.EndContent`                                                | `data-selected`, `data-pressed`, `data-disabled`                             |
| [Tabs](../../src/components/tabs/tabs.md#data-attributes)                                          | `Tabs.Trigger`, `Tabs.Label`                                                                                        | `data-selected`, `data-pressed`, `data-disabled`                             |
| [Tabs](../../src/components/tabs/tabs.md#data-attributes)                                          | `Tabs.Indicator`                                                                                                    | `data-ready` (the selected tab is measured)                                  |
| [Tabs](../../src/components/tabs/tabs.md#data-attributes)                                          | `Tabs.Separator`                                                                                                    | `data-visible`                                                               |
| [Tabs](../../src/components/tabs/tabs.md#data-attributes)                                          | `Tabs.Content`                                                                                                      | `data-selected`                                                              |
| [TagGroup](../../src/components/tag-group/tag-group.md#data-attributes)                            | `TagGroup.Item`, `TagGroup.ItemLabel`, `TagGroup.ItemRemoveButton`, default remove icon                             | `data-selected`, `data-pressed`, `data-disabled`                             |
| [TextArea](../../src/components/text-area/text-area.md#data-attributes)                            | Text input, container (when there is a background layer)                                                            | `data-focused`, `data-invalid`, `data-disabled`, `data-readonly`             |
| [TextField](../../src/components/text-field/text-field.md#data-attributes)                         | `TextField`                                                                                                         | `data-disabled`, `data-invalid`, `data-required`                             |
| [Toast](../../src/components/toast/toast.md#data-attributes)                                       | `Toast`                                                                                                             | `data-loading`, `data-stacked` (behind the front toast of a collapsed stack) |
| [Toast](../../src/components/toast/toast.md#data-attributes)                                       | `Toast.Indicator`                                                                                                   | `data-loading`                                                               |
| [Toast](../../src/components/toast/toast.md#data-attributes)                                       | `Toast.Close` icon                                                                                                  | `data-pressed`, `data-disabled`                                              |

No state attributes (look props only): alert, bottom-sheet, card, field-error, glass-view, scroll-shadow, separator, skeleton, skeleton-group, surface, text.
