// Mirrors example/src/app/(home)/components/slider.tsx from the React Native example.
// NitroUI reports no touch location, so tapping the track doesn't move a thumb (drag only).
// The gradient fills use plain colors (no `experimental_backgroundImage`), and "Inside bottom
// sheet" is left out for now.
import type { ReactNode } from 'react'
import { View } from 'nitro-ui-renderer'
import { Label, Slider, type SliderProps } from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const Screen = ({ children }: { children: ReactNode }) => (
  <View className="flex-1 items-center justify-center px-8">{children}</View>
)

const Header = ({ label }: { label: string }) => (
  <View className="flex-row items-center justify-between mb-1">
    <Label>{label}</Label>
    <Slider.Output />
  </View>
)

const BasicContent = () => (
  <Screen>
    <View className="w-full gap-4">
      <Slider defaultValue={30}>
        <View className="flex-row items-center justify-between">
          <Label>Volume</Label>
          <Slider.Output />
        </View>
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
    </View>
  </Screen>
)

const VerticalContent = () => (
  <Screen>
    <View className="h-48 flex-row gap-12 items-center justify-center">
      {[30, 50, 70].map((value) => (
        <Slider key={value} defaultValue={value} orientation="vertical">
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
        </Slider>
      ))}
    </View>
  </Screen>
)

const RangeSlider = ({ label, ...props }: SliderProps & { label: string }) => (
  <Slider {...props}>
    <Header label={label} />
    <Slider.Track>
      {({ state }) => (
        <>
          <Slider.Fill />
          {state.values.map((_, i) => (
            <Slider.Thumb key={i} index={i} />
          ))}
        </>
      )}
    </Slider.Track>
  </Slider>
)

const RangeContent = () => (
  <Screen>
    <View className="w-full gap-8">
      <RangeSlider
        label="Discount"
        defaultValue={[0.2, 0.75]}
        minValue={0}
        maxValue={1}
        step={0.01}
        formatOptions={{ style: 'percent' }}
      />
      <RangeSlider
        label="Price range"
        defaultValue={[200, 800]}
        minValue={0}
        maxValue={1000}
        step={10}
        formatOptions={{ style: 'currency', currency: 'USD' }}
      />
      <RangeSlider
        label="Comfort zone"
        defaultValue={[18, 24]}
        minValue={10}
        maxValue={35}
        step={1}
        formatOptions={{ style: 'unit', unit: 'celsius', maximumFractionDigits: 1 }}
      />
      <RangeSlider label="Age range" defaultValue={[25, 45]} minValue={18} maxValue={65} step={1} />
    </View>
  </Screen>
)

const CustomStylesContent = () => (
  <Screen>
    <View className="w-full gap-8">
      <Slider defaultValue={65}>
        <Header label="Battery" />
        <Slider.Track className="h-3 rounded-full bg-success/10">
          <Slider.Fill className="rounded-full bg-success" />
          <Slider.Thumb
            classNames={{ thumbContainer: 'size-6 rounded-full bg-success', thumbKnob: 'bg-success-foreground rounded-full' }}
            animation={{ scale: { value: [1, 0.7] } }}
          />
        </Slider.Track>
      </Slider>
      <Slider defaultValue={40}>
        <Header label="Volume" />
        <Slider.Track className="h-1 rounded-full bg-warning/15">
          <Slider.Fill className="bg-warning rounded-full" />
          <Slider.Thumb
            classNames={{
              thumbContainer: 'size-5 rounded-sm bg-warning',
              thumbKnob: 'bg-amber-900 border border-warning rounded-sm',
            }}
            animation={{ scale: { value: [1, 1.5] } }}
          />
        </Slider.Track>
      </Slider>
      <Slider defaultValue={70}>
        <Header label="Mood" />
        <Slider.Track className="h-7 rounded-2xl bg-default/40">
          <Slider.Fill className="rounded-2xl bg-violet-400" />
          <Slider.Thumb
            classNames={{ thumbContainer: 'w-5 h-7 rounded-xl bg-teal-200', thumbKnob: 'bg-white rounded-xl' }}
            animation={{ scale: { value: [1, 1.25] } }}
          />
        </Slider.Track>
      </Slider>
    </View>
  </Screen>
)

const SLIDER_VARIANTS: UsageVariant[] = [
  { value: 'basic', label: 'Basic', Content: BasicContent },
  { value: 'vertical', label: 'Vertical', Content: VerticalContent },
  { value: 'range', label: 'Range', Content: RangeContent },
  { value: 'custom-styles', label: 'Custom styles', Content: CustomStylesContent },
]

export function SliderScreen() {
  return <UsageVariantList data={SLIDER_VARIANTS} />
}
