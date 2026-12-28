// Mirrors example/src/app/(home)/components/checkbox.tsx from the React Native example.
// FontAwesome check/times are the example's check and x-mark SVGs.
import { Fragment, useRef, useState } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { Checkbox, ControlField, Description, Label, Separator, Surface, Text } from 'heroui-nitro'
import { GlyphIcon } from '../components/glyph-icon'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { Entering, ZoomIn } from '../components/zoom-in'

const FIELDS = [
  { key: 'newsletter', title: 'Subscribe to newsletter', description: 'Get weekly updates about new features and tips' },
  { key: 'marketing', title: 'Marketing communications', description: 'Receive promotional emails and special offers' },
  { key: 'terms', title: 'Accept terms and conditions', description: 'Agree to our Terms of Service and Privacy Policy' },
]

const BasicUsage = () => {
  const [values, setValues] = useState<Record<string, boolean>>({ newsletter: true, marketing: false, terms: false })
  return (
    <View className="flex-1 items-center justify-center px-5">
      <Surface className="py-5 w-full">
        {FIELDS.map((field, index) => (
          <Fragment key={field.key}>
            {index > 0 && <Separator className="my-4" />}
            <ControlField
              isSelected={values[field.key]}
              onSelectedChange={(value) => setValues((previous) => ({ ...previous, [field.key]: value }))}
              className="items-start"
            >
              <ControlField.Indicator>
                <Checkbox className="mt-0.5" />
              </ControlField.Indicator>
              <View className="flex-1">
                <Label className="text-lg">
                  <Label.Text>{field.title}</Label.Text>
                </Label>
                <Description className="text-base">{field.description}</Description>
              </View>
            </ControlField>
          </Fragment>
        ))}
      </Surface>
    </View>
  )
}

const StatesContent = () => {
  const [defaultState, setDefaultState] = useState(true)
  const [invalid, setInvalid] = useState(true)
  const [disabled, setDisabled] = useState(true)
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="flex-row gap-8">
        <View className="items-center gap-2">
          <Checkbox isSelected={defaultState} onSelectedChange={setDefaultState} />
          <Text className="text-xs text-muted">Default</Text>
        </View>
        <View className="items-center gap-2">
          <Checkbox isSelected={invalid} onSelectedChange={setInvalid} isInvalid />
          <Text className="text-xs text-muted">Invalid</Text>
        </View>
        <View className="items-center gap-2">
          <Checkbox isSelected={disabled} onSelectedChange={setDisabled} isDisabled />
          <Text className="text-xs text-muted">Disabled</Text>
        </View>
      </View>
    </View>
  )
}

/**
 * RN animates the square's insets to 0 while pressed (3 → 0 from the top/start, -3 → 0 from
 * the bottom/end), which moves it by 3 points without resizing it: a native translation here.
 */
const PressOffsetIndicator = ({ isSelected, square }: { isSelected: boolean; square: { current: ViewRef | null } }) => (
  <View
    ref={square}
    className="absolute inset-0 items-center justify-center bg-pink-400 rounded-sm"
    layout={{ aspectRatio: 1 }}
    style={{ translateX: 3, translateY: 3 }}
  >
    {isSelected ? (
      <ZoomIn key="selected" from={0.5}>
        <Icon name="check" size={14} color="white" />
      </ZoomIn>
    ) : (
      <ZoomIn key="unselected" from={0.5}>
        <Icon name="x-mark" size={16} color="white" />
      </ZoomIn>
    )}
  </View>
)

const CustomStylesContent = () => {
  const [customBackground, setCustomBackground] = useState(true)
  const [customIndicator, setCustomIndicator] = useState(true)
  const [customBoth, setCustomBoth] = useState(true)
  const square = useRef<ViewRef>(null)
  const press = (pressed: boolean) => {
    const view = square.current
    if (!view) return
    const offset = pressed ? 0 : 3
    view.animate(0.1, AnimationCurve.EaseInOut, () => view.setTranslation(offset, offset, 0)).startAnimation()
  }

  return (
    <View className="flex-1 px-5 items-center justify-center gap-12">
      <Checkbox
        isSelected={customIndicator}
        onSelectedChange={setCustomIndicator}
        className="size-6 rounded-full bg-yellow-400 overflow-visible"
      >
        <Checkbox.Indicator
          className="bg-transparent"
          animation={{ translateX: { value: [-3, 3] } }}
          layout={{ top: -2 }}
          iconProps={{ size: 32, strokeWidth: 1.5, color: 'blue', enterDuration: 350, exitDuration: 200 }}
        />
      </Checkbox>

      <Checkbox
        isSelected={customBackground}
        onSelectedChange={setCustomBackground}
        className="size-8 rounded-sm bg-indigo-800 overflow-visible"
        onPressIn={() => press(true)}
        onPressOut={() => press(false)}
        animation="disabled"
      >
        {({ isSelected }) => <PressOffsetIndicator isSelected={isSelected} square={square} />}
      </Checkbox>

      <Checkbox isSelected={customBoth} onSelectedChange={setCustomBoth} className="size-12 rounded-full bg-slate-200">
        {({ isSelected }) =>
          isSelected ? (
            <Entering key="sunny" x={-16} opacity={0} className="absolute inset-0 items-center justify-center rounded-full bg-slate-200">
              <ZoomIn>
                <GlyphIcon family="ionicons" name="sunny" size={24} color="#1e293b" />
              </ZoomIn>
            </Entering>
          ) : (
            <Entering key="moon" x={16} opacity={0} className="absolute inset-0 items-center justify-center rounded-full bg-slate-800">
              <ZoomIn>
                <GlyphIcon family="ionicons" name="moon" size={20} color="#e2e8f0" />
              </ZoomIn>
            </Entering>
          )
        }
      </Checkbox>
    </View>
  )
}

const CHECKBOX_VARIANTS: UsageVariant[] = [
  { value: 'basic-usage', label: 'Basic usage', Content: BasicUsage },
  { value: 'states', label: 'States', Content: StatesContent },
  { value: 'custom-styles', label: 'Custom styles', Content: CustomStylesContent },
]

export function CheckboxScreen() {
  return <UsageVariantList data={CHECKBOX_VARIANTS} />
}
