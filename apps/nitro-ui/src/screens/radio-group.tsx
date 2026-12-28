// Mirrors example/src/app/(home)/components/radio-group.tsx from the React Native example.
// maxFontSizeMultiplier is dropped: NitroUI text has no font-scale cap.
import { Fragment, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { cn, Description, FieldError, Label, Radio, RadioGroup, Separator, Surface, Text } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { Entering, ZoomIn } from '../components/zoom-in'

const BasicRadioGroupContent = () => {
  const [withDescSelection, setWithDescSelection] = useState('desc1')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full">
        <RadioGroup value={withDescSelection} onValueChange={setWithDescSelection}>
          <RadioGroup.Item value="desc1">
            <View className="flex-1">
              <Label>
                <Label.Text>Standard Shipping</Label.Text>
              </Label>
              <Description>Delivered in 5-7 business days</Description>
            </View>
            <Radio />
          </RadioGroup.Item>
          <Separator className="my-1" />
          <RadioGroup.Item value="desc2">
            <View className="flex-1">
              <Label>
                <Label.Text>Express Shipping</Label.Text>
              </Label>
              <Description>Delivered in 2-3 business days</Description>
            </View>
            <Radio />
          </RadioGroup.Item>
          <Separator className="my-1" />
          <RadioGroup.Item value="desc3">
            <View className="flex-1">
              <Label>
                <Label.Text>Overnight Shipping</Label.Text>
              </Label>
              <Description>Delivered next business day</Description>
            </View>
            <Radio />
          </RadioGroup.Item>
        </RadioGroup>
      </Surface>
    </View>
  )
}

type ShippingOptionItemProps = {
  value: string
  label: string
  description: string
  price: string
  containerClassName?: string
  indicatorClassName?: string
  priceClassName?: string
}

/** A radio option with indicator, label, description and price. */
const ShippingOptionItem = ({
  value,
  label,
  description,
  price,
  containerClassName,
  indicatorClassName,
  priceClassName,
}: ShippingOptionItemProps) => (
  <RadioGroup.Item value={value}>
    {({ isSelected }) => (
      // shadow-surface is a box-shadow, which Uniwind's NitroUI bridge drops.
      <View
        className={cn(
          'flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-transparent',
          isSelected && 'bg-surface shadow-surface',
          containerClassName
        )}
      >
        <Radio>
          <Radio.Indicator className={cn(!isSelected && 'border border-muted/10', indicatorClassName)} />
        </Radio>
        <View className="flex-1">
          <Label>
            <Label.Text>{label}</Label.Text>
          </Label>
          <Description>{description}</Description>
        </View>
        <Text className={cn('text-foreground font-semibold', isSelected && 'text-accent', priceClassName)}>{price}</Text>
      </View>
    )}
  </RadioGroup.Item>
)

const StartIndicatorAlignmentContent = () => {
  const [shippingSpeed, setShippingSpeed] = useState('standard')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <RadioGroup value={shippingSpeed} onValueChange={setShippingSpeed} className="gap-4" variant="secondary">
        <ShippingOptionItem value="standard" label="Standard Shipping" description="5-7 business days" price="Free" />
        <ShippingOptionItem value="express" label="Express Shipping" description="2-3 business days" price="$9.99" />
        <ShippingOptionItem value="overnight" label="Overnight Shipping" description="Next business day" price="$24.99" />
      </RadioGroup>
    </View>
  )
}

const SIZES = ['XS', 'S', 'M', 'L']

const InlineRadioOptionsContent = () => {
  const [size, setSize] = useState('M')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full gap-6">
        <View>
          <Text className="text-foreground font-semibold text-base">Select Size</Text>
          <Text className="text-muted text-sm">Classic Cotton T-Shirt</Text>
        </View>
        <RadioGroup value={size} onValueChange={setSize} className="flex-row gap-3">
          {SIZES.map((sizeOption) => (
            <RadioGroup.Item key={sizeOption} value={sizeOption} className="flex-1 gap-1.5">
              <Radio />
              <Label className="flex-1">{sizeOption}</Label>
            </RadioGroup.Item>
          ))}
        </RadioGroup>
        <Text className="text-muted text-xs">* Size guide available in product details</Text>
      </Surface>
    </View>
  )
}

const RadioGroupStatesContent = () => {
  const [plan, setPlan] = useState('basic')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      {/* RN animates the height change with a LinearTransition layout animation; it snaps here. */}
      <View className="w-full">
        <Surface className="gap-6">
          <View>
            <Text className="text-foreground font-medium text-lg">Choose Your Plan</Text>
            <Text className="text-muted text-sm">Select a subscription plan to continue</Text>
          </View>
          <RadioGroup value={plan} onValueChange={setPlan} isInvalid={plan === 'enterprise'}>
            <RadioGroup.Item value="basic" isInvalid={false}>
              <View className="flex-1">
                <Label>
                  <Label.Text>Basic Plan</Label.Text>
                </Label>
                <Description>Perfect for individuals - $9/month</Description>
              </View>
              <Radio />
            </RadioGroup.Item>

            <Separator />

            <RadioGroup.Item value="pro" isDisabled isInvalid={false}>
              <View className="flex-1">
                <Label>
                  <Label.Text>Pro Plan</Label.Text>
                </Label>
                <Description>Coming soon - Advanced features</Description>
              </View>
              <Radio />
            </RadioGroup.Item>

            <Separator />
            <RadioGroup.Item value="enterprise" isInvalid={plan === 'enterprise'}>
              <View className="flex-1">
                <Label>
                  <Label.Text>Enterprise Plan</Label.Text>
                </Label>
                <Description hideOnInvalid>Not available in your region</Description>
                <FieldError>Enterprise plan is not available in your region!</FieldError>
              </View>
              <Radio />
            </RadioGroup.Item>
          </RadioGroup>
        </Surface>
      </View>
    </View>
  )
}

const PRIORITIES = [
  {
    value: 'high',
    title: 'High Priority',
    description: 'Urgent - requires immediate attention',
    indicator: 'bg-red-500 border-red-400',
    thumb: 'bg-red-100',
  },
  {
    value: 'medium',
    title: 'Medium Priority',
    description: 'Important - complete within this week',
    indicator: 'bg-amber-500 border-amber-400',
    thumb: 'bg-amber-100',
  },
  {
    value: 'low',
    title: 'Low Priority',
    description: 'Standard - complete when possible',
    indicator: 'bg-emerald-500 border-emerald-400',
    thumb: 'bg-emerald-100',
  },
]

const CustomIndicatorBackgroundContent = () => {
  const [priority, setPriority] = useState('medium')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full gap-6">
        <View>
          <Text className="text-foreground font-semibold text-base">Priority Level</Text>
          <Text className="text-muted text-sm">Set the priority for this task</Text>
        </View>
        <RadioGroup value={priority} onValueChange={setPriority}>
          {PRIORITIES.map((option, index) => (
            <Fragment key={option.value}>
              {index > 0 && <Separator />}
              <RadioGroup.Item value={option.value}>
                {({ isSelected }) => (
                  <>
                    <View className="flex-1">
                      <Label>
                        <Label.Text>{option.title}</Label.Text>
                      </Label>
                      <Description>{option.description}</Description>
                    </View>
                    <Radio>
                      <Radio.Indicator className={cn('size-8', isSelected && option.indicator)}>
                        <Radio.IndicatorThumb className={cn('size-3.5', option.thumb)} />
                      </Radio.Indicator>
                    </Radio>
                  </>
                )}
              </RadioGroup.Item>
            </Fragment>
          ))}
        </RadioGroup>
      </Surface>
    </View>
  )
}

const CustomIndicatorThumbContent = () => {
  const [notification, setNotification] = useState('email')

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <Surface className="w-full gap-6">
        <View>
          <Text className="text-foreground font-semibold text-base">Notification Preferences</Text>
          <Text className="text-muted text-sm">Choose how you&apos;d like to receive updates</Text>
        </View>
        <RadioGroup value={notification} onValueChange={setNotification}>
          <RadioGroup.Item value="email">
            {({ isSelected }) => (
              <>
                <Radio>
                  <Radio.Indicator>
                    {isSelected && (
                      // RN: ZoomIn.duration(200); here NitroUI's native spring.
                      <ZoomIn>
                        <Icon name="bell-fill" size={14} color="accent-foreground" />
                      </ZoomIn>
                    )}
                  </Radio.Indicator>
                </Radio>
                <View className="flex-1">
                  <Label>
                    <Label.Text>Email Notifications</Label.Text>
                  </Label>
                  <Description>Get updates via email</Description>
                </View>
              </>
            )}
          </RadioGroup.Item>

          <Separator />

          <RadioGroup.Item value="push">
            {({ isSelected }) => (
              <>
                <Radio>
                  <Radio.Indicator>
                    {isSelected && (
                      // RN: FadeInUp.duration(200); Entering has no vertical offset, so it only fades in.
                      <Entering opacity={0}>
                        <Icon name="thunderbolt-fill" size={12} color="accent-foreground" />
                      </Entering>
                    )}
                  </Radio.Indicator>
                </Radio>
                <View className="flex-1">
                  <Label>
                    <Label.Text>Push Notifications</Label.Text>
                  </Label>
                  <Description>Get instant push alerts</Description>
                </View>
              </>
            )}
          </RadioGroup.Item>

          <Separator />

          <RadioGroup.Item value="none">
            {({ isSelected }) => (
              <>
                <Radio>
                  <Radio.Indicator>
                    {isSelected && <Entering key="none" scale={0} className="h-2.5 w-2.5 rounded-xs bg-accent-foreground" />}
                  </Radio.Indicator>
                </Radio>
                <View className="flex-1">
                  <Label>
                    <Label.Text>No Notifications</Label.Text>
                  </Label>
                  <Description>Only check updates manually</Description>
                </View>
              </>
            )}
          </RadioGroup.Item>
        </RadioGroup>
      </Surface>
    </View>
  )
}

const RADIO_GROUP_VARIANTS: UsageVariant[] = [
  { value: 'basic-radio-group', label: 'Basic RadioGroup', Content: BasicRadioGroupContent },
  { value: 'start-indicator-alignment', label: 'Start indicator alignment', Content: StartIndicatorAlignmentContent },
  { value: 'inline-radio-options', label: 'Inline Radio Options', Content: InlineRadioOptionsContent },
  { value: 'radio-group-states', label: 'RadioGroup States', Content: RadioGroupStatesContent },
  { value: 'custom-indicator-background', label: 'Custom Indicator Background', Content: CustomIndicatorBackgroundContent },
  { value: 'custom-indicator-thumb', label: 'Custom Indicator Thumb', Content: CustomIndicatorThumbContent },
]

export function RadioGroupScreen() {
  return <UsageVariantList data={RADIO_GROUP_VARIANTS} />
}
